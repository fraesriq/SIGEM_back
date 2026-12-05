const pool = require('../config/database');
const { ahoraChile } = require('./fechas');

/** Registra una acción en bitacora_auditoria. Acepta una conexión para quedar dentro de una transacción. */
async function registrar({ empresaId, usuarioId, accion, entidad, entidadId, detalle, ip }, conn = pool) {
  await conn.execute(
    `INSERT INTO bitacora_auditoria (empresa_id, usuario_id, accion, entidad, entidad_id, detalle, ip, fecha)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [empresaId, usuarioId ?? null, accion, entidad, entidadId ?? null, JSON.stringify(detalle ?? {}), ip ?? null, ahoraChile()]
  );
}

module.exports = { registrar };
