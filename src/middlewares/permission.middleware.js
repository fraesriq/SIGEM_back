const pool = require('../config/database');
const { failure } = require('../utils/response');
const { requireCurrentUser } = require('./auth.middleware');
const { findPermisos } = require('../modules/users/users.repository');

// Permisos por rol ("modulo:accion"), cacheados un minuto para no consultar en cada request.
const cache = new Map();
const TTL_MS = 60 * 1000;

async function permisosDeRol(rolCodigo) {
  const hit = cache.get(rolCodigo);
  if (hit && hit.expira > Date.now()) return hit.permisos;
  const [rows] = await pool.execute(
    `SELECT CONCAT(p.modulo, ':', p.accion) AS permiso
       FROM rol r JOIN rol_permiso rp ON rp.rol_id = r.id JOIN permiso p ON p.id = rp.permiso_id
      WHERE r.codigo = ?`,
    [rolCodigo]
  );
  const permisos = new Set(rows.map((r) => r.permiso));
  cache.set(rolCodigo, { permisos, expira: Date.now() + TTL_MS });
  return permisos;
}

/** Exige que el usuario autenticado tenga el permiso indicado (ej. "ventas:ver"). */
function requirePermiso(permiso) {
  return [requireCurrentUser, async (req, res, next) => {
    const permisos = await permisosDeRol(req.user.rol);
    if (!permisos.has(permiso)) return failure(res, 'No tienes permiso para esta acción', 403);
    return next();
  }];
}

// Las operaciones de gestión de T6 observan revocaciones en la siguiente petición.
function requirePermisoVigente(permiso, rolExigido) {
  return [requireCurrentUser, async (req, res, next) => {
    if ((rolExigido && req.user.rol !== rolExigido) || !(await findPermisos(req.user.rolId)).includes(permiso))
      return failure(res, 'No tienes permiso para esta acción', 403);
    return next();
  }];
}

module.exports = { requirePermiso, permisosDeRol, requirePermisoVigente };
