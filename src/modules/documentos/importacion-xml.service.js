const { createHash } = require('node:crypto');
const { leerFactura } = require('./factura33');
const { normalizarRut } = require('../compras/proveedores.service');
const { enTransaccion } = require('../ventas/ventas.service');
const { registrar } = require('../../utils/bitacora');
const { ahoraChile } = require('../../utils/fechas');

const errorArchivo = (codigo, mensaje) => ({linea: null, codigo, mensaje});
function rutGuardado(valor) {
  try { return normalizarRut(valor); } catch { return null; }
}

async function guardarDocumento(conn, empresaId, origen, archivoId, f) {
  const [[proveedor]] = origen === 'COMPRA' ? await conn.execute(
    'SELECT id FROM proveedor WHERE empresa_id=? AND rut=?', [empresaId, f.rutEmisor]
  ) : [[]];
  const [doc] = await conn.execute(
    `INSERT INTO documento_tributario
     (empresa_id,origen,tipo_documento,folio,rut_emisor,rut_receptor,proveedor_id,fecha_emision,
      monto_neto,monto_exento,monto_iva,monto_total,xml_contenido,importacion_id)
     VALUES(?,?,33,?,?,?,?,?,?,?,?,?,?,?)`,
    [empresaId,origen,f.folio,f.rutEmisor,f.rutReceptor,proveedor?.id ?? null,f.fecha,
      f.neto,f.exento,f.iva,f.total,f.original,archivoId]
  );
  // Una factura tiene un máximo acotado de detalles. Los valores siempre van parametrizados.
  await conn.execute(`INSERT INTO documento_tributario_detalle
    (documento_id,linea,descripcion,cantidad,precio_unitario,monto_linea) VALUES
    ${f.detalles.map(()=>'(?,?,?,?,?,?)').join(',')}`,
  f.detalles.flatMap(l=>[doc.insertId,l.linea,l.descripcion,l.cantidad,l.precio,l.monto]));
  return doc.insertId;
}

async function importarXml({ empresaId, usuarioId, ip }, archivo, bytes) {
  const hash = createHash('sha256').update(bytes).digest('hex');
  let factura, error;
  try { factura = leerFactura(bytes); }
  catch (e) {
    if (!e.codigo) throw e;
    error = errorArchivo(e.codigo, e.message);
  }
  return enTransaccion(async conn => {
    // Una decisión por empresa: incluye los reenvíos simultáneos con el mismo hash o identidad.
    const [[empresa]] = await conn.execute('SELECT rut FROM empresa WHERE id=? FOR UPDATE',[empresaId]);
    const [[previo]] = await conn.execute(
      'SELECT id,tipo,registros_error FROM importacion_archivo WHERE empresa_id=? AND hash_sha256=?',[empresaId,hash]);
    const resultado = {archivo,total:1,ok:0,error:0,estado:'RECHAZADO',errores:[]};
    let archivoId = previo?.id;
    let origen, documentoId;
    if (previo && previo.tipo !== 'XML_DTE') {
      error = errorArchivo('TIPO_EN_CONFLICTO','El archivo ya fue registrado con otro tipo.');
    } else if (previo?.registros_error) {
      const [[anterior]] = await conn.execute(`SELECT linea,codigo_error AS codigo,mensaje FROM importacion_error
        WHERE importacion_id=? ORDER BY id LIMIT 1`,[archivoId]);
      error = anterior ?? errorArchivo('ARCHIVO_RECHAZADO','La importación original fue rechazada.');
    } else if (!error) {
      const rut = rutGuardado(empresa.rut);
      const compra = factura.rutReceptor === rut, venta = factura.rutEmisor === rut;
      if (compra === venta) error = errorArchivo('EMPRESA_NO_CORRESPONDE','Emisor y receptor no identifican una compra o venta de esta empresa.');
      else {
        origen = compra ? 'COMPRA' : 'VENTA';
        const [candidatos] = await conn.execute(`SELECT id,rut_emisor FROM documento_tributario
          WHERE empresa_id=? AND tipo_documento=33 AND folio=CAST(? AS UNSIGNED)`,[empresaId,factura.folio]);
        const iguales = candidatos.filter(c=>rutGuardado(c.rut_emisor) === factura.rutEmisor);
        const [[guardado]] = iguales.length === 1 ? await conn.execute(`SELECT SHA2(xml_contenido,256) AS huella
          FROM documento_tributario WHERE id=? AND empresa_id=?`,[iguales[0].id,empresaId]) : [[]];
        if (guardado?.huella === hash) {
          documentoId = iguales[0].id;
          resultado.estado = 'DUPLICADO';
        } else if (iguales.length || previo) {
          error = errorArchivo('IDENTIDAD_EN_CONFLICTO','La identidad o el archivo ya están registrados con otro contenido. No se modificó el original.');
        }
      }
    }
    if (error) {
      resultado.errores.push(error);
      resultado.error = 1;
    } else if (!documentoId) {
      resultado.estado = 'IMPORTADO';
      resultado.ok = 1;
    }
    if (!previo) {
      const [nuevo] = await conn.execute(`INSERT INTO importacion_archivo
        (empresa_id,usuario_id,tipo,nombre_archivo,hash_sha256,periodo,registros_total,registros_ok,registros_error,fecha)
        VALUES(?,?,'XML_DTE',?,?,?,1,?,?,?)`,
      [empresaId,usuarioId,archivo,hash,factura?.fecha.slice(0,7) ?? null,resultado.ok,resultado.error,ahoraChile()]);
      archivoId = nuevo.insertId;
      if (error) await conn.execute(`INSERT INTO importacion_error(importacion_id,linea,codigo_error,mensaje)
        VALUES(?,?,?,?)`,[archivoId,error.linea,error.codigo,error.mensaje]);
      if (resultado.ok) documentoId = await guardarDocumento(conn,empresaId,origen,archivoId,factura);
    }
    await registrar({empresaId,usuarioId,ip,accion:'IMPORTAR_XML',entidad:'importacion_archivo',entidadId:archivoId,
      detalle:{archivo,estado:resultado.estado,total:1,ok:resultado.ok,error:resultado.error,
        codigo:error?.codigo ?? null,documentoId:documentoId ?? null}},conn);
    return {...resultado,importacionId:archivoId,documentoId:documentoId ?? null};
  });
}

module.exports = { importarXml };
