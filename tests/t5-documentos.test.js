const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { catalogFixture } = require('../test-support/disposable-mysql');

test('repositorio tributario: lecturas por empresa', { skip: process.env.T5_MYSQL !== '1' }, async t => {
  const { request, query, adminA, adminB, sales } = await catalogFixture(t);
  const get = (ruta, token) => request('GET', ruta, undefined, token);
  const folio = '9007199254740993';
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\r\n<DTE>Artículo sintético</DTE>\r\n';
  await query("INSERT INTO tipo_documento(codigo,nombre,afecto_iva) VALUES (33,'Factura electrónica',1)");
  const proveedores = [];
  const clientes = [];
  for (const empresa of [1, 2]) {
    proveedores.push((await query('INSERT INTO proveedor(empresa_id,rut,razon_social) VALUES (?, ?, ?)',
      [empresa, '6-K', `Proveedor ${empresa}`])).insertId);
    clientes.push((await query('INSERT INTO cliente(empresa_id,rut,razon_social) VALUES (?, ?, ?)',
      [empresa, '7-8', `Cliente ${empresa}`])).insertId);
  }
  const insertar = async (empresa, origen, numero, proveedor, cliente, contenido) => (await query(
    `INSERT INTO documento_tributario
       (empresa_id, origen, tipo_documento, folio, rut_emisor, rut_receptor, proveedor_id, cliente_id,
        fecha_emision, monto_neto, monto_exento, monto_iva, monto_total, xml_contenido)
     VALUES (?, ?, 33, ?, ?, ?, ?, ?, '2026-11-19', 10.25, 1.20, 1.95, 13.40, ?)`,
    [empresa, origen, numero, origen === 'COMPRA' ? '6-K' : '1-1', origen === 'COMPRA' ? '1-1' : '7-8',
      proveedor, cliente, contenido])).insertId;
  const compra = await insertar(1, 'COMPRA', folio, proveedores[0], null, xml);
  const venta = await insertar(1, 'VENTA', 42, null, clientes[0], null);
  const compraAjena = await insertar(1, 'COMPRA', 43, proveedores[1], null, null);
  const ventaAjena = await insertar(1, 'VENTA', 44, null, clientes[1], null);
  const otro = await insertar(2, 'VENTA', 45, null, null, null);
  await query(`INSERT INTO documento_tributario_detalle(documento_id,linea,descripcion,cantidad,precio_unitario,monto_linea)
    VALUES (?,2,'Papel',1,2.25,2.25),(?,1,'Tela',0.125,64,8),(?,1,'Otra empresa',1,1,1)`, [compra, compra, otro]);

  await t.test('detalle ordenado con folio y decimales exactos', async () => {
    const r = await get(`documentos/${compra}`, adminA);
    assert.equal(r.status, 200);
    assert.deepEqual(r.body, { success: true, data: { id: compra, tipo: 33, folio, origen: 'COMPRA',
      rutEmisor: '6-K', rutReceptor: '1-1', fecha: '2026-11-19', neto: '10.25', exento: '1.20',
      iva: '1.95', total: '13.40', detalles: [
        { linea: 1, descripcion: 'Tela', cantidad: '0.125', precio: '64.00', monto: '8.00' },
        { linea: 2, descripcion: 'Papel', cantidad: '1.000', precio: '2.25', monto: '2.25' }
      ] } });
  });

  await t.test('listado conserva contrapartes locales y no expone nombres ajenos', async () => {
    const r = await get('documentos', adminA);
    assert.equal(r.status, 200);
    const fila = (id, numero, contraparte) => ({ id, folio: numero, contraparte,
      tipo: '33 Factura electrónica', fecha: '2026-11-19', total: 13.4, estado: 'IMPORTADO' });
    assert.deepEqual(r.body.data, [fila(ventaAjena, 44, 'Consumidor final'), fila(compraAjena, 43, '6-K'),
      fila(venta, 42, 'Cliente 1'), fila(compra, folio, 'Proveedor 1')]);
  });

  await t.test('XML original: bytes y nombre de descarga', async t => {
    const server = require('../src/app').listen(0, '127.0.0.1');
    await once(server, 'listening');
    t.after(() => new Promise(resolve => server.close(resolve)));
    const r = await fetch(`http://127.0.0.1:${server.address().port}/api/documentos/${compra}/xml`,
      { headers: { Authorization: `Bearer ${adminA}` } });
    assert.equal(r.status, 200);
    assert.match(r.headers.get('content-type'), /^application\/xml\b/);
    assert.deepEqual(Buffer.from(await r.arrayBuffer()), Buffer.from(xml));
    assert.equal(r.headers.get('content-disposition'), `attachment; filename="DTE_33_${folio}.xml"`);
    const sinXml = await get(`documentos/${venta}/xml`, adminA);
    assert.equal(sinXml.status, 404);
    assert.equal(sinXml.body.error.message, 'El documento no tiene XML guardado');
  });

  await t.test('acceso efectivo y documentos de otra empresa', async () => {
    for (const ruta of ['documentos', `documentos/${compra}`, `documentos/${compra}/xml`, 'rcv/conciliacion']) {
      assert.equal((await get(ruta)).status, 401, ruta);
      assert.equal((await get(ruta, sales)).status, 403, ruta);
    }
    for (const ruta of [`documentos/${compra}`, `documentos/${compra}/xml`]) {
      const r = await get(ruta, adminB);
      assert.equal(r.status, 404);
      assert.equal(r.body.error.message, 'Documento no encontrado');
    }
  });

  await t.test('conciliación conserva registros y compara solo documentos de su empresa', async () => {
    const { insertId } = await query(`INSERT INTO importacion_archivo(empresa_id,usuario_id,tipo,nombre_archivo,hash_sha256)
      SELECT 1,id,'RCV_COMPRAS','prueba.csv',REPEAT('a',64) FROM usuario WHERE nombre='adminA'`);
    const filas = [];
    for (const [numero, doc] of [[46, compra], [47, otro]]) {
      const { insertId: id } = await query(`INSERT INTO rcv_registro
        (empresa_id,importacion_id,libro,periodo,tipo_documento,folio,rut_contraparte,razon_social,
         fecha_documento,monto_total,documento_id,estado_conciliacion)
        VALUES (1,?,'COMPRA','2026-11',33,?,'6-K','Proveedor','2026-11-19',15,?,'DIFERENCIA_MONTO')`,
      [insertId, numero, doc]);
      filas.push({ id, libro: 'COMPRA', tipo: 33, folio: numero, contraparte: 'Proveedor', monto: 15,
        estado: 'DIFERENCIA_MONTO', ...(doc === compra && { detalle: 'Sistema $13 vs RCV $15 (diferencia $2)' }) });
    }
    const r = await get('rcv/conciliacion?periodo=2026-11', adminA);
    assert.equal(r.status, 200);
    assert.deepEqual(r.body.data, { periodo: '2026-11',
      resumen: { conciliados: 0, diferencia: 2, sinDocumento: 0, pendientes: 0 }, registros: filas });
  });
});
