const { z } = require('zod');
const pool = require('../../config/database');
const { enTransaccion } = require('../ventas/ventas.service');
const { registrar } = require('../../utils/bitacora');

const ficha = z.strictObject({
  razonSocial: z.string().trim().min(1).max(150),
  nombreFantasia: z.string().trim().max(150).optional(),
  direccion: z.string().trim().max(200).optional(),
  diasAlertaVencimiento: z.number().int().min(0).max(365)
});
const clave = 'dias_alerta_vencimiento';
const error = (statusCode, message) => Object.assign(new Error(message), { statusCode });

async function leer(empresaId, conn = pool, bloquear = false) {
  const [[fila]] = await conn.execute(`
    SELECT e.razon_social AS razonSocial, COALESCE(e.nombre_fantasia, '') AS nombreFantasia,
           COALESCE(e.direccion, '') AS direccion, COALESCE(p.valor, '7') AS diasAlertaVencimiento
      FROM empresa e LEFT JOIN parametro_empresa p ON p.empresa_id=e.id AND p.clave=?
     WHERE e.id=? ${bloquear ? 'FOR UPDATE' : ''}`, [clave, empresaId]);
  if (!fila) throw error(404, 'Empresa no encontrada');
  return { ...fila, diasAlertaVencimiento: Number(fila.diasAlertaVencimiento) };
}

async function guardar(actor, body, ip) {
  const entrada = ficha.safeParse(body);
  if (!entrada.success) throw error(400, 'Los datos enviados no son válidos');
  const { razonSocial, nombreFantasia = '', direccion = '', diasAlertaVencimiento } = entrada.data;
  const despues = { razonSocial, nombreFantasia, direccion, diasAlertaVencimiento };
  const { empresaId, id: usuarioId } = actor;
  try {
    return await enTransaccion(async conn => {
      const antes = await leer(empresaId, conn, true);
      await conn.execute('UPDATE empresa SET razon_social=?, nombre_fantasia=?, direccion=? WHERE id=?',
        [razonSocial, nombreFantasia || null, direccion || null, empresaId]);
      await conn.execute(`INSERT INTO parametro_empresa(empresa_id,clave,valor) VALUES(?,?,?)
        ON DUPLICATE KEY UPDATE valor=?`, [empresaId, clave, String(diasAlertaVencimiento), String(diasAlertaVencimiento)]);
      await registrar({ empresaId, usuarioId, accion: 'MODIFICAR_CONFIGURACION', entidad: 'empresa',
        entidadId: empresaId, detalle: { antes, despues }, ip }, conn);
      return despues;
    });
  } catch (err) {
    if (err.statusCode) throw err;
    throw error(500, 'No se pudo guardar la configuración');
  }
}

module.exports = { leer, guardar };
