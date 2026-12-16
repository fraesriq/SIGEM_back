const pool = require('../../config/database');
const { normalizarRut } = require('../compras/proveedores.service');

const periodoValido = p => typeof p === 'string' && p.length === 7 && /^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(p);
const importes = ['Neto', 'Exento', 'IVA', 'Total'];
const numericas = [...importes, ...importes.map(c => `${c} XML`), ...importes.map(c => `${c} RCV`)];
const columnas = ['Libro', 'Tipo', 'Folio', 'RUT empresa', 'RUT contraparte', 'Fecha XML', 'Fecha RCV',
  'ID XML', 'ID RCV', 'Estado', ...numericas, 'Observación'];

// Una sola lectura por empresa y período; nunca seguir vínculos históricos de conciliación.
const consulta = `
  SELECT 'XML' AS fuente, d.origen AS libro, CAST(d.folio AS CHAR) AS folio,
         e.rut AS empresa, d.rut_emisor AS emisor, d.rut_receptor AS receptor,
         CAST(d.monto_total AS CHAR) AS monto, CAST(d.id AS CHAR) AS id,
         CAST(d.fecha_emision AS CHAR) AS fecha, CAST(d.monto_neto AS CHAR) AS neto,
         CAST(d.monto_exento AS CHAR) AS exento, CAST(d.monto_iva AS CHAR) AS iva
    FROM documento_tributario d JOIN empresa e ON e.id = d.empresa_id
   WHERE d.empresa_id = ? AND d.tipo_documento = 33 AND d.origen IN ('COMPRA','VENTA')
     AND d.fecha_emision BETWEEN ? AND LAST_DAY(?)
  UNION ALL
  SELECT 'RCV', r.libro, CAST(r.folio AS CHAR), e.rut,
         CASE WHEN r.libro = 'COMPRA' THEN r.rut_contraparte ELSE e.rut END,
         CASE WHEN r.libro = 'VENTA' THEN r.rut_contraparte ELSE e.rut END,
         CAST(r.monto_total AS CHAR), CAST(r.id AS CHAR), CAST(r.fecha_documento AS CHAR),
         CAST(r.monto_neto AS CHAR), CAST(r.monto_exento AS CHAR), CAST(r.monto_iva AS CHAR)
    FROM rcv_registro r JOIN empresa e ON e.id = r.empresa_id
    JOIN importacion_archivo a ON a.id = r.importacion_id AND a.empresa_id = r.empresa_id
   WHERE r.empresa_id = ? AND r.periodo = ? AND r.tipo_documento = 33
     AND r.fecha_documento BETWEEN ? AND LAST_DAY(?)
  UNION ALL
  SELECT 'AGREGADOS', NULL, NULL, NULL, NULL, NULL, CAST(COUNT(*) AS CHAR), NULL, NULL, NULL, NULL, NULL
    FROM importacion_error i JOIN importacion_archivo a ON a.id = i.importacion_id
   WHERE a.empresa_id = ? AND a.periodo = ? AND a.tipo IN ('RCV_COMPRAS','RCV_VENTAS')
     AND i.codigo_error = 'NO_COMPARABLE'
   ORDER BY libro, folio, emisor, receptor, fuente, id`;

async function leerGrupos(id, periodo, { comparacionHistorica = false } = {}) {
  const inicio = `${periodo}-01`;
  const [filas] = await pool.execute(consulta, [id, inicio, inicio, id, periodo, inicio, inicio, id, periodo]);
  const grupos = new Map();
  let agregados = 0, invalidos = 0;
  for (const fila of filas) {
    const { fuente, libro, folio, empresa, emisor, receptor } = fila;
    if (fuente === 'AGREGADOS') {
      agregados = Number(fila.monto);
      continue;
    }
    const compra = libro === 'COMPRA';
    let propio, rutContraparte;
    try {
      propio = normalizarRut(empresa);
      rutContraparte = normalizarRut(compra ? emisor : receptor);
      if (normalizarRut(compra ? receptor : emisor) !== propio || rutContraparte === propio) {
        invalidos++;
        continue;
      }
    } catch {
      invalidos++;
      continue;
    }
    // En tipo 33 la factura pertenece al emisor. T5 compara por contraparte en ambos libros.
    const emisorFiscal = compra ? rutContraparte : propio;
    const clave = `${libro}:${folio}:${comparacionHistorica ? rutContraparte : emisorFiscal}`;
    if (!grupos.has(clave)) grupos.set(clave, { libro, folio, propio, rutContraparte, XML: [], RCV: [] });
    const grupo = grupos.get(clave);
    if (grupo.rutContraparte !== rutContraparte) grupo.rutContraparte = null;
    grupo[fuente].push({...fila, rutContraparte});
  }
  return { grupos, agregados, invalidos };
}

const montos = fila => fila ? [fila.neto, fila.exento, fila.iva, fila.monto] : [null, null, null, null];
const lista = (fuente, campo) => fuente.map(f => f[campo]).join(', ') || null;

function salidaTributaria(periodo, { grupos, agregados, invalidos }) {
  const filas = [];
  for (const { libro, folio, propio, rutContraparte, XML, RCV } of grupos.values()) {
    let estado, nota = null, unica, difXml, difRcv;
    if (XML.length > 1 || RCV.length > 1) {
      estado = 'NO_COMPARABLE';
      nota = 'Identidad ambigua: fuentes duplicadas. Neto/exento/IVA/total por registro: ' +
        [...XML, ...RCV].map(f => `${f.fuente} ${f.id} (${f.rutContraparte}): ${montos(f).map(m => m ?? 'sin dato').join('/')}`).join('; ');
    } else if (rutContraparte === null) {
      estado = 'CONFLICTO_RECEPTOR';
      difXml = XML[0];
      difRcv = RCV[0];
      nota = `Receptor XML: ${difXml.rutContraparte}; receptor RCV: ${difRcv.rutContraparte}.`;
    } else if (!XML.length || !RCV.length) {
      estado = XML.length ? 'SIN_RCV' : 'SIN_XML';
      unica = XML[0] || RCV[0];
    } else if (montos(XML[0]).every((v, i) => v === montos(RCV[0])[i])) {
      estado = 'COINCIDE';
      unica = XML[0]; // Ambos desgloses son idénticos.
    } else {
      estado = 'DIFERENCIA_MONTO';
      difXml = XML[0];
      difRcv = RCV[0];
    }
    filas.push([libro, '33', folio, propio, rutContraparte, lista(XML,'fecha'), lista(RCV,'fecha'),
      lista(XML,'id'), lista(RCV,'id'), estado, ...montos(unica), ...montos(difXml), ...montos(difRcv), nota]);
  }
  const aviso = nota => filas.push(columnas.map(c => c === 'Estado' ? 'NO_COMPARABLE' : c === 'Observación' ? nota : null));
  if (agregados) aviso(`Registros agregados sin identidad individual: ${agregados}.`);
  if (invalidos) aviso(`Registros sin identidad fiscal válida para la empresa: ${invalidos}.`);
  return { nombre: `tributario-${periodo}`, filtros: { periodo }, columnas, numericas, filas };
}

module.exports = { periodoValido, leerGrupos, salidaTributaria };
