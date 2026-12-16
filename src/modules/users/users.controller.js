const usersService = require('./users.service');
const { findPermisos } = require('./users.repository');
const { success } = require('../../utils/response');

async function getProfile(req, res) {
  if (req.query.permisos === '1') {
    res.set('Cache-Control', 'no-store');
    return success(res, { ...req.user, permisos: await findPermisos(req.user.rolId) });
  }
  return success(res, req.user);
}

async function listUsers(req, res) {
  return success(res, await usersService.listUsers(req.user.empresaId));
}

module.exports = { getProfile, listUsers };
