const express = require('express');
const { authenticate, requireCurrentUser } = require('../../middlewares/auth.middleware');
const users = require('../users/users.repository');
const { success, failure } = require('../../utils/response');
const repo = require('./dashboard.repository');

const router = express.Router();
router.get('/', authenticate, requireCurrentUser, async (req, res) => {
  const { periodo } = req.query;
  if (periodo !== undefined && (typeof periodo !== 'string' || periodo.length !== 7 ||
      !/^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(periodo))) {
    return failure(res, 'Selecciona un período válido (AAAA-MM).', 400);
  }
  const permisos = await users.findPermisos(req.user.rolId);
  return success(res, await repo.getDashboard(req.user.empresaId, periodo, permisos));
});

module.exports = router;
