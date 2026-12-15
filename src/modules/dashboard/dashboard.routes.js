const express = require('express');
const { authenticate, requireCurrentUser } = require('../../middlewares/auth.middleware');
const { permisosDeRol } = require('../../middlewares/permission.middleware');
const { success } = require('../../utils/response');
const repo = require('./dashboard.repository');

const router = express.Router();
const grupos = {
  'ventas:ver': ['ventasHoy', 'ventasAyer', 'margenMes', 'margenPct', 'porCobrar', 'porCobrarVencido', 'ventasSemana'],
  'compras:ver': ['comprasMes', 'porPagar'],
  'inventario:ver': ['bajoMinimo', 'sobrestock'],
  'documentos:ver': ['rcvConciliados', 'rcvTotal', 'periodoRcv']
};
router.get('/', authenticate, requireCurrentUser, async (req, res) => {
  const permisos = await permisosDeRol(req.user.rol);
  const campos = Object.entries(grupos).flatMap(([permiso, keys]) => permisos.has(permiso) ? keys : []);
  if (!campos.length) return success(res, {});
  const data = await repo.getDashboard(req.user.empresaId);
  return success(res, Object.fromEntries(campos.map(key => [key, data[key]])));
});

module.exports = router;
