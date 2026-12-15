const pool = require('../../config/database');
const { ahoraChile } = require('../../utils/fechas');

// Columnas públicas del usuario (sin password_hash), con su rol y empresa.
const SELECT_USUARIO = `
  SELECT u.id, u.empresa_id AS empresaId, u.nombre, u.email, u.activo,
         u.intentos_fallidos AS intentosFallidos, u.bloqueado_hasta AS bloqueadoHasta,
         COALESCE(u.bloqueado_hasta > ?, 0) AS bloqueado,
         u.ultimo_login AS ultimoLogin, u.creado_en AS creadoEn,
         r.id AS rolId, r.codigo AS rol, r.nombre AS rolNombre,
         COALESCE(e.nombre_fantasia, e.razon_social) AS empresa
    FROM usuario u
    JOIN rol r ON r.id = u.rol_id
    JOIN empresa e ON e.id = u.empresa_id`;

async function findByEmailWithPassword(email) {
  const [rows] = await pool.execute(
    `${SELECT_USUARIO.replace('u.id,', 'u.id, u.password_hash AS passwordHash,')}
      WHERE u.email = ? LIMIT 2`,
    [ahoraChile(), email]
  );
  return rows.length === 1 ? rows[0] : null;
}

async function findById(id, empresaId) {
  const [rows] = await pool.execute(`${SELECT_USUARIO} WHERE u.id = ? AND u.empresa_id = ? LIMIT 1`, [ahoraChile(), id, empresaId]);
  return rows[0] || null;
}

async function findAll(empresaId) {
  const [rows] = await pool.execute(`${SELECT_USUARIO} WHERE u.empresa_id = ? ORDER BY u.nombre`, [ahoraChile(), empresaId]);
  return rows;
}

/** Permisos del rol en formato "modulo:accion", igual que el front. */
async function findPermisos(rolId) {
  const [rows] = await pool.execute(
    `SELECT CONCAT(p.modulo, ':', p.accion) AS permiso
       FROM rol_permiso rp JOIN permiso p ON p.id = rp.permiso_id
      WHERE rp.rol_id = ? ORDER BY p.modulo, p.accion`,
    [rolId]
  );
  return rows.map((r) => r.permiso);
}

/** Parámetro numérico de la empresa (tabla parametro_empresa) con valor por defecto. */
async function getParametroEntero(empresaId, clave, fallback) {
  const [rows] = await pool.execute(
    'SELECT valor FROM parametro_empresa WHERE empresa_id = ? AND clave = ? LIMIT 1',
    [empresaId, clave]
  );
  const value = Number.parseInt(rows[0]?.valor, 10);
  return Number.isInteger(value) && value > 0 ? value : fallback;
}

async function registrarLoginExitoso(id) {
  await pool.execute(
    'UPDATE usuario SET intentos_fallidos = 0, bloqueado_hasta = NULL, ultimo_login = ? WHERE id = ?',
    [ahoraChile(), id]
  );
}

/** Suma un intento fallido y bloquea la cuenta si llega al máximo. Devuelve true si quedó bloqueada. */
async function registrarIntentoFallido(id, maxIntentos, minutosBloqueo) {
  await pool.execute(
    `UPDATE usuario
        SET intentos_fallidos = intentos_fallidos + 1,
            bloqueado_hasta = IF(intentos_fallidos >= ?, DATE_ADD(?, INTERVAL ? MINUTE), bloqueado_hasta)
      WHERE id = ?`,
    [maxIntentos, ahoraChile(), minutosBloqueo, id]
  );
  const [rows] = await pool.execute(
    'SELECT bloqueado_hasta > ? AS bloqueado FROM usuario WHERE id = ?',
    [ahoraChile(), id]
  );
  return Boolean(rows[0]?.bloqueado);
}

async function registrarBitacora({ empresaId, usuarioId, accion, entidadId, detalle, ip }) {
  if (!empresaId) return; // la tabla exige empresa_id
  await pool.execute(
    `INSERT INTO bitacora_auditoria (empresa_id, usuario_id, accion, entidad, entidad_id, detalle, ip, fecha)
     VALUES (?, ?, ?, 'usuario', ?, ?, ?, ?)`,
    [empresaId, usuarioId ?? null, accion, entidadId ?? null, JSON.stringify(detalle ?? {}), ip ?? null, ahoraChile()]
  );
}

module.exports = {
  findByEmailWithPassword,
  findById,
  findAll,
  findPermisos,
  getParametroEntero,
  registrarLoginExitoso,
  registrarIntentoFallido,
  registrarBitacora
};
