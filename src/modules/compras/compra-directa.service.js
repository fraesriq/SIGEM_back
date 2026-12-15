const { createHash } = require('node:crypto');
const pool = require('../../config/database');
const { enTransaccion } = require('../ventas/ventas.service');
const stock = require('../inventario/stock.service');
const { ahoraChile } = require('../../utils/fechas');
const { lineasPorPadre } = require('../../utils/lineas');
const bitacora = require('../../utils/bitacora');

const error = (statusCode, message) => Object.assign(new Error(message), { statusCode });
const invalido = () => error(400, 'Los datos de la compra no son válidos');
const maxCentavos = 99999999999999n; // DECIMAL(14,2)
const maxCantidad = 999999999999n; // DECIMAL(12,3), en milésimas
const idValido = n => Number.isInteger(n) && n > 0 && n <= 4294967295;
const numeroOrden = n => `OC-${String(n).padStart(4, '0')}`;

function campos(obj, permitidos) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj) ||
      Object.keys(obj).some(k => !permitidos.includes(k))) throw invalido();
}

function unidades(valor, decimales, max) {
  const [entero, fraccion = ''] = String(valor).split('.');
  if (typeof valor !== 'number' || !/^\d+$/.test(entero) || !/^\d*$/.test(fraccion) ||
      fraccion.length > decimales) throw invalido();
  const n = BigInt(entero + fraccion.padEnd(decimales, '0'));
  if (n > max) throw invalido();
  return n;
}

function normalizar(body) {
  campos(body, ['confirmacionId', 'proveedorId', 'condicionPago', 'lineas']);
  const { confirmacionId, proveedorId, condicionPago } = body;
  if (typeof confirmacionId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(confirmacionId) ||
      !idValido(proveedorId) || !['PAGADA', 'PENDIENTE'].includes(condicionPago) ||
      !Array.isArray(body.lineas) || !body.lineas.length) throw invalido();
  const productos = new Set();
  let neto = 0n;
  const lineas = body.lineas.map(l => {
    campos(l, ['productoId', 'cantidad', 'costoUnitario', 'lote']);
    const { productoId, cantidad, costoUnitario } = l;
    if (!idValido(productoId) || productos.has(productoId)) throw invalido();
    productos.add(productoId);
    const q = unidades(cantidad, 3, maxCantidad);
    if (!q) throw invalido();
    neto += (q * unidades(costoUnitario, 2, maxCentavos) + 500n) / 1000n;
    const linea = { productoId, cantidad, costoUnitario };
    if (Object.hasOwn(l, 'lote')) {
      campos(l.lote, ['codigo', 'vencimiento']);
      const { codigo, vencimiento } = l.lote;
      if (typeof codigo !== 'string' || !codigo.trim() || Array.from(codigo.trim()).length > 40 ||
          typeof vencimiento !== 'string' || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(vencimiento)) throw invalido();
      const fecha = new Date(`${vencimiento}T12:00Z`);
      if (!Number.isFinite(fecha.getTime()) || fecha.toISOString().slice(0, 10) !== vencimiento) throw invalido();
      linea.lote = { codigo: codigo.trim(), vencimiento };
    }
    return linea;
  }).sort((a, b) => a.productoId - b.productoId);
  const iva = (neto * 19n + 50n) / 100n;
  const contenido = { proveedorId, condicionPago, lineas };
  return { ...contenido, clave: confirmacionId.toLowerCase(),
    hash: createHash('sha256').update(JSON.stringify(contenido)).digest('hex'), neto, iva };
}

const columnasResumen = 'oc.id, oc.numero, oc.total_neto AS totalNeto, oc.total_iva AS totalIva, oc.total';
async function listar(empresaId) {
  const [rows] = await pool.execute(`SELECT ${columnasResumen}, pr.razon_social AS proveedor,
      oc.fecha, cp.estado AS condicionPago
    FROM orden_compra oc JOIN proveedor pr ON pr.id=oc.proveedor_id AND pr.empresa_id=oc.empresa_id
    JOIN cuenta_por_pagar cp ON cp.orden_compra_id=oc.id AND cp.empresa_id=oc.empresa_id
    WHERE oc.empresa_id=? AND oc.confirmacion_uuid IS NOT NULL ORDER BY oc.fecha DESC, oc.numero DESC`, [empresaId]);
  const lineas = await lineasPorPadre(`SELECT d.orden_compra_id AS padreId, p.id AS productoId, p.nombre AS producto,
      d.cantidad, d.costo_unitario AS costoUnitario FROM orden_compra_detalle d
    JOIN orden_compra oc ON oc.id=d.orden_compra_id
    JOIN producto p ON p.id=d.producto_id AND p.empresa_id=oc.empresa_id
    WHERE d.orden_compra_id IN (?) ORDER BY d.id`, rows.map(r => r.id));
  return rows.map(r => ({ ...r, numero: numeroOrden(r.numero), lineas: lineas.get(r.id) || [] }));
}

