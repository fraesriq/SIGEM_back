const { z } = require('zod');
const pool = require('../../config/database');
const { registrar } = require('../../utils/bitacora');
const { enTransaccion } = require('../ventas/ventas.service');

const error = (statusCode, message) => Object.assign(new Error(message), { statusCode });
const invalido = () => error(400, 'Los datos enviados no son válidos');
const columnas = {
  rut: 'rut', razonSocial: 'razon_social', contactoNombre: 'contacto_nombre',
  email: 'email', telefono: 'telefono', direccion: 'direccion'
};
const limites = { razonSocial: 150, contactoNombre: 100, email: 120, telefono: 30, direccion: 200 };
const correo = z.string().email();

function normalizarRut(valor) {
  const partes = /^(\d{1,8}|\d{1,2}\.\d{3}\.\d{3}|\d{1,3}\.\d{3})-?([\dkK])$/.exec(valor);
  if (!partes) throw invalido();
  const numero = String(Number(partes[1].replaceAll('.', '')));
  if (numero === '0') throw invalido();
  let suma = 0;
  for (let i = 0; i < numero.length; i++) suma += Number(numero[numero.length - 1 - i]) * (2 + i % 6);
  const digito = '0123456789K'[(11 - suma % 11) % 11];
  if (digito !== partes[2].toUpperCase()) throw invalido();
  return `${numero}-${digito}`;
}

function validar(body, alta) {
  if (!body || typeof body !== 'object' || Array.isArray(body) || !Object.keys(body).length) throw invalido();
  if (alta && (!Object.hasOwn(body, 'rut') || !Object.hasOwn(body, 'razonSocial'))) throw invalido();
  const datos = {};
  for (const [campo, valor] of Object.entries(body)) {
    if (!Object.hasOwn(columnas, campo)) throw invalido();
    const opcional = campo !== 'rut' && campo !== 'razonSocial';
    if (opcional && valor === null) { datos[campo] = null; continue; }
    if (typeof valor !== 'string') throw invalido();
    const texto = valor.trim();
    if (campo === 'rut') { datos.rut = normalizarRut(texto); continue; }
    if ((!opcional && !texto) || Array.from(texto).length > limites[campo]) throw invalido();
    if (campo === 'email' && texto && !correo.safeParse(texto).success) throw invalido();
    datos[campo] = texto || null;
  }
  return datos;
}

async function listar(empresaId) {
  try {
    const [rows] = await pool.execute(`SELECT id, rut, razon_social AS razonSocial,
      contacto_nombre AS contactoNombre, email, telefono, direccion FROM proveedor
      WHERE empresa_id=? ORDER BY razon_social, id`, [empresaId]);
    return rows;
  } catch {
    throw error(500, 'No se pudo consultar el catálogo de proveedores');
  }
}

async function guardar(actor, body, ip, id = null) {
  const alta = id === null;
  if (!alta && (!/^[1-9]\d*$/.test(id) || Number(id) > 4294967295)) throw error(400, 'Identificador no válido');
  const datos = validar(body, alta);
  const campos = Object.keys(datos);
  try {
    return await enTransaccion(async conn => {
      if (!alta) {
        const [[actual]] = await conn.execute('SELECT id FROM proveedor WHERE empresa_id=? AND id=? FOR UPDATE',
          [actor.empresaId, id]);
        if (!actual) throw error(404, 'Proveedor no encontrado');
      }
      if (datos.rut) {
        // Incluye registros históricos con puntos o sin guion, sin modificar sus claves.
        const [[otro]] = await conn.execute(`SELECT id FROM proveedor WHERE empresa_id=?
          AND TRIM(LEADING '0' FROM REPLACE(REPLACE(TRIM(rut),'.',''),'-',''))=?
          AND id<>? LIMIT 1`, [actor.empresaId, datos.rut.replace('-', ''), id ?? 0]);
        if (otro) throw error(409, 'Ya existe un registro con esos datos');
      }
      // Los identificadores SQL proceden exclusivamente del mapa cerrado de campos.
      const asignaciones = campos.map(c => `${columnas[c]}=?`).join(',');
      if (alta) {
        const [result] = await conn.execute(`INSERT INTO proveedor SET empresa_id=?,${asignaciones}`,
          [actor.empresaId, ...Object.values(datos)]);
        id = result.insertId;
      } else {
        await conn.execute(`UPDATE proveedor SET ${asignaciones} WHERE empresa_id=? AND id=?`,
          [...Object.values(datos), actor.empresaId, id]);
      }
      await registrar({ empresaId: actor.empresaId, usuarioId: actor.id, accion: alta ? 'CREAR_PROVEEDOR' : 'MODIFICAR_PROVEEDOR',
        entidad: 'proveedor', entidadId: id, detalle: { campos }, ip }, conn);
      return alta ? { id } : { ok: true };
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') throw error(409, 'Ya existe un registro con esos datos');
    if (err.statusCode === 404 || err.statusCode === 409) throw err;
    throw error(500, 'No se pudo guardar el proveedor');
  }
}

module.exports = { listar, guardar, normalizarRut };
