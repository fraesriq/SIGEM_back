const express = require('express');
const { authenticate } = require('../../middlewares/auth.middleware');
const { requirePermisoVigente } = require('../../middlewares/permission.middleware');
const { fechaChile } = require('../../utils/fechas');
const { failure } = require('../../utils/response');
const { fechaValida } = require('../ventas/evidencia-cobros');
const reportes = require('./reportes-basicos.service');

const router = express.Router();
for (const nombre of ['ventas', 'compras', 'inventario']) {
  router.get(`/reportes/${nombre}`, authenticate, requirePermisoVigente('reportes:ver'),
    requirePermisoVigente(`${nombre}:ver`), async (req, res) => {
      let filtros = {};
      if (nombre === 'inventario') {
        if ('desde' in req.query || 'hasta' in req.query)
          return failure(res, 'El inventario vigente no admite filtros de fechas');
      } else {
        const hoy = fechaChile();
        const { desde = hoy, hasta = hoy } = req.query;
        if (!fechaValida(desde) || !fechaValida(hasta) || desde > hasta)
          return failure(res, 'Indica fechas válidas en formato YYYY-MM-DD, con desde menor o igual a hasta');
        filtros = { desde, hasta };
      }
      const tabla = await reportes[nombre](req.user.empresaId, filtros);
      return require('../../utils/salida-csv').responder(req, res, { nombre, ...tabla, filtros });
    });
}
module.exports = router;
