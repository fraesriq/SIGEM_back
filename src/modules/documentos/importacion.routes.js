const express = require('express');
const { authenticate } = require('../../middlewares/auth.middleware');
const { requirePermiso } = require('../../middlewares/permission.middleware');
const { success, failure } = require('../../utils/response');
const { importarXml } = require('./importacion-xml.service');

const router = express.Router();
const MAX_XML = 1024 * 1024;
const leerCuerpo = express.raw({type:'multipart/form-data',limit:MAX_XML + 8192,inflate:false});
const nombreSeguro = nombre => Array.from(nombre.split(/[\\/]/).at(-1).replace(/[\p{C}]/gu,'').trim()).slice(0,200).join('') || 'factura.xml';

router.post('/importaciones', authenticate, requirePermiso('documentos:crear'), (req,res,next)=>{
  if (!req.is('multipart/form-data')) return failure(res,'Selecciona un archivo XML mediante el formulario.',415);
  leerCuerpo(req,res,err=>{
    if (err) return failure(res,err.status===413?'El archivo supera el límite de 1 MiB.':'No se pudo leer el archivo.',err.status===413?413:400);
    next();
  });
}, async (req,res)=>{
  let form;
  try {
    form = await new Response(req.body,{headers:{'content-type':req.get('content-type')}}).formData();
  } catch { return failure(res,'El formulario de carga no es válido.',400); }
  const campos = [...form.keys()];
  if (campos.some(k=>!['file','tipo','periodo'].includes(k)) || new Set(campos).size !== campos.length ||
      (form.has('periodo') && typeof form.get('periodo') !== 'string'))
    return failure(res,'Se espera un único archivo y un tipo de importación.',400);
  if (form.get('tipo') !== 'XML_DTE') return failure(res,'Solo está habilitada la carga XML de facturas tipo 33.',415);
  if (form.has('periodo')) return failure(res,'Omite el período: para XML se obtiene de la fecha de emisión de la factura.',400);
  const f = form.get('file');
  if (!f || typeof f === 'string' || !f.name) return failure(res,'Selecciona un archivo XML.',400);
  if (f.size > MAX_XML) return failure(res,'El archivo supera el límite de 1 MiB.',413);
  try {
    const resultado = await importarXml({empresaId:req.user.empresaId,usuarioId:req.user.id,ip:req.ip},
      nombreSeguro(f.name),Buffer.from(await f.arrayBuffer()));
    return success(res,resultado,resultado.estado === 'IMPORTADO' ? 201 : 200);
  } catch {
    // Nunca pasar el XML, los parámetros SQL o el mensaje del parser al log de diagnóstico.
    return failure(res,'No se pudo registrar la importación; no se guardaron cambios.',500);
  }
});
module.exports = router;
