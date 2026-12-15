const express = require('express');
const pool = require('../../config/database');
const { authenticate } = require('../../middlewares/auth.middleware');
const { requirePermiso } = require('../../middlewares/permission.middleware');
const { normalizarRut } = require('../compras/proveedores.service');
const { fechaChile } = require('../../utils/fechas');
const { success, failure } = require('../../utils/response');

const router = express.Router();

// Una sola lectura consistente. No se usan vínculos ni estados de conciliaciones anteriores.
const consulta = `
  SELECT 'XML' AS fuente, d.origen AS libro, CAST(d.folio AS CHAR) AS folio,
         e.rut AS empresa, d.rut_emisor AS emisor, d.rut_receptor AS receptor,
         CAST(d.monto_total AS CHAR) AS monto
    FROM documento_tributario d JOIN empresa e ON e.id = d.empresa_id
   WHERE d.empresa_id = ? AND d.tipo_documento = 33 AND d.origen IN ('COMPRA','VENTA')
     AND d.fecha_emision BETWEEN ? AND LAST_DAY(?)
  UNION ALL
  SELECT 'RCV', r.libro, CAST(r.folio AS CHAR), e.rut,
         CASE WHEN r.libro = 'COMPRA' THEN r.rut_contraparte ELSE e.rut END,
         CASE WHEN r.libro = 'VENTA' THEN r.rut_contraparte ELSE e.rut END,
         CAST(r.monto_total AS CHAR)
    FROM rcv_registro r JOIN empresa e ON e.id = r.empresa_id
    JOIN importacion_archivo a ON a.id = r.importacion_id AND a.empresa_id = r.empresa_id
   WHERE r.empresa_id = ? AND r.periodo = ? AND r.tipo_documento = 33
     AND r.fecha_documento BETWEEN ? AND LAST_DAY(?)
  UNION ALL
  SELECT 'AGREGADOS', NULL, NULL, NULL, NULL, NULL, CAST(COUNT(*) AS CHAR)
    FROM importacion_error i JOIN importacion_archivo a ON a.id = i.importacion_id
   WHERE a.empresa_id = ? AND a.periodo = ? AND a.tipo IN ('RCV_COMPRAS','RCV_VENTAS')
     AND i.codigo_error = 'NO_COMPARABLE'
  ORDER BY libro, folio, emisor, receptor`;

const contador = {
  COINCIDE: 'coincidentes', DIFERENCIA_MONTO: 'diferencias',
  SIN_XML: 'sinXml', SIN_RCV: 'sinRcv', NO_COMPARABLE: 'noComparables'
};

function comparar(periodo, filas) {
  const grupos = new Map();
  const resumen = { coincidentes: 0, diferencias: 0, sinXml: 0, sinRcv: 0, noComparables: 0 };
  for (const { fuente, libro, folio, empresa, emisor, receptor, monto } of filas) {
    if (fuente === 'AGREGADOS') {
      resumen.noComparables += Number(monto);
      continue;
    }
    let rutContraparte;
    try {
      const propio = normalizarRut(empresa);
      const compra = libro === 'COMPRA';
      rutContraparte = normalizarRut(compra ? emisor : receptor);
      if (normalizarRut(compra ? receptor : emisor) !== propio || rutContraparte === propio) {
        resumen.noComparables++;
        continue;
      }
    } catch {
      resumen.noComparables++;
      continue;
    }
    const clave = `${libro}:${folio}:${rutContraparte}`;
    if (!grupos.has(clave)) grupos.set(clave, { libro, folio, rutContraparte, XML: [], RCV: [] });
    grupos.get(clave)[fuente].push(monto);
  }

  const registros = [];
  for (const { libro, folio, rutContraparte, XML, RCV } of grupos.values()) {
    const montoXml = XML.length === 1 ? XML[0] : null;
    const montoRcv = RCV.length === 1 ? RCV[0] : null;
    let estado;
    if (XML.length > 1 || RCV.length > 1) estado = 'NO_COMPARABLE';
    else if (!XML.length) estado = 'SIN_XML';
    else if (!RCV.length) estado = 'SIN_RCV';
    else estado = montoXml === montoRcv ? 'COINCIDE' : 'DIFERENCIA_MONTO';
    resumen[contador[estado]]++;
    registros.push({ libro, tipo: 33, folio, rutContraparte, estado, montoRcv, montoXml });
  }
  return { periodo, resumen, registros };
}

router.get('/rcv/comparacion', authenticate, requirePermiso('documentos:ver'), async (req, res) => {
  const periodo = req.query.periodo === undefined ? fechaChile().slice(0, 7) : req.query.periodo;
  if (typeof periodo !== 'string' || periodo.length !== 7 || !/^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(periodo)) {
    return failure(res, 'El período debe ser un mes válido con formato AAAA-MM.', 400);
  }
  const id = req.user.empresaId, inicio = `${periodo}-01`;
  const [filas] = await pool.execute(consulta, [id, inicio, inicio, id, periodo, inicio, inicio, id, periodo]);
  return success(res, comparar(periodo, filas));
});

module.exports = router;
