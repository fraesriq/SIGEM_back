const usersService = require('./users.service');
const { success } = require('../../utils/response');

function getProfile(req, res) {
  return success(res, req.user);
}

async function listUsers(req, res) {
  return success(res, await usersService.listUsers(req.user.empresaId));
}

module.exports = { getProfile, listUsers };
