const express = require('express');
const pool = require('../../config/database');
const { authenticate } = require('../../middlewares/auth.middleware');
const { requirePermiso } = require('../../middlewares/permission.middleware');
const { fechaChile } = require('../../utils/fechas');
const { success, failure } = require('../../utils/response');
const { evidenciaCobros, fechaValida } = require('./evidencia-cobros');

const router = express.Router();
const resumen = `${evidenciaCobros}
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

router.use(require('../reportes/reportes-basicos.routes'));
module.exports = router;
