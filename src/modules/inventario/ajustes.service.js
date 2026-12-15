const { createHash } = require('node:crypto');
const { z } = require('zod');
const { enTransaccion } = require('../ventas/ventas.service');
const { registrar } = require('../../utils/bitacora');
const { ahoraChile } = require('../../utils/fechas');
const { bloquearBodega, cargarProducto, aplicarMovimiento, milesimas } = require('./stock.service');

const error = (statusCode, message) => Object.assign(new Error(message), { statusCode });
const datos = z.strictObject({
  productoId: z.number().int().positive().max(4294967295),
  cantidadContada: z.number(), cantidadSistema: z.number(),
  version: z.string().min(1).max(128), motivo: z.string().trim().min(1).max(200),
  lote: z.strictObject({ codigo: z.string(), vencimiento: z.string() }).optional()
});

async function instantanea(conn, empresaId, bodegaId, productoId = null) {
  const [rows] = await conn.execute(`SELECT p.id AS productoId, p.nombre AS producto,
      p.controla_vencimiento AS controlaVencimiento, COALESCE(s.cantidad,0) AS cantidadSistema,
      (SELECT CAST(COALESCE(MAX(m.id),0) AS CHAR) FROM movimiento_inventario m
        WHERE m.empresa_id=p.empresa_id AND m.producto_id=p.id AND m.bodega_id=?) AS ultimo,
      EXISTS(SELECT 1 FROM stock_bodega otro JOIN bodega b ON b.id=otro.bodega_id
        WHERE b.empresa_id=p.empresa_id AND otro.producto_id=p.id AND otro.bodega_id<>? AND otro.cantidad<>0) AS dividido
    FROM producto p LEFT JOIN stock_bodega s ON s.producto_id=p.id AND s.bodega_id=?
    WHERE p.empresa_id=? AND p.activo=1 ${productoId === null ? '' : 'AND p.id=?'}
    ORDER BY p.nombre,p.id`, [bodegaId, bodegaId, bodegaId, empresaId, ...(productoId === null ? [] : [productoId])]);
  return rows.map(({ productoId, producto, controlaVencimiento, cantidadSistema, ultimo, dividido }) => {
    const version = createHash('sha256').update([empresaId, bodegaId, productoId, ultimo].join(':')).digest('hex');
    return { productoId, producto, cantidadSistema: Number(cantidadSistema), controlaVencimiento: Boolean(controlaVencimiento),
      version, ...(dividido && { ajustable: false }) };
  });
}

function actual(empresaId) {
  return enTransaccion(async conn => {
    const bodegaId = await bloquearBodega(conn, empresaId);
    return instantanea(conn, empresaId, bodegaId);
  });
}

async function ajustar({ empresaId, id: usuarioId }, body, ip) {
  const entrada = datos.safeParse(body);
  if (!entrada.success) throw error(400, 'Los datos enviados no son válidos');
  const { productoId, cantidadSistema, cantidadContada, motivo, version, lote } = entrada.data;
  const sistema = milesimas(cantidadSistema), contada = milesimas(cantidadContada);
  return enTransaccion(async conn => {
    const bodegaId = await bloquearBodega(conn, empresaId);
    const producto = await cargarProducto(conn, empresaId, bodegaId, productoId);
    const [vigente] = await instantanea(conn, empresaId, bodegaId, productoId);
    if (!vigente || version !== vigente.version || sistema !== milesimas(producto.stock))
      throw error(409, 'El inventario cambió. Consulta el saldo y repite el conteo.');
    const diferencia = (contada - sistema) / 1000;
    if (!diferencia) throw error(400, 'El conteo no presenta diferencias');
    const fecha = ahoraChile();
    const [cabecera] = await conn.execute(`INSERT INTO conteo_fisico
      (empresa_id,bodega_id,usuario_id,fecha,estado,observacion) VALUES(?,?,?,?,'AJUSTADO',?)`,
      [empresaId, bodegaId, usuarioId, fecha, motivo]);
    const id = cabecera.insertId;
    await conn.execute(`INSERT INTO conteo_fisico_detalle
      (conteo_id,producto_id,cantidad_sistema,cantidad_contada) VALUES(?,?,?,?)`, [id, productoId, cantidadSistema, cantidadContada]);
    const partes = await aplicarMovimiento(conn, {
      empresaId, usuarioId, bodegaId, producto, tipo: diferencia > 0 ? 'AJUSTE_POSITIVO' : 'AJUSTE_NEGATIVO',
      cantidad: Math.abs(diferencia), costoUnitario: producto.costoPromedio, referenciaTipo: 'CONTEO',
      referenciaId: id, motivo, lote, fecha
    });
    await registrar({ empresaId, usuarioId, accion: 'AJUSTAR_INVENTARIO', entidad: 'conteo_fisico', entidadId: id,
      detalle: { productoId, cantidadSistema, cantidadContada, diferencia, motivo }, ip }, conn);
    return { id, diferencia, saldo: partes.at(-1).saldo };
  });
}

module.exports = { actual, ajustar };
