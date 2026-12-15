const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { catalogFixture } = require('../test-support/disposable-mysql');
const { factura, prepararDocumentos } = require('../test-support/factura-sintetica');
const mysql = { skip: process.env.T5_MYSQL !== '1' };

async function preparar(t) {
  const f = await catalogFixture(t);
  await prepararDocumentos(f.query);
  const server = require('../src/app').listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const upload = async (bytes, token = f.adminA, tipo = 'XML_DTE') => {
    const form = new FormData();
    form.append('file', new Blob([bytes], {type:'application/xml'}), 'factura-sintetica.xml');
    form.append('tipo', tipo);
    const res = await fetch(base + '/importaciones', {
      method: 'POST', body: form, headers: token ? {Authorization: `Bearer ${token}`} : {}
    });
    return {status:res.status, body:await res.json()};
  };
  const comercial = () => Promise.all(['orden_compra','recepcion_mercaderia','venta','cuenta_por_pagar',
    'cuenta_por_cobrar','lote','stock_bodega','movimiento_inventario'].map(n=>f.query(`SELECT * FROM ${n} ORDER BY 1,2`)));
  return {...f,base,upload,comercial};
}

test('XML: carga concurrente única, conservación de bytes y montos, emisores y direcciones independientes',mysql,async t=>{
  const f=await preparar(t), antes=await f.comercial(), bytes=factura();
  const dos=await Promise.all([f.upload(bytes),f.upload(bytes)]);
  assert.deepEqual(dos.map(x=>x.status).sort(),[200,201]);
  assert.deepEqual(dos.map(x=>x.body.data.estado).sort(),['DUPLICADO','IMPORTADO']);
  const [{id,folio,neto,exento,iva,total,origen}]=await f.query(
    'SELECT id,folio,monto_neto neto,monto_exento exento,monto_iva iva,monto_total total,origen FROM documento_tributario');
  assert.deepEqual([Number(folio),Number(neto),Number(exento),Number(iva),Number(total),origen],[8101,100,6.5,19,125.5,'COMPRA']);
  const r=await fetch(`${f.base}/documentos/${id}/xml`,{headers:{Authorization:`Bearer ${f.adminA}`}});
  assert.equal(r.status,200);assert.deepEqual(Buffer.from(await r.arrayBuffer()),bytes);
  assert.deepEqual((await f.query('SELECT descripcion,cantidad,monto_linea FROM documento_tributario_detalle ORDER BY linea')).map(x=>
    [x.descripcion,Number(x.cantidad),Number(x.monto_linea)]),[['Té & café',1.25,100],['Exento',1,6.5]]);
  const conflict=await f.upload(factura({total:'126.50'}));
  assert.equal(conflict.body.data.errores[0].codigo,'IDENTIDAD_EN_CONFLICTO');
  assert.equal((await f.upload(factura({emisor:'4-3'}))).status,201);
  assert.equal((await f.upload(factura({emisor:'1-9',receptor:'3-5'}))).status,201);
  assert.deepEqual((await f.query('SELECT origen,xml_contenido FROM documento_tributario ORDER BY id')).map(x=>x.origen),['COMPRA','COMPRA','VENTA']);
  assert.equal((await f.query('SELECT xml_contenido FROM documento_tributario WHERE id=?',[id]))[0].xml_contenido,bytes.toString());
  const audit=await f.query(`SELECT a.detalle,u.nombre FROM bitacora_auditoria a JOIN usuario u ON u.id=a.usuario_id
    WHERE a.empresa_id=1 AND accion='IMPORTAR_XML' ORDER BY a.id`);
  assert.equal(audit.length,5);assert.ok(audit.every(x=>x.nombre==='adminA'&&!JSON.stringify(x.detalle).includes('<DTE')));
  assert.equal((await f.query('SELECT * FROM importacion_archivo')).length,4);
  assert.equal((await f.query('SELECT * FROM importacion_error')).length,1);
  assert.deepEqual(await f.comercial(),antes);
});

