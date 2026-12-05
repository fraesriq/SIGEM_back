const express = require('express');
const pool = require('../../config/database');
const { authenticate } = require('../../middlewares/auth.middleware');
const { requirePermiso } = require('../../middlewares/permission.middleware');
const { success } = require('../../utils/response');
const { ahoraChile } = require('../../utils/fechas');

// Rutas montadas en /api: /usuarios, /roles-permisos, /bitacora, /parametros
const router = express.Router();
const verUsuarios = [authenticate, requirePermiso('usuarios:ver')];

router.get('/usuarios', verUsuarios, async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT u.id, u.nombre, u.email, r.codigo AS rol, u.activo,
            COALESCE(u.bloqueado_hasta > ?, 0) AS bloqueado,
            DATE_FORMAT(u.ultimo_login, '%Y-%m-%d %H:%i') AS ultimoLogin
       FROM usuario u JOIN rol r ON r.id = u.rol_id
      WHERE u.empresa_id = ? ORDER BY u.nombre`,
    [ahoraChile(), req.user.empresaId]
  );
  return success(res, rows.map((u) => ({
    ...u, activo: Boolean(u.activo), bloqueado: Boolean(Number(u.bloqueado)), ultimoLogin: u.ultimoLogin || undefined
  })));
});

router.get('/roles-permisos', verUsuarios, async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT r.codigo AS rol, r.nombre, CONCAT(p.modulo, ':', p.accion) AS permiso
       FROM rol r
       LEFT JOIN rol_permiso rp ON rp.rol_id = r.id
       LEFT JOIN permiso p ON p.id = rp.permiso_id
      ORDER BY r.id, p.modulo, p.accion`
  );
  const roles = new Map();
  for (const { rol, nombre, permiso } of rows) {
    if (!roles.has(rol)) roles.set(rol, { rol, nombre, permisos: [] });
    if (permiso) roles.get(rol).permisos.push(permiso);
  }
  return success(res, [...roles.values()]);
});

function detalleTexto(detalle) {
  if (detalle == null) return '';
  const obj = typeof detalle === 'string' ? (() => { try { return JSON.parse(detalle); } catch { return detalle; } })() : detalle;
  if (typeof obj !== 'object') return String(obj);
  return Object.entries(obj).map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : v}`).join(', ');
}

router.get('/bitacora', verUsuarios, async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT b.id, DATE_FORMAT(b.fecha, '%Y-%m-%d %H:%i') AS fecha, COALESCE(u.nombre, '(desconocido)') AS usuario,
            b.accion, CONCAT(b.entidad, IF(b.entidad_id IS NULL, '', CONCAT(' #', b.entidad_id))) AS entidad,
            COALESCE(b.ip, '—') AS ip, b.detalle
       FROM bitacora_auditoria b LEFT JOIN usuario u ON u.id = b.usuario_id
      WHERE b.empresa_id = ?
      ORDER BY b.fecha DESC, b.id DESC
      LIMIT 500`,
    [req.user.empresaId]
  );
  return success(res, rows.map((b) => ({ ...b, detalle: detalleTexto(b.detalle) })));
});

router.get('/parametros', authenticate, requirePermiso('parametros:ver'), async (req, res) => {
  const [rows] = await pool.execute(
    'SELECT clave, valor, COALESCE(descripcion, \'\') AS descripcion FROM parametro_empresa WHERE empresa_id = ? ORDER BY id',
    [req.user.empresaId]
  );
  return success(res, rows);
});

module.exports = router;
