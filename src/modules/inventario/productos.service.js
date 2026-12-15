const { z } = require('zod');
const { enTransaccion } = require('../ventas/ventas.service');
const { registrar } = require('../../utils/bitacora');

const error = (statusCode, message) => Object.assign(new Error(message), { statusCode });
const texto = max => z.string().trim().min(1).refine(value => [...value].length <= max);
// Compara el número con su representación a la escala del DDL; no redondea el valor guardado.
const decimal = (enteros, escala) => z.number().refine(value =>
  value >= 0 && value < 10 ** enteros && Number(value.toFixed(escala)) === value);
const campos = {
  codigo: texto(40), nombre: texto(150), categoriaId: z.number().int().positive().max(4294967295).nullable(),
  unidad: texto(15), costoPromedio: decimal(12, 2), precioVenta: decimal(12, 2), stockMinimo: decimal(9, 3),
  controlaVencimiento: z.boolean()
};
const alta = z.strictObject(campos);
const cambio = alta.partial();
const columnas = {
  codigo: 'codigo', nombre: 'nombre', categoriaId: 'categoria_id', unidad: 'unidad_medida',
  costoPromedio: 'costo_promedio', precioVenta: 'precio_venta', stockMinimo: 'stock_minimo',
  controlaVencimiento: 'controla_vencimiento'
};

async function guardar(actor, id, body, ip) {
  const result = (id === null ? alta : cambio).safeParse(body);
  if (!result.success || !Object.keys(result.data).length) throw error(400, 'Los datos enviados no son válidos');
  const data = result.data, keys = Object.keys(data);
  const cols = keys.map(k => columnas[k]), values = keys.map(k => data[k]);
  try {
    return await enTransaccion(async conn => {
      if (id !== null) {
        const [[actual]] = await conn.execute('SELECT id FROM producto WHERE empresa_id=? AND id=? FOR UPDATE', [actor.empresaId, id]);
        if (!actual) throw error(404, 'Producto no encontrado');
      }
      if (data.categoriaId != null) {
        const [[categoria]] = await conn.execute('SELECT id FROM categoria WHERE empresa_id=? AND id=? FOR SHARE', [actor.empresaId, data.categoriaId]);
        if (!categoria) throw error(400, 'La categoría indicada no es válida');
      }
      let productoId = id;
      if (id === null) {
        const [row] = await conn.execute(
          `INSERT INTO producto (empresa_id,${cols.join(',')}) VALUES (?,${cols.map(() => '?').join(',')})`,
          [actor.empresaId, ...values]);
        productoId = row.insertId;
      } else {
        await conn.execute(`UPDATE producto SET ${cols.map(col => `${col}=?`).join(',')} WHERE empresa_id=? AND id=?`,
          [...values, actor.empresaId, id]);
      }
      await registrar({
        empresaId: actor.empresaId, usuarioId: actor.id, accion: id === null ? 'CREAR_PRODUCTO' : 'MODIFICAR_PRODUCTO',
        entidad: 'producto', entidadId: productoId, detalle: { campos: keys }, ip
      }, conn);
      return id === null ? { id: productoId } : { ok: true };
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') throw error(409, 'Ya existe un producto con ese código');
    if (err.statusCode) throw err;
    throw error(500, 'No se pudo guardar el producto');
  }
}

const crear = (actor, body, ip) => guardar(actor, null, body, ip);
async function editar(actor, id, body, ip) {
  if (!/^[1-9]\d*$/.test(id) || Number(id) > 4294967295) throw error(400, 'Identificador no válido');
  return guardar(actor, Number(id), body, ip);
}
module.exports = { crear, editar };
