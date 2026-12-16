const test = require('node:test');
const assert = require('node:assert/strict');
const { parse } = require('csv-parse/sync');
const { catalogFixture } = require('../test-support/disposable-mysql');
const { prepararDocumentos } = require('../test-support/factura-sintetica');

test('una venta con receptores discrepantes conserva una sola identidad fiscal; las compras conservan su emisor',
  { skip: process.env.T7_MYSQL !== '1' }, async t => {
    const f = await catalogFixture(t);
    await prepararDocumentos(f.query);
    const [{ id }] = await f.query("SELECT id FROM usuario WHERE nombre='adminA'");
    const actor = { empresaId:1, usuarioId:id, ip:'127.0.0.1' };
    const { factura } = require('../test-support/factura-sintetica');
    const { csv, fila } = require('../test-support/rcv-sintetico');
    const { importarXml } = require('../src/modules/documentos/importacion-xml.service');
    const { importarRcv } = require('../src/modules/documentos/importacion-rcv.service');
    for (const [emisor,receptor] of [['1-9','3-5'],['3-5','1-9'],['4-3','1-9']]) {
      const xml=factura({emisor,receptor,folio:'507'});
      assert.equal((await importarXml(actor,'f.xml',xml)).ok,1);
    }
    const rcv=csv('VENTA',[fila({rut:'4-3',folio:'507'})]);
    assert.equal((await importarRcv(actor,'venta.csv',rcv,'VENTA','2026-12')).ok,1);
    const legado=()=>f.request('GET','rcv/comparacion?periodo=2026-12',undefined,f.adminA);
    const anterior=await legado();
    assert.deepEqual(anterior.body.data.registros.filter(r=>r.libro==='VENTA').map(r=>r.estado).sort(),['SIN_RCV','SIN_XML']);
    const res=await f.requestRaw('GET','exportacion-contable?periodo=2026-12&formato=csv',undefined,f.adminA);
    assert.equal(res.status,200);
    const filas=parse(Buffer.from(await res.arrayBuffer()),{bom:true,delimiter:';',columns:true});
    const ventas=filas.filter(r=>r.Libro==='VENTA' && r.Folio==='507');
    assert.equal(ventas.length,1);
    const [v]=ventas;
    assert.deepEqual([v.Estado,v.Total,v['Total XML'],v['Total RCV']],['CONFLICTO_RECEPTOR','','125.50','125.50']);
    assert.ok(v['ID XML'] && v['ID RCV']);assert.match(v.Observación,/XML: 3-5/);assert.match(v.Observación,/RCV: 4-3/);
    assert.deepEqual(filas.filter(r=>r.Libro==='COMPRA').map(r=>[r['RUT contraparte'],r.Total]).sort(),
      [['3-5','125.50'],['4-3','125.50']]);
    assert.deepEqual(await legado(),anterior);
  });

