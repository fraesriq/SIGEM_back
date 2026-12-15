const {createHash} = require('node:crypto');
const {leerRcv} = require('./perfil-rcv');
const {normalizarRut} = require('../compras/proveedores.service');
const {enTransaccion} = require('../ventas/ventas.service');
const {registrar} = require('../../utils/bitacora');
const {ahoraChile} = require('../../utils/fechas');

const observacion = (linea,codigo,mensaje) => ({linea,codigo,mensaje});
function rutCanonico(rut) {
  try { return normalizarRut(rut); } catch { return null; }
}
const campos = ['fecha','neto','exento','iva','total'];

// Solo se escriben registros RCV. No se crean ni vinculan documentos u operaciones comerciales.
async function insertarFila(conn, empresaId, libro, periodo, archivoId, fila) {
  const [previos] = await conn.execute(`SELECT rut_contraparte,periodo,razon_social,fecha_documento fecha,
    CAST(monto_neto AS CHAR) neto,CAST(monto_exento AS CHAR) exento,
    CAST(monto_iva AS CHAR) iva,CAST(monto_total AS CHAR) total
    FROM rcv_registro WHERE empresa_id=? AND libro=? AND tipo_documento=33 AND folio=CAST(? AS UNSIGNED)`,
  [empresaId,libro,fila.folio]);
  const iguales=previos.filter(p=>rutCanonico(p.rut_contraparte)===fila.rutContraparte);
  if (libro==='VENTA' && iguales.length!==previos.length)
    return observacion(fila.linea,'IDENTIDAD_EN_CONFLICTO','El folio de venta ya existe con otra contraparte.');
  if (iguales.length) {
    const [p]=iguales;
    if (iguales.length===1 && p.periodo===periodo && (p.razon_social||'')===(fila.razonSocial||'') &&
        campos.every(k=>p[k]===fila[k])) return 'DUPLICADO';
    return observacion(fila.linea,'IDENTIDAD_EN_CONFLICTO','Ya existe esa identidad con datos diferentes. Se conservó la fila original.');
  }
  await conn.execute(`INSERT INTO rcv_registro(empresa_id,importacion_id,libro,periodo,tipo_documento,folio,
    rut_contraparte,razon_social,fecha_documento,monto_neto,monto_exento,monto_iva,monto_total)
    VALUES(?,?,?,?,33,?,?,?,?,?,?,?,?)`,
  [empresaId,archivoId,libro,periodo,fila.folio,fila.rutContraparte,fila.razonSocial||null,fila.fecha,fila.neto,fila.exento,fila.iva,fila.total]);
  return 'IMPORTADO';
}

async function importarRcv({empresaId,usuarioId,ip},archivo,bytes,libro,periodo) {
  const shaArchivo=createHash('sha256').update(bytes).digest('hex');
  const tipo=libro==='COMPRA'?'RCV_COMPRAS':'RCV_VENTAS';
  // Idempotencia por libro/período: un mes elegido por error no bloquea un reintento correcto.
  const hash=createHash('sha256').update(`SIGEM-RCV-v1\0${tipo}\0${periodo}\0${shaArchivo}`).digest('hex');
  return enTransaccion(async conn=>{
    const [[empresa]]=await conn.execute('SELECT rut FROM empresa WHERE id=? FOR UPDATE',[empresaId]);
    const [[previo]]=await conn.execute(`SELECT id,tipo,periodo,registros_total,registros_error FROM importacion_archivo
      WHERE empresa_id=? AND hash_sha256=?`,[empresaId,hash]);
    const resultado={archivo,periodo,libro,total:0,ok:0,repetidos:0,error:0,noComparables:0,estado:'RECHAZADO',errores:[]};
    let id=previo?.id;
    if (previo) {
      if (previo.tipo!==tipo || previo.periodo!==periodo) {
        resultado.total=1;
        resultado.errores=[observacion(null,'CONTEXTO_EN_CONFLICTO','El archivo ya fue registrado en otro libro o período.')];
      } else {
        const [errores]=await conn.execute(`SELECT linea,codigo_error codigo,mensaje FROM importacion_error
          WHERE importacion_id=? ORDER BY linea,id`,[id]);
        resultado.total=previo.registros_total;
        resultado.errores=errores;
        resultado.repetidos=resultado.total-previo.registros_error;
      }
    } else {
      let leido;
      try { leido=leerRcv(bytes,libro,periodo,rutCanonico(empresa.rut)); }
      catch(e) {
        if (!e.codigo) throw e;
        leido={total:1,filas:[],errores:[observacion(e.linea??null,e.codigo,e.message)]};
      }
      resultado.total=leido.total;
      const [imp]=await conn.execute(`INSERT INTO importacion_archivo
        (empresa_id,usuario_id,tipo,nombre_archivo,hash_sha256,periodo,registros_total,fecha) VALUES(?,?,?,?,?,?,?,?)`,
      [empresaId,usuarioId,tipo,archivo,hash,periodo,leido.total,ahoraChile()]);
      id=imp.insertId;
      resultado.errores=[...leido.errores];
      for (const fila of leido.filas) {
        const r=await insertarFila(conn,empresaId,libro,periodo,id,fila);
        if (r==='IMPORTADO') resultado.ok++;
        else if (r==='DUPLICADO') resultado.repetidos++;
        else resultado.errores.push(r);
      }
      resultado.errores.sort((a,b)=>(a.linea??0)-(b.linea??0));
      if (resultado.errores.length) {
        const errores=resultado.errores;
        await conn.execute(`INSERT INTO importacion_error(importacion_id,linea,codigo_error,mensaje) VALUES
          ${errores.map(()=>'(?,?,?,?)').join(',')}`,errores.flatMap(e=>[id,e.linea,e.codigo,e.mensaje]));
      }
      await conn.execute('UPDATE importacion_archivo SET registros_ok=?,registros_error=? WHERE id=?',
        [resultado.ok,resultado.errores.length,id]);
    }
    resultado.error=resultado.errores.length;
    resultado.noComparables=resultado.errores.filter(e=>e.codigo==='NO_COMPARABLE').length;
    if (resultado.ok) resultado.estado=resultado.error?'PARCIAL':'IMPORTADO';
    else if (resultado.repetidos) resultado.estado='DUPLICADO';
    const {errores,...resumen}=resultado;
    await registrar({empresaId,usuarioId,ip,accion:'IMPORTAR_RCV',entidad:'importacion_archivo',entidadId:id,detalle:{...resumen,shaArchivo}},conn);
    return {...resultado,importacionId:id};
  });
}
module.exports={importarRcv};
