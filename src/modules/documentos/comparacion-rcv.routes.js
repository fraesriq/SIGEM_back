const express = require('express');
const { authenticate, requireCurrentUser } = require('../../middlewares/auth.middleware');
const { requirePermiso } = require('../../middlewares/permission.middleware');
const { findPermisos } = require('../users/users.repository');
const { periodoValido, leerGrupos, salidaTributaria } = require('./exportacion-contable.service');
const { fechaChile } = require('../../utils/fechas');
const { success, failure } = require('../../utils/response');

const router = express.Router();

const contador = {
  COINCIDE: 'coincidentes', DIFERENCIA_MONTO: 'diferencias',
  SIN_XML: 'sinXml', SIN_RCV: 'sinRcv', NO_COMPARABLE: 'noComparables'
};

function comparar(periodo, { grupos, agregados, invalidos }) {
  const resumen = { coincidentes: 0, diferencias: 0, sinXml: 0, sinRcv: 0, noComparables: agregados + invalidos };
  const registros = [];
  for (const { libro, folio, rutContraparte, XML, RCV } of grupos.values()) {
    const montoXml = XML.length === 1 ? XML[0].monto : null;
    const montoRcv = RCV.length === 1 ? RCV[0].monto : null;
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
  if (!periodoValido(periodo)) {
    return failure(res, 'El período debe ser un mes válido con formato AAAA-MM.', 400);
  }
  return success(res, comparar(periodo, await leerGrupos(req.user.empresaId, periodo, {comparacionHistorica:true})));
});

router.get('/exportacion-contable', authenticate, requireCurrentUser, async (req, res) => {
  const permisos = await findPermisos(req.user.rolId);
  if (!permisos.includes('documentos:ver') || !permisos.includes('reportes:crear')) {
    return failure(res, 'No tienes permiso para esta acción', 403);
  }
  const { periodo } = req.query;
  if (!periodoValido(periodo)) return failure(res, 'El período debe ser un mes válido con formato AAAA-MM.', 400);
  const fuente = await leerGrupos(req.user.empresaId, periodo);
  return require('../../utils/salida-csv').responder(req, res, salidaTributaria(periodo, fuente));
});

module.exports = router;