test('exportación contable provisional', { skip: process.env.T7_MYSQL !== '1' }, async t => {
  const { request, requestRaw, query, adminA, adminB, sales } = await catalogFixture(t);
  await prepararDocumentos(query);
  const base = 'exportacion-contable', mes = '2040-02', ruta = `${base}?periodo=${mes}`;
  const get = (path, token) => request('GET', path, undefined, token);
  const folio = '9007199254740993';
  const { insertId: archivo } = await query(`INSERT INTO importacion_archivo
    (empresa_id,usuario_id,tipo,nombre_archivo,hash_sha256,periodo)
    SELECT 1,id,'RCV_COMPRAS','prueba.csv',REPEAT('a',64),? FROM usuario WHERE nombre='adminA'`, [mes]);
  async function xml(numero, emisor, receptor, fecha = '2040-02-01', empresa = 1, libro = 'COMPRA') {
    return (await query(`INSERT INTO documento_tributario (empresa_id,origen,tipo_documento,folio,
      rut_emisor,rut_receptor,fecha_emision,monto_neto,monto_exento,monto_iva,monto_total)
      VALUES (?,?,33,?,?,?,?,100.00,6.50,19.00,125.50)`, [empresa, libro, numero, emisor, receptor, fecha])).insertId;
  }
  async function rcv(numero, neto = '100.00', exento = '6.50') {
    return (await query(`INSERT INTO rcv_registro (empresa_id,importacion_id,libro,periodo,tipo_documento,folio,
      rut_contraparte,razon_social,fecha_documento,monto_neto,monto_exento,monto_iva,monto_total)
      VALUES (1,?,'COMPRA',?,33,?,'3-5','Proveedor','2040-02-29',?,?,19.00,125.50)`,
    [archivo, mes, numero, neto, exento])).insertId;
  }
  const idXml = await xml(folio, '03-5', '01-9'), idRcv = await rcv(folio);
  await xml('11', '3-5', '1-9');
  await rcv('11', '99.99', '6.51'); // mismo total, distinto desglose
  await xml(folio, '1-9', '3-5', '2040-02-29', 1, 'VENTA');
  await rcv('12');
  await xml('13', '3-5', '1-9');
  await xml('13', '03-5', '1-9');
  await xml('14', '3-5', '2-7'); // lado propio inválido
  await xml('15', '3-5', '1-9', '2040-03-01');
  await xml('16', '3-5', '2-7', '2040-02-29', 2);
  await query(`INSERT INTO importacion_error(importacion_id,linea,codigo_error,mensaje)
    VALUES (?,1,'NO_COMPARABLE','Agregado sintético')`, [archivo]);

  await t.test('una fila por identidad, sin inventar precedencia, y CSV equivalente', async () => {
    const doc = () => get(`documentos/${idXml}`, adminA);
    const comparacion = () => get(`rcv/comparacion?periodo=${mes}`, adminA);
    const anterior = await doc(), legado = await comparacion();
    assert.equal(anterior.status, 200);
    assert.equal(legado.body.data.resumen.diferencias, 0); // T5 compara solo el total
    const r = await get(ruta, adminA);
    assert.equal(r.status, 200);
    const { columnas, filas } = r.body.data;
    const rows = filas.map(row => Object.fromEntries(columnas.map((key, i) => [key, row[i]])));
    const identidades = rows.filter(row => row.Folio != null);
    assert.deepEqual(identidades.map(x => `${x.Libro}:${x.Folio}`).sort(),
      [`COMPRA:${folio}`, `VENTA:${folio}`, 'COMPRA:11', 'COMPRA:12', 'COMPRA:13'].sort());
    const compra = identidades.find(x => x.Libro === 'COMPRA' && x.Folio === folio);
    const campos = (row, ...keys) => keys.map(k => row[k]);
    assert.deepEqual(campos(compra, 'Tipo', 'RUT empresa', 'RUT contraparte', 'Fecha XML', 'Fecha RCV',
      'ID XML', 'ID RCV', 'Estado'), ['33', '1-9', '3-5', '2040-02-01', '2040-02-29',
      String(idXml), String(idRcv), 'COINCIDE']);
    const importes = ['Neto', 'Exento', 'IVA', 'Total'];
    const originales = ['100.00', '6.50', '19.00', '125.50'];
    assert.deepEqual(campos(compra, ...importes), originales);
    const diferencia = rows.find(x => x.Folio === '11');
    assert.equal(diferencia.Estado, 'DIFERENCIA_MONTO');
    assert.deepEqual(campos(diferencia, ...importes), [null,null,null,null]);
    for (const fuente of ['XML', 'RCV']) {
      const keys = importes.map(k => `${k} ${fuente}`);
      assert.deepEqual(campos(compra, ...keys), [null,null,null,null]);
      assert.deepEqual(campos(diferencia, ...keys), fuente === 'XML' ? originales : ['99.99','6.51','19.00','125.50']);
    }
    for (const estado of ['SIN_XML','SIN_RCV']) {
      assert.deepEqual(campos(rows.find(x => x.Estado === estado), ...importes), originales);
    }
    const ambigua = rows.find(x => x.Folio === '13');
    assert.equal(ambigua.Estado, 'NO_COMPARABLE');
    assert.deepEqual(campos(ambigua, ...importes), [null,null,null,null]);
    assert.match(ambigua.Observación, /duplicad|ambigu/i);
    assert.ok(rows.some(x => x.Folio == null && /agregad/i.test(x.Observación)));
    const csv = await requestRaw('GET', `${ruta}&formato=csv`, undefined, adminA);
    assert.equal(csv.status, 200);
    assert.match(csv.headers.get('content-type'), /^text\/csv\b/);
    assert.match(csv.headers.get('content-disposition'), /attachment;.*tributario-2040-02\.csv/);
    const bytes = Buffer.from(await csv.arrayBuffer());
    assert.deepEqual([...bytes.subarray(0, 3)], [239,187,191]);
    assert.deepEqual(parse(bytes, { bom: true, delimiter: ';' }), [columnas, ...filas.map(f => f.map(v => v ?? ''))]);
    assert.deepEqual(await doc(), anterior);
    assert.deepEqual(await comparacion(), legado);
  });

  await t.test('mes obligatorio, períodos vacíos y aislamiento por empresa', async () => {
    for (const path of [base, ...['', '0999-01', '2040-2', '2040-00', '2040-13', '2040-02-01'].map(m => `${base}?periodo=${m}`)]) {
      const r = await get(path, adminA);
      assert.equal(r.status, 400);
      assert.equal(r.body.error.message, 'El período debe ser un mes válido con formato AAAA-MM.');
    }
    for (const mesVacio of ['1000-01','2040-01','9999-12']) {
      const r = await get(`${base}?periodo=${mesVacio}`, adminA);
      assert.equal(r.status, 200);
      assert.deepEqual(r.body.data.filas, []);
    }
    const b = await get(ruta, adminB);
    assert.equal(b.status, 200);
    assert.deepEqual(b.body.data.filas.map(row => row[b.body.data.columnas.indexOf('Folio')]), ['16']);
  });

  await t.test('ambos permisos y cuenta activa en cada petición con el mismo token', async () => {
    assert.equal((await get(ruta)).status, 401);
    assert.equal((await get(ruta, sales)).status, 403);
    for (const [modulo, accion] of [['reportes','crear'], ['documentos','ver']]) {
      assert.equal((await get(ruta, adminA)).status, 200);
      const [grant] = await query(`SELECT rp.* FROM rol_permiso rp JOIN rol r ON r.id=rp.rol_id
        JOIN permiso p ON p.id=rp.permiso_id WHERE r.codigo='CONTADOR' AND p.modulo=? AND p.accion=?`, [modulo, accion]);
      await query('DELETE FROM rol_permiso WHERE rol_id=? AND permiso_id=?', [grant.rol_id, grant.permiso_id]);
      for (const sufijo of ['', '&formato=csv']) assert.equal((await get(ruta+sufijo, adminA)).status, 403);
      await query('INSERT INTO rol_permiso(rol_id,permiso_id) VALUES (?,?)', [grant.rol_id, grant.permiso_id]);
    }
    await query("UPDATE usuario SET activo=0 WHERE nombre='adminA'");
    assert.equal((await get(ruta, adminA)).status, 401);
  });
});
