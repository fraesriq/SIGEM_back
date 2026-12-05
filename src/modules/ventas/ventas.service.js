const pool = require('../../config/database');
const { ahoraChile } = require('../../utils/fechas');
const bitacora = require('../../utils/bitacora');

const PLAZO_CREDITO_DIAS = 30;

function httpError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

async function parametroEntero(conn, empresaId, clave, fallback) {
  const [[row]] = await conn.execute(
    'SELECT valor FROM parametro_empresa WHERE empresa_id = ? AND clave = ?', [empresaId, clave]
  );
  const n = Number.parseInt(row?.valor, 10);
  return Number.isInteger(n) && n > 0 ? n : fallback;
}

/**
 * Registra una venta en una sola transacción:
 * descuenta stock de la bodega de venta (lotes por vencimiento, FEFO), crea el kardex,
 * la cuenta por cobrar si es a crédito y deja registro en la bitácora.
 * Los precios de venta incluyen IVA (como en el seed).
 */
async function crearVenta(conn, { empresaId, usuarioId, ip }, body) {
  const ahora = ahoraChile();
  const hoy = ahora.slice(0, 10);
  const bodegaId = await parametroEntero(conn, empresaId, 'bodega_venta_id', 1);

  if (body.formaPago === 'CREDITO' && !body.clienteId) {
    throw httpError('Una venta a crédito necesita un cliente');
  }
  if (body.clienteId) {
    const [[cli]] = await conn.execute(
      'SELECT id FROM cliente WHERE id = ? AND empresa_id = ? AND activo = 1', [body.clienteId, empresaId]
    );
    if (!cli) throw httpError('El cliente no existe o está inactivo', 404);
  }

  // Agrupa líneas repetidas del mismo producto.
  const pedido = new Map();
  for (const l of body.lineas) pedido.set(l.productoId, (pedido.get(l.productoId) || 0) + l.cantidad);

  const detalles = [];
  let total = 0;
  for (const [productoId, cantidad] of pedido) {
    const [[p]] = await conn.execute(
      `SELECT p.id, p.nombre, p.precio_venta, p.costo_promedio, p.controla_vencimiento, p.activo,
              COALESCE(sb.cantidad, 0) AS stock
         FROM producto p
         LEFT JOIN stock_bodega sb ON sb.producto_id = p.id AND sb.bodega_id = ?
        WHERE p.id = ? AND p.empresa_id = ?
        FOR UPDATE`,
      [bodegaId, productoId, empresaId]
    );
    if (!p || !p.activo) throw httpError(`El producto ${productoId} no existe o está inactivo`, 404);
    if (Number(p.stock) < cantidad) {
      throw httpError(`Stock insuficiente de ${p.nombre}: hay ${Number(p.stock)} y se piden ${cantidad}`, 409);
    }

    // Reparte la cantidad entre lotes vigentes (vence primero, sale primero).
    let partes = [{ loteId: null, cantidad }];
    if (p.controla_vencimiento) {
      const [lotes] = await conn.execute(
        `SELECT id, cantidad_actual FROM lote
          WHERE producto_id = ? AND bodega_id = ? AND cantidad_actual > 0
            AND (fecha_vencimiento IS NULL OR fecha_vencimiento >= ?)
          ORDER BY fecha_vencimiento IS NULL, fecha_vencimiento, id FOR UPDATE`,
        [productoId, bodegaId, hoy]
      );
      partes = [];
      let falta = cantidad;
      for (const lote of lotes) {
        if (falta <= 0) break;
        const toma = Math.min(falta, Number(lote.cantidad_actual));
        partes.push({ loteId: lote.id, cantidad: toma });
        falta -= toma;
      }
      if (falta > 0) {
        throw httpError(`No hay lotes vigentes suficientes de ${p.nombre} (faltan ${falta}; puede haber lotes vencidos)`, 409);
      }
    }
    for (const parte of partes) {
      detalles.push({ producto: p, ...parte });
      total += parte.cantidad * Number(p.precio_venta);
    }
  }

  const totalNeto = Math.round(total / 1.19);
  const [[{ siguiente }]] = await conn.execute(
    'SELECT COALESCE(MAX(numero), 1000) + 1 AS siguiente FROM venta WHERE empresa_id = ? FOR UPDATE', [empresaId]
  );
  const credito = body.formaPago === 'CREDITO';
  const [venta] = await conn.execute(
    `INSERT INTO venta (empresa_id, numero, cliente_id, usuario_id, bodega_id, folio_externo, fecha,
                        forma_pago, medio_pago, estado, total_neto, total_iva, total)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'CONFIRMADA', ?, ?, ?)`,
    [empresaId, siguiente, body.clienteId ?? null, usuarioId, bodegaId, body.folioExterno ?? null, ahora,
      body.formaPago, credito ? null : body.medioPago, totalNeto, total - totalNeto, total]
  );
  const ventaId = venta.insertId;

  for (const d of detalles) {
    await conn.execute(
      `INSERT INTO venta_detalle (venta_id, producto_id, cantidad, precio_unitario, descuento, costo_unitario, lote_id)
       VALUES (?, ?, ?, ?, 0, ?, ?)`,
      [ventaId, d.producto.id, d.cantidad, d.producto.precio_venta, d.producto.costo_promedio, d.loteId]
    );
    if (d.loteId) {
      await conn.execute('UPDATE lote SET cantidad_actual = cantidad_actual - ? WHERE id = ?', [d.cantidad, d.loteId]);
    }
    await conn.execute(
      'UPDATE stock_bodega SET cantidad = cantidad - ?, actualizado_en = ? WHERE producto_id = ? AND bodega_id = ?',
      [d.cantidad, ahora, d.producto.id, bodegaId]
    );
    const [[{ saldo }]] = await conn.execute(
      'SELECT cantidad AS saldo FROM stock_bodega WHERE producto_id = ? AND bodega_id = ?', [d.producto.id, bodegaId]
    );
    await conn.execute(
      `INSERT INTO movimiento_inventario (empresa_id, producto_id, bodega_id, lote_id, tipo, cantidad, costo_unitario,
                                         saldo_posterior, referencia_tipo, referencia_id, motivo, usuario_id, fecha)
       VALUES (?, ?, ?, ?, 'SALIDA_VENTA', ?, ?, ?, 'VENTA', ?, ?, ?, ?)`,
      [empresaId, d.producto.id, bodegaId, d.loteId, d.cantidad, d.producto.costo_promedio, saldo,
        ventaId, `Venta V-${siguiente}`, usuarioId, ahora]
    );
  }

  if (credito) {
    await conn.execute(
      `INSERT INTO cuenta_por_cobrar (empresa_id, cliente_id, venta_id, fecha_emision, fecha_vencimiento, monto_total, saldo, estado)
       VALUES (?, ?, ?, ?, DATE_ADD(?, INTERVAL ? DAY), ?, ?, 'PENDIENTE')`,
      [empresaId, body.clienteId, ventaId, hoy, hoy, PLAZO_CREDITO_DIAS, total, total]
    );
  }

  await bitacora.registrar({
    empresaId, usuarioId, accion: 'CREAR', entidad: 'venta', entidadId: ventaId, ip,
    detalle: { numero: `V-${siguiente}`, total, formaPago: body.formaPago }
  }, conn);

  return { id: ventaId, numero: `V-${siguiente}`, total };
}

/** Ejecuta `fn(conn)` dentro de una transacción. */
async function enTransaccion(fn) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

module.exports = { crearVenta, enTransaccion };
