const pool = require('../config/database');

/**
 * Trae las líneas de detalle de varios documentos a la vez y las agrupa por id del padre.
 * `sql` debe devolver las columnas padreId, producto, cantidad y precio, y filtrar con "IN (?)".
 */
async function lineasPorPadre(sql, ids) {
  const mapa = new Map();
  if (!ids.length) return mapa;
  const [rows] = await pool.query(sql, [ids]);
  for (const { padreId, ...linea } of rows) {
    if (!mapa.has(padreId)) mapa.set(padreId, []);
    mapa.get(padreId).push(linea);
  }
  return mapa;
}

module.exports = { lineasPorPadre };
