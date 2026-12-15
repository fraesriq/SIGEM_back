const pool = require('../../config/database');
const { ahoraChile } = require('../../utils/fechas');
const bitacora = require('../../utils/bitacora');

const { bloquearBodega, cargarProducto, aplicarMovimiento, milesimas } = require('../inventario/stock.service');

const { liquidar } = require('./importes');

function httpError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function agruparPedido(lineas) {
  const pedido = new Map();
  for (const l of lineas) pedido.set(l.productoId, (pedido.get(l.productoId) || 0) + milesimas(l.cantidad));
  return [...pedido].sort(([a], [b]) => a - b);
}

// La vista previa no reserva existencias ni necesita bloquear la bodega.
async function calcularVenta(empresaId, body) {
  const pedido = agruparPedido(body.lineas);
  const [rows] = await pool.execute(`SELECT id,precio_venta AS precioVenta FROM producto
    WHERE empresa_id=? AND activo=1 AND id IN (${pedido.map(() => '?').join(',')})`,
  [empresaId, ...pedido.map(([id]) => id)]);
  const productos = new Map(rows.map(p => [p.id,p]));
  return liquidar(pedido.map(([id, unidades]) => {
    const producto = productos.get(id);
    if (!producto) throw httpError(`El producto ${id} no existe o está inactivo`, 404);
    return { producto, unidades };
  }), body.medioPago);
}

// Venta inmediata: precio definitivo bajo bloqueo, salida FEFO y auditoría atómica.
async function crearVenta(conn, { empresaId, usuarioId, ip }, body) {
  const ahora = ahoraChile();
  const bodegaId = await bloquearBodega(conn, empresaId);

  const detalles = [];
  for (const [productoId, unidades] of agruparPedido(body.lineas)) {
    const producto = await cargarProducto(conn, empresaId, bodegaId, productoId, 'venta');
    const cantidad = unidades / 1000;
    if (producto.stock < cantidad) throw httpError(`Stock insuficiente de ${producto.nombre}: hay ${producto.stock} y se piden ${cantidad}`, 409);
    detalles.push({ producto, cantidad, unidades });
  }

  const { medioPago } = body;
  const importes = liquidar(detalles, medioPago);
  const { totalComercial: total, montoCobrado } = importes;
  if ((body.montoCobroEsperado !== undefined && body.montoCobroEsperado !== montoCobrado) ||
      (body.totalComercialEsperado !== undefined && body.totalComercialEsperado !== total))
    throw httpError('Los importes de la venta cambiaron. Vuelve a calcular la venta', 409);
  const recibido = body.recibido ?? null;
  if (medioPago === 'EFECTIVO' && recibido < montoCobrado)
    throw httpError('El efectivo recibido no cubre el monto a cobrar');
  const pago = { total, ...importes, medioPago, recibido, vuelto: recibido === null ? null : recibido - montoCobrado };
  const totalNeto = Math.round(total / 1.19);
  const [[{ siguiente }]] = await conn.execute(
    'SELECT COALESCE(MAX(numero), 1000) + 1 AS siguiente FROM venta WHERE empresa_id = ? FOR UPDATE', [empresaId]
  );
  const [venta] = await conn.execute(
    `INSERT INTO venta (empresa_id, numero, cliente_id, usuario_id, bodega_id, folio_externo, fecha,
                        forma_pago, medio_pago, estado, total_neto, total_iva, total)
     VALUES (?, ?, NULL, ?, ?, ?, ?, 'CONTADO', ?, 'CONFIRMADA', ?, ?, ?)`,
    [empresaId, siguiente, usuarioId, bodegaId, body.folioExterno ?? null, ahora,
      medioPago, totalNeto, total - totalNeto, total]
  );
  const ventaId = venta.insertId;

  for (const { producto, cantidad } of detalles) {
    const partes = await aplicarMovimiento(conn, { empresaId, usuarioId, bodegaId, producto, tipo: 'SALIDA_VENTA',
      cantidad, costoUnitario: producto.costoPromedio, referenciaTipo: 'VENTA', referenciaId: ventaId,
      motivo: `Venta V-${siguiente}`, fecha: ahora });
    for (const parte of partes) await conn.execute(
      `INSERT INTO venta_detalle (venta_id, producto_id, cantidad, precio_unitario, descuento, costo_unitario, lote_id)
       VALUES (?, ?, ?, ?, 0, ?, ?)`,
      [ventaId, producto.id, parte.cantidad, producto.precioVenta, producto.costoPromedio, parte.loteId]
    );
  }

  await bitacora.registrar({
    empresaId, usuarioId, accion: 'CREAR', entidad: 'venta', entidadId: ventaId, ip,
    detalle: { numero: `V-${siguiente}`, formaPago: 'CONTADO', ...pago }
  }, conn);

  return { id: ventaId, numero: `V-${siguiente}`, ...pago };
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

module.exports = { calcularVenta, crearVenta, enTransaccion };
