const pool = require('../../config/database');
const { ahoraChile } = require('../../utils/fechas');
const bitacora = require('../../utils/bitacora');

const { bloquearBodega, cargarProducto, aplicarMovimiento, milesimas } = require('../inventario/stock.service');

const PLAZO_CREDITO_DIAS = 30;

function httpError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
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
  const bodegaId = await bloquearBodega(conn, empresaId);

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
  for (const l of body.lineas) pedido.set(l.productoId, (pedido.get(l.productoId) || 0) + milesimas(l.cantidad));
  const detalles = [];
  let total = 0;
  for (const [productoId, unidades] of [...pedido].sort(([a], [b]) => a - b)) {
    const producto = await cargarProducto(conn, empresaId, bodegaId, productoId, 'venta');
    const cantidad = unidades / 1000;
    if (producto.stock < cantidad) throw httpError(`Stock insuficiente de ${producto.nombre}: hay ${producto.stock} y se piden ${cantidad}`, 409);
    detalles.push({ producto, cantidad });
    total += cantidad * Number(producto.precioVenta);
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