test('XML: permisos, pertenencia, errores persistentes y límites antes de aceptar archivos',mysql,async t=>{
  const f=await preparar(t), bytes=factura(), antes=await f.comercial();
  assert.equal((await f.upload(bytes,null)).status,401);assert.equal((await f.upload(bytes,f.sales)).status,403);
  assert.equal((await f.upload(bytes,f.adminA,'RCV_COMPRAS')).status,415);
  assert.equal((await f.upload(Buffer.alloc(1048577,32))).status,413);
  assert.equal((await f.query('SELECT * FROM importacion_archivo')).length,0);
  for(const [b,token] of [[bytes,f.adminB],[factura({emisor:'3-1'}),f.adminA],[Buffer.from('<DTE>'),f.adminA],
      [Buffer.from('<!DOCTYPE DTE><DTE/>'),f.adminA]]){
    const r=await f.upload(b,token);
    assert.equal(r.status,200);assert.equal(r.body.data.estado,'RECHAZADO');
    assert.equal(r.body.data.error,1);assert.ok(r.body.data.errores[0].mensaje);
  }
  const rep=await f.upload(bytes,f.adminB);assert.equal(rep.body.data.estado,'RECHAZADO');
  assert.equal((await f.query('SELECT * FROM documento_tributario')).length,0);
  assert.equal((await f.query('SELECT * FROM importacion_error')).length,4);
  assert.equal((await f.upload(bytes)).status,201);
  const [doc]=await f.query('SELECT id FROM documento_tributario');
  assert.equal((await f.request('GET',`documentos/${doc.id}/xml`,undefined,f.adminB)).status,404);
  assert.deepEqual(await f.comercial(),antes);
});

test('XML: un fallo de auditoría revierte archivo, errores, documento y detalles',mysql,async t=>{
  const f=await preparar(t);
  const tablas=['importacion_archivo','importacion_error','documento_tributario','documento_tributario_detalle','bitacora_auditoria'];
  const snapshot=()=>Promise.all(tablas.map(n=>f.query(`SELECT * FROM ${n} ORDER BY id`)));
  const antes=await snapshot();
  await f.db.query("CREATE TRIGGER fallo_t5 BEFORE INSERT ON bitacora_auditoria FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='fallo sintético'");
  for(const b of [factura(), Buffer.from('<DTE>')]){
    assert.equal((await f.upload(b)).status,500);
    assert.deepEqual(await snapshot(),antes);
  }
});

test('XML: dos folios grandes consecutivos del mismo emisor son identidades distintas',mysql,async t=>{
  const f=await preparar(t);
  for (const folio of ['9007199254740992','9007199254740993'])
    assert.equal((await f.upload(factura({folio}))).status,201);
  assert.deepEqual((await f.query('SELECT CAST(folio AS CHAR) AS folio FROM documento_tributario ORDER BY id')).map(r=>r.folio),
    ['9007199254740992','9007199254740993']);
});

test('XML: el servidor exige un solo archivo y rechaza otros tipos de cuerpo antes de procesarlos',mysql,async t=>{
  const f=await preparar(t), headers={Authorization:`Bearer ${f.adminA}`};
  const form=new FormData();
  form.append('tipo','XML_DTE');
  for(const campo of ['file','periodo']) form.append(campo,new Blob([factura()]),'adjunto.xml');
  const dos=await fetch(f.base+'/importaciones',{method:'POST',headers,body:form});
  assert.equal(dos.status,400);
  const otro=await fetch(f.base+'/importaciones',{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:'{'});
  assert.equal(otro.status,415);
  assert.deepEqual(await f.query('SELECT id FROM importacion_archivo'),[]);
});

test('XML: un período explícito contradictorio no incorpora ni bloquea la factura', mysql, async t => {
  const f=await preparar(t), form=new FormData();
  form.append('tipo','XML_DTE');
  form.append('periodo','2026-11');
  form.append('file',new Blob([factura()],{type:'application/xml'}),'diciembre.xml');
  const res=await fetch(`${f.base}/importaciones`,{method:'POST',headers:{Authorization:`Bearer ${f.adminA}`},body:form});
  assert.equal(res.status,400);assert.match((await res.json()).error.message,/período/);
  assert.deepEqual(await f.query('SELECT id FROM documento_tributario'),[]);
  assert.deepEqual(await f.query('SELECT id FROM importacion_archivo'),[]);
  assert.equal((await f.upload(factura())).status,201);
});
