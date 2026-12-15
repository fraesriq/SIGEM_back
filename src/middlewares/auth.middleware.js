const jwt = require('jsonwebtoken');
const { jwt: jwtConfig } = require('../config/env');
const { failure } = require('../utils/response');
const users = require('../modules/users/users.repository');

function authenticate(req, res, next) {
  const authorization = req.get('authorization');
  const [scheme, token] = authorization ? authorization.split(' ') : [];

  if (scheme !== 'Bearer' || !token) {
    return failure(res, 'Se requiere autenticación', 401);
  }

  try {
    req.user = jwt.verify(token, jwtConfig.secret);
    return next();
  } catch {
    return failure(res, 'El token no es válido o ha expirado', 401);
  }
}

async function requireCurrentUser(req, res, next) {
  const { id, empresaId } = req.user;
  const user = id && empresaId ? await users.findById(id, empresaId) : null;
  if (!user?.activo || !user.rol || user.empresaId !== empresaId || user.id !== id) {
    return failure(res, 'La sesión no es válida; vuelve a iniciar sesión', 401);
  }
  const { passwordHash, ...profile } = user;
  req.user = profile;
  return next();
}

module.exports = { authenticate, requireCurrentUser };