async function confirmar(actor, body, ip) {
  const { proveedorId, condicionPago, lineas, clave, hash, neto, iva } = normalizar(body);
  const { empresaId, id: usuarioId } = actor;
  try {
    return await enTransaccion(async conn => {
      const bodegaId = await stock.bloquearBodega(conn, empresaId);
      const [[previa]] = await conn.execute(`SELECT ${columnasResumen}, oc.confirmacion_sha256 AS hash
        FROM orden_compra oc WHERE oc.empresa_id=? AND oc.confirmacion_uuid=? FOR UPDATE`, [empresaId, clave]);
      if (previa) {
        if (previa.hash !== hash) throw error(409, 'La confirmación ya corresponde a otra compra');
        const { hash: _, ...resumen } = previa;
        return { ...resumen, numero: numeroOrden(resumen.numero) };
      }
      if (neto + iva > maxCentavos) throw invalido();
      const totalNeto = Number(neto) / 100, totalIva = Number(iva) / 100, total = Number(neto + iva) / 100;
      const [[proveedor]] = await conn.execute(`SELECT dias_pago FROM proveedor
        WHERE empresa_id=? AND id=? AND activo=1 FOR UPDATE`, [empresaId, proveedorId]);
      if (!proveedor) throw error(404, 'Proveedor no encontrado');
      const fecha = ahoraChile(), hoy = fecha.slice(0, 10);
      const productos = new Map();
      for (const l of lineas) {
        const p = await stock.cargarProducto(conn, empresaId, bodegaId, l.productoId);
        if (Boolean(p.controlaVencimiento) !== Boolean(l.lote) || (l.lote && l.lote.vencimiento < hoy))
          throw error(400, 'El lote no corresponde al producto o está vencido');
        productos.set(l.productoId, p);
      }
      const [[{ numero }]] = await conn.execute(`SELECT COALESCE(MAX(numero),0)+1 AS numero
        FROM orden_compra WHERE empresa_id=?`, [empresaId]);
      if (!idValido(Number(numero))) throw error(409, 'Se agotó la numeración de órdenes de compra');
      const [orden] = await conn.execute(`INSERT INTO orden_compra
        (empresa_id,numero,proveedor_id,usuario_id,fecha,estado,total_neto,total_iva,total,confirmacion_uuid,confirmacion_sha256)
        VALUES (?,?,?,?,?,'RECIBIDA',?,?,?,?,?)`, [empresaId, numero, proveedorId, usuarioId, hoy, totalNeto, totalIva, total, clave, hash]);
      const id = orden.insertId;
      const [recepcion] = await conn.execute(`INSERT INTO recepcion_mercaderia
        (empresa_id,orden_compra_id,bodega_id,usuario_id,fecha) VALUES (?,?,?,?,?)`, [empresaId, id, bodegaId, usuarioId, fecha]);
      const recepcionId = recepcion.insertId;
      for (const { productoId, cantidad, costoUnitario, lote } of lineas) {
        await conn.execute(`INSERT INTO orden_compra_detalle
          (orden_compra_id,producto_id,cantidad,cantidad_recibida,costo_unitario) VALUES (?,?,?,?,?)`,
        [id, productoId, cantidad, cantidad, costoUnitario]);
        const movimientos = await stock.aplicarMovimiento(conn, { empresaId, usuarioId, bodegaId, producto: productos.get(productoId),
          tipo: 'ENTRADA_COMPRA', cantidad, costoUnitario, referenciaTipo: 'RECEPCION', referenciaId: recepcionId,
          motivo: `Recepción ${numeroOrden(numero)}`, lote, fecha });
        for (const parte of movimientos) await conn.execute(`INSERT INTO recepcion_detalle
          (recepcion_id,producto_id,cantidad,costo_unitario,lote_id) VALUES (?,?,?,?,?)`,
        [recepcionId, productoId, parte.cantidad, costoUnitario, parte.loteId]);
      }
      const pagada = condicionPago === 'PAGADA';
      await conn.execute(`INSERT INTO cuenta_por_pagar
        (empresa_id,proveedor_id,orden_compra_id,fecha_emision,fecha_vencimiento,monto_total,saldo,estado)
        VALUES (?,?,?,?,DATE_ADD(?, INTERVAL ? DAY),?,?,?)`,
      [empresaId, proveedorId, id, hoy, hoy, pagada ? 0 : proveedor.dias_pago, total, pagada ? 0 : total, condicionPago]);
      const auditor = { empresaId, usuarioId, ip };
      await bitacora.registrar({ ...auditor, accion: 'CREAR_COMPRA', entidad: 'orden_compra', entidadId: id,
        detalle: { proveedorId, total, condicionPago } }, conn);
      await bitacora.registrar({ ...auditor, accion: 'INGRESO_COMPRA', entidad: 'recepcion_mercaderia', entidadId: recepcionId,
        detalle: { ordenCompraId: id, bodegaId, productos: lineas.length } }, conn);
      return { id, numero: numeroOrden(numero), totalNeto, totalIva, total };
    });
  } catch (err) {
    if (err.statusCode) throw err;
    throw error(500, 'No se pudo confirmar la compra');
  }
}

module.exports = { listar, confirmar };
