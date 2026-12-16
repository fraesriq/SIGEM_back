const { failure } = require('../utils/response');
const { requireCurrentUser } = require('./auth.middleware');
const { findPermisos } = require('../modules/users/users.repository');

// Tanto el rol como sus permisos se consultan para la petición actual.
function requirePermisoVigente(permiso, rolExigido) {
  return [requireCurrentUser, async (req, res, next) => {
    if ((rolExigido && req.user.rol !== rolExigido) || !(await findPermisos(req.user.rolId)).includes(permiso))
      return failure(res, 'No tienes permiso para esta acción', 403);
    return next();
  }];
}

module.exports = { requirePermiso: requirePermisoVigente, requirePermisoVigente };
