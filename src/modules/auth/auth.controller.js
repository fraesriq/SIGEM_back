const authService = require('./auth.service');
const { success } = require('../../utils/response');

async function register(req, res) {
  return success(res, await authService.register(req.validated.body), 201);
}

async function login(req, res) {
  return success(res, await authService.login(req.validated.body, { ip: req.ip }));
}

// El JWT no se guarda en el servidor: cerrar sesión es borrar el token en el cliente.
async function logout(req, res) {
  return success(res, { ok: true });
}

module.exports = { register, login, logout };
