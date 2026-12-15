const pool = require('../../config/database');
const { fechaChile } = require('../../utils/fechas');
const configuracion = require('../admin/configuracion-negocio.service');

async function vigentes(empresaId) {
  const { diasAlertaVencimiento: dias } = await configuracion.leer(empresaId);
  if (!Number.isInteger(dias) || dias < 0 || dias > 365)
    throw new Error('El plazo de alerta de vencimiento no es válido');
  const hoy = fechaChile();
  const [rows] = await pool.execute(`
    SELECT p.id, 'STOCK_MINIMO' AS tipo, p.nombre, p.stock_minimo AS minimo,
           COALESCE((SELECT SUM(s.cantidad) FROM stock_bodega s
                       JOIN bodega b ON b.id=s.bodega_id AND b.empresa_id=p.empresa_id
                      WHERE s.producto_id=p.id),0) AS stock,
           NULL AS codigoLote, NULL AS fechaLimite
      FROM producto p
     WHERE p.empresa_id=? AND p.activo=1
    HAVING stock < minimo
    UNION ALL
    SELECT l.id, 'VENCIMIENTO', p.nombre, NULL, NULL, l.codigo_lote, l.fecha_vencimiento
      FROM producto p JOIN lote l ON l.producto_id=p.id
      JOIN bodega b ON b.id=l.bodega_id AND b.empresa_id=p.empresa_id
     WHERE p.empresa_id=? AND l.cantidad_actual>0 AND l.fecha_vencimiento<=DATE_ADD(?, INTERVAL ? DAY)
     ORDER BY tipo, fechaLimite, id`, [empresaId, empresaId, hoy, dias]);
  return rows.map(({ id, tipo, nombre, minimo, stock, codigoLote, fechaLimite }) => {
    if (tipo === 'STOCK_MINIMO') return { id: `stock:${id}`, tipo, leida: false,
      mensaje: `${nombre}: stock bajo el mínimo (${stock} de ${minimo}).` };
    const estado = fechaLimite < hoy ? 'vencido el' : 'vence el';
    return { id: `lote:${id}`, tipo, leida: false, fechaLimite,
      mensaje: `${nombre}: lote ${codigoLote} ${estado} ${fechaLimite}.` };
  });
}

async function marcarHistorica(empresaId, id) {
  const [resultado] = await pool.execute(`
    UPDATE alerta a JOIN producto p ON p.id=a.producto_id AND p.empresa_id=a.empresa_id
      LEFT JOIN lote l ON l.id=a.lote_id AND l.producto_id=p.id
      LEFT JOIN bodega b ON b.id=l.bodega_id AND b.empresa_id=p.empresa_id
       SET a.leida=1
     WHERE a.empresa_id=? AND a.id=? AND a.tipo IN ('STOCK_MINIMO','VENCIMIENTO')
       AND (a.lote_id IS NULL OR b.id IS NOT NULL)`, [empresaId, id]);
  return resultado.affectedRows > 0;
}

module.exports = { vigentes, marcarHistorica };
