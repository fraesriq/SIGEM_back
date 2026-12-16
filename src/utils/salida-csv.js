const { success, failure } = require('./response');

function celda(valor, numerica) {
  let texto = valor == null ? '' : String(valor);
  if (numerica && texto !== '') {
    if (!/^-?\d+(?:\.\d+)?$/.test(texto)) throw new TypeError('Decimal de exportación no válido');
  } else if (/^[\t\r\n]|^[\s\u0000-\u001f]*[=+@\-＝＋＠－]/u.test(texto)) {
    texto = `'${texto}`;
  }
  return /[";\r\n]/.test(texto) ? `"${texto.replaceAll('"','""')}"` : texto;
}

function serializar({columnas, numericas = [], filas}) {
  const esNumero = columnas.map(columna => numericas.includes(columna));
  const registros = [columnas.map(c => celda(c,false)).join(';')];
  for (const fila of filas) {
    if (fila.length !== columnas.length) throw new TypeError('Fila de exportación incompleta');
    registros.push(fila.map((v,i) => celda(v,esNumero[i])).join(';'));
  }
  return '\uFEFF' + registros.join('\r\n') + '\r\n';
}

async function responder(req, res, salida) {
  const {nombre, columnas, filas, filtros} = salida;
  res.set('Cache-Control','private, no-store');
  if (req.query.formato === undefined) return success(res,{columnas, filas});
  if (req.query.formato !== 'csv') return failure(res,'El formato de descarga disponible es CSV',400);
  const contenido = serializar(salida);
  // Confirmar la auditoría antes de entregar los bytes. Nunca guardar celdas ni documentos.
  await require('./bitacora').registrar({
    empresaId:req.user.empresaId, usuarioId:req.user.id, accion:'EXPORTAR_CSV', entidad:'reporte',
    ip:req.ip, detalle:{reporte:nombre, filtros, filas:filas.length}
  });
  return res.attachment(`${nombre}.csv`).type('text/csv; charset=utf-8').send(contenido);
}

module.exports = { serializar, responder };
