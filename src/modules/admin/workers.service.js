const bcrypt = require('bcryptjs');
const { z } = require('zod');
const { enTransaccion } = require('../ventas/ventas.service');
const { registrar } = require('../../utils/bitacora');

const campos = {
  nombre: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(120),
  rol: z.enum(['ADMIN', 'ADMINISTRATIVO', 'BODEGA', 'VENTAS', 'CONTADOR'])
};
const alta = z.strictObject({ ...campos, password: z.string().min(8).refine(v => Buffer.byteLength(v) <= 72) });
const cambio = z.strictObject({ ...campos, activo: z.literal(false) }).partial();
const error = (statusCode, message) => Object.assign(new Error(message), { statusCode });
function validar(schema, body) {
  const result = schema.safeParse(body);
  if (!result.success || !Object.keys(result.data).length) throw error(400, 'Los datos enviados no son válidos');
  return result.data;
}

async function rolId(conn, codigo) {
  const [[rol]] = await conn.execute('SELECT id FROM rol WHERE codigo = ?', [codigo]);
  if (!rol) throw error(400, 'El rol indicado no existe');
  return rol.id;
}

function auditar(conn, actor, ip, id, accion, detalle) {
  return registrar({ empresaId: actor.empresaId, usuarioId: actor.id, accion, entidad: 'usuario', entidadId: id, detalle, ip }, conn);
}

// No propagar valores, claves compuestas ni la sentencia SQL en errores de escritura.
async function escribir(fn) {
  try {
    return await enTransaccion(fn);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') throw error(409, 'Ya existe un registro con esos datos');
    if (err.statusCode) throw err;
    throw error(500, 'No se pudo guardar el trabajador');
  }
}

async function crear(actor, body, ip) {
  const { nombre, email, rol, password } = validar(alta, body);
  const hash = await bcrypt.hash(password, 10);
  return escribir(async conn => {
    const [result] = await conn.execute(
      'INSERT INTO usuario (empresa_id, rol_id, nombre, email, password_hash, activo) VALUES (?,?,?,?,?,1)',
      [actor.empresaId, await rolId(conn, rol), nombre, email, hash]
    );
    await auditar(conn, actor, ip, result.insertId, 'CREAR_TRABAJADOR', { rol });
    return { id: result.insertId };
  });
}

async function editar(actor, id, body, ip) {
  const input = validar(cambio, body);
  if (!/^[1-9]\d*$/.test(id) || Number(id) > 4294967295) throw error(400, 'Identificador no válido');
  return escribir(async conn => {
    const [[actual]] = await conn.execute(
      'SELECT rol_id, nombre, email, activo FROM usuario WHERE id=? AND empresa_id=? FOR UPDATE', [id, actor.empresaId]
    );
    if (!actual) throw error(404, 'Trabajador no encontrado');
    const rol = input.rol === undefined ? actual.rol_id : await rolId(conn, input.rol);
    const nombre = input.nombre ?? actual.nombre, email = input.email ?? actual.email;
    const activo = input.activo === false ? 0 : actual.activo;
    await conn.execute('UPDATE usuario SET nombre=?, email=?, rol_id=?, activo=? WHERE id=? AND empresa_id=?',
      [nombre, email, rol, activo, id, actor.empresaId]);
    const basicos = ['nombre', 'email'].filter(k => input[k] !== undefined && input[k] !== actual[k]);
    if (basicos.length) await auditar(conn, actor, ip, id, 'MODIFICAR_TRABAJADOR', { campos: basicos });
    if (rol !== actual.rol_id) await auditar(conn, actor, ip, id, 'CAMBIAR_ROL', { rol: input.rol });
    if (activo !== actual.activo) await auditar(conn, actor, ip, id, 'DESACTIVAR_CUENTA', {});
    return { ok: true };
  });
}

module.exports = { crear, editar };
