const test=require('node:test');
const assert=require('node:assert/strict');
const {once}=require('node:events');
const {catalogFixture}=require('../test-support/disposable-mysql');
const {fila,csv,compra,venta,prepararDocumentos}=require('../test-support/rcv-sintetico');
const mysql={skip:process.env.T5_MYSQL!=='1'};
async function abrir(t){
  const f=await catalogFixture(t);
  await prepararDocumentos(f.query);
  const server=require('../src/app').listen(0,'127.0.0.1');await once(server,'listening');
  t.after(()=>new Promise(ok=>server.close(ok)));
  const base=`http://127.0.0.1:${server.address().port}/api`;
  const post=async(bytes,tipo='RCV_COMPRAS',token=f.adminA,periodo='2026-12')=>{
    const form=new FormData();form.append('file',new Blob([bytes]),'academico.csv');form.append('tipo',tipo);form.append('periodo',periodo);
    const res=await fetch(base+'/importaciones/rcv',{method:'POST',body:form,headers:token?{Authorization:'Bearer '+token}:{}});
    return {status:res.status,data:(await res.json()).data};
  };
  const comercial=()=>Promise.all(['orden_compra','recepcion_mercaderia','venta','cuenta_por_pagar','cuenta_por_cobrar',
    'stock_bodega','lote','movimiento_inventario','documento_tributario'].map(n=>f.query(`SELECT * FROM ${n} ORDER BY 1,2`)));
  return {...f,base,post,comercial};
}
test('RCV: carga parcial, concurrencia, agregados, ambos libros y auditoría sin efectos comerciales',mysql,async t=>{
  const f=await abrir(t),antes=await f.comercial();
  const dos=await Promise.all([f.post(compra()),f.post(compra())]);
  assert.deepEqual(dos.map(r=>r.status).sort(),[200,201]);
  const primero=dos.find(r=>r.status===201).data;
  assert.deepEqual([primero.estado,primero.total,primero.ok,primero.error,primero.noComparables],['PARCIAL',5,3,2,1]);
  assert.equal(dos.find(r=>r.status===200).data.repetidos,3);
  const ventas=await f.post(venta(),'RCV_VENTAS');assert.deepEqual([ventas.status,ventas.data.ok],[201,2]);
  const [[r]]=await f.db.query('SELECT razon_social,monto_total FROM rcv_registro WHERE libro="COMPRA" AND folio=8101');
  assert.deepEqual([r.razon_social,r.monto_total],['Café; "Sur"','125.50']);
  assert.equal((await f.query('SELECT id FROM rcv_registro')).length,5);
  assert.equal((await f.query('SELECT id FROM importacion_archivo')).length,2);
  assert.equal((await f.query('SELECT id FROM importacion_error')).length,2);
  const a=await f.query(`SELECT a.fecha,u.nombre,a.detalle FROM bitacora_auditoria a JOIN usuario u ON a.usuario_id=u.id
    WHERE a.accion='IMPORTAR_RCV' ORDER BY a.id`);
  assert.equal(a.length,3);assert.ok(a.every(e=>e.fecha && e.nombre==='adminA' && !JSON.stringify(e.detalle).includes('Café')));
  assert.deepEqual(await f.comercial(),antes);
});
test('RCV: el contenido repetido no oculta conflictos ni sobrescribe importes y respeta la empresa',mysql,async t=>{
  const f=await abrir(t);
  const original=csv('COMPRA',[fila()]);
  assert.equal((await f.post(original)).status,201);
  const mixto=await f.post(csv('COMPRA',[fila(),fila({total:'127.00'}),fila({rut:'4-3'}),fila({folio:'9007199254740993'})]));
  assert.deepEqual([mixto.data.ok,mixto.data.repetidos,mixto.data.error],[2,1,1]);
  assert.equal(mixto.data.errores[0].codigo,'IDENTIDAD_EN_CONFLICTO');
  const otro=await f.post(original,'RCV_COMPRAS',f.adminB);
  assert.equal(otro.data.estado,'RECHAZADO');
  assert.equal((await f.query('SELECT id FROM rcv_registro WHERE empresa_id=2')).length,0);
  const rs=await f.query('SELECT CAST(folio AS CHAR) folio, CAST(monto_total AS CHAR) monto FROM rcv_registro ORDER BY id');
  assert.deepEqual(rs.map(r=>[r.folio,r.monto]),[['8101','125.50'],['8101','125.50'],['9007199254740993','125.50']]);
  assert.equal((await f.post(original,'RCV_COMPRAS',f.adminA,'2026-11')).data.estado,'RECHAZADO');
});
test('RCV: permisos efectivos, plantillas, archivo inválido, período y fallo transaccional',mysql,async t=>{
  const f=await abrir(t),b=compra();
  assert.equal((await f.post(b,'RCV_COMPRAS',null)).status,401);
  assert.equal((await f.post(b,'RCV_COMPRAS',f.sales)).status,403);
  assert.equal((await f.post(b,'RCV_COMPRAS',f.adminA,'2026-99')).status,400);
  for(const libro of ['COMPRA','VENTA']){
    const r=await fetch(`${f.base}/rcv/plantillas/${libro}`,{headers:{Authorization:'Bearer '+f.adminA}});
    assert.equal(r.status,200);assert.match(r.headers.get('content-disposition'),/sigem-provisional/);
    assert.ok((await r.text()).includes(libro==='COMPRA'?'RUT Proveedor':'RUT Receptor'));
  }
  assert.equal((await f.post(Buffer.from('otra;cabecera\n1;2'))).data.estado,'RECHAZADO');
  const estado=()=>Promise.all(['importacion_archivo','importacion_error','rcv_registro','bitacora_auditoria'].map(n=>f.query(`SELECT * FROM ${n} ORDER BY id`)));
  const antes=await estado();
  await f.db.query("CREATE TRIGGER fallo_rcv BEFORE INSERT ON bitacora_auditoria FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='prueba local'");
  assert.equal((await f.post(b)).status,500);assert.deepEqual(await estado(),antes);
});

test('RCV: corrige el contexto de un archivo sin borrar el intento previo; no cuenta agregados de otra empresa',mysql,async t=>{
  const f=await abrir(t), bytes=csv('VENTA',[fila({folio:'100'})]);
  assert.equal((await f.post(bytes,'RCV_VENTAS',f.adminA,'2026-11')).data.estado,'RECHAZADO');
  assert.equal((await f.post(bytes,'RCV_VENTAS')).data.ok,1);
  const cambiado=await f.post(csv('VENTA',[fila({folio:'100',rut:'4-3'})]),'RCV_VENTAS');
  assert.equal(cambiado.data.errores[0].codigo,'IDENTIDAD_EN_CONFLICTO');
  const ajeno=await f.post(csv('COMPRA',[fila({clase:'AGREGADO',empresa:'2-7'})]));
  assert.equal(ajeno.data.noComparables,0);
  assert.equal(ajeno.data.errores[0].codigo,'EMPRESA_NO_CORRESPONDE');
  assert.equal((await f.query('SELECT id FROM rcv_registro')).length,1);
});
