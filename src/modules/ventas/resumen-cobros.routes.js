const express = require('express');
const pool = require('../../config/database');
const { authenticate } = require('../../middlewares/auth.middleware');
const { requirePermiso } = require('../../middlewares/permission.middleware');
const { fechaChile } = require('../../utils/fechas');
const { success, failure } = require('../../utils/response');

const router = express.Router();

function fechaValida(valor) {
  if (typeof valor !== 'string' || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(valor)) return false;
  const fecha = new Date(`${valor}T00:00:00Z`);
  return Number.isFinite(fecha.getTime()) && fecha.toISOString().slice(0, 10) === valor;
}

const resumen = `
  WITH ventas_periodo AS (
    SELECT id, empresa_id, fecha, medio_pago, total
      FROM venta
     WHERE empresa_id = ? AND estado = 'CONFIRMADA'
       AND fecha >= ? AND fecha <= ?
  ), detalles AS (
    SELECT v.id, v.medio_pago, v.total, b.id AS auditoria,
           IF(JSON_VALID(b.detalle), b.detalle, NULL) AS detalle
      FROM ventas_periodo v
      JOIN bitacora_auditoria b ON b.empresa_id = v.empresa_id AND b.entidad_id = v.id
                               AND b.entidad = 'venta' AND b.accion = 'CREAR'
  ), importes AS (
    SELECT id, medio_pago, total, auditoria,
           JSON_UNQUOTE(JSON_EXTRACT(detalle, '$.medioPago')) AS medio,
           JSON_EXTRACT(detalle, '$.totalComercial') AS comercial,
           JSON_EXTRACT(detalle, '$.ajusteRedondeo') AS ajuste,
           JSON_EXTRACT(detalle, '$.montoCobrado') AS cobrado
      FROM detalles
  ), registros AS (
    SELECT id, CAST(ajuste AS DECIMAL(30,0)) AS ajuste, CAST(cobrado AS DECIMAL(30,0)) AS cobrado,
           ROW_NUMBER() OVER (PARTITION BY id ORDER BY auditoria) AS ordinal
      FROM importes
     WHERE BINARY medio = BINARY medio_pago
       AND JSON_TYPE(comercial) IN ('INTEGER','DOUBLE','DECIMAL')
       AND JSON_TYPE(ajuste) IN ('INTEGER','DOUBLE','DECIMAL')
       AND JSON_TYPE(cobrado) IN ('INTEGER','DOUBLE','DECIMAL')
       AND comercial + 0 = total AND cobrado + 0 = total + ajuste
       AND ajuste + 0 = FLOOR(ajuste) AND cobrado + 0 = FLOOR(cobrado)
  )
  SELECT DATE_FORMAT(v.fecha, '%Y-%m-%d') AS fecha, v.medio_pago AS medioPago,
         IF(r.id IS NULL, 'HISTORICO', 'REGISTRADO') AS evidencia, COUNT(*) AS ventas,
         SUM(v.total) AS totalComercial, SUM(r.ajuste) AS ajusteRedondeo, SUM(r.cobrado) AS montoCobrado
    FROM ventas_periodo v LEFT JOIN registros r ON r.id = v.id AND r.ordinal = 1
   GROUP BY DATE_FORMAT(v.fecha, '%Y-%m-%d'), v.medio_pago, evidencia
   ORDER BY fecha, medioPago, evidencia`;

router.get('/reportes/resumen-cobros', authenticate, requirePermiso('reportes:ver'), requirePermiso('ventas:ver'),
  async (req, res) => {
    const hoy = fechaChile();
    const { desde = hoy, hasta = hoy } = req.query;
    if (!fechaValida(desde) || !fechaValida(hasta) || desde > hasta) {
      return failure(res, 'Indica fechas válidas en formato YYYY-MM-DD, con desde menor o igual a hasta');
    }
    const [rows] = await pool.execute(resumen, [req.user.empresaId, desde, `${hasta} 23:59:59.999999`]);
    return success(res, rows.map(r => ({
      ...r, ventas: Number(r.ventas), totalComercial: Number(r.totalComercial),
      ajusteRedondeo: r.ajusteRedondeo === null ? null : Number(r.ajusteRedondeo),
      montoCobrado: r.montoCobrado === null ? null : Number(r.montoCobrado)
    })));
  });

module.exports = router;
