const test = require('node:test');
const assert = require('node:assert/strict');
const { catalogFixture } = require('../test-support/disposable-mysql');
const { prepararDocumentos } = require('../test-support/factura-sintetica');
const { fechaChile } = require('../src/utils/fechas');

test('comparación tributaria de solo lectura', { skip: process.env.T5_MYSQL !== '1' }, async t => {
  const { query, request, adminA, adminB, sales } = await catalogFixture(t);
  await prepararDocumentos(query);
  await query("INSERT INTO tipo_documento(codigo,nombre,afecto_iva) VALUES (34,'Exenta',0)");
  const periodo = '2040-02', primero = '2040-02-01', ultimo = '2040-02-29';
  const folio = '9007199254740992', siguiente = '9007199254740993';
  const ruta = 'rcv/comparacion', get = (ruta, token) => request('GET', ruta, undefined, token);
  const consultar = (token = adminA) => get(`${ruta}?periodo=${periodo}`, token);
  let archivo = 0;
  async function fuente(empresa, tipo, mes = periodo) {
    const { insertId } = await query(`INSERT INTO importacion_archivo
      (empresa_id,usuario_id,tipo,nombre_archivo,hash_sha256,periodo)
      SELECT ?,id,?,'sintetico',?,? FROM usuario WHERE nombre=?`,
    [empresa, tipo, String(++archivo).padStart(64, '0'), mes, empresa === 1 ? 'adminA' : 'adminB']);
    return insertId;
  }
  const compras = await fuente(1, 'RCV_COMPRAS'), ventas = await fuente(1, 'RCV_VENTAS');
  const otra = await fuente(2, 'RCV_COMPRAS'), anterior = await fuente(1, 'RCV_COMPRAS', '2040-01');
  async function doc(libro, numero, emisor, receptor, fecha = primero, empresa = 1, tipo = 33) {
    await query(`INSERT INTO documento_tributario
      (empresa_id,origen,tipo_documento,folio,rut_emisor,rut_receptor,fecha_emision,monto_total)
      VALUES (?,?,?,?,?,?,?,125.50)`, [empresa, libro, tipo, numero, emisor, receptor, fecha]);
  }
  async function fila(libro, numero, rut, monto = '125.50', tipo = 33) {
    await query(`INSERT INTO rcv_registro (empresa_id,importacion_id,libro,periodo,tipo_documento,
      folio,rut_contraparte,razon_social,fecha_documento,monto_total)
      VALUES (1,?,?,?,?,?,?,'Sintética',?,?)`,
    [libro === 'COMPRA' ? compras : ventas, libro, periodo, tipo, numero, rut, ultimo, monto]);
  }
  await doc('COMPRA', folio, '03-5', '1-9');
  await doc('COMPRA', siguiente, '3-5', '1-9', ultimo);
  await doc('VENTA', folio, '1-9', '4-3', ultimo);
  await doc('COMPRA', '41', '4-3', '1-9', '2040-01-31');
  await doc('COMPRA', '42', '4-3', '1-9', '2040-03-01');
  await doc('COMPRA', '43', '4-3', '2-7', primero, 2);
  await doc('COMPRA', '44', '4-3', '1-9', primero, 1, 34);
  await fila('COMPRA', folio, '3-5');
  await fila('COMPRA', folio, '4-3');
  await fila('VENTA', folio, '4-3', '125.49');
  await fila('COMPRA', '44', '4-3', '125.50', 34);
  for (const id of [compras, ventas, otra, anterior, await fuente(1, 'XML_DTE')]) {
    await query(`INSERT INTO importacion_error(importacion_id,linea,codigo_error,mensaje)
      VALUES (?,1,'NO_COMPARABLE','Sin identidad individual')`, [id]);
  }

  await t.test('ambos libros, ambos faltantes y centavos; no persiste el resultado', async () => {
    const historico = () => get(`rcv/conciliacion?periodo=${periodo}`, adminA);
    const antes = await historico();
    assert.equal(antes.status, 200);
    const r = await consultar();
    assert.equal(r.status, 200);
    const registro = (libro, folio, rutContraparte, estado, montoRcv, montoXml) =>
      ({ libro, tipo: 33, folio, rutContraparte, estado, montoRcv, montoXml });
    const esperados = [
      registro('COMPRA', folio, '3-5', 'COINCIDE', '125.50', '125.50'),
      registro('COMPRA', folio, '4-3', 'SIN_XML', '125.50', null),
      registro('COMPRA', siguiente, '3-5', 'SIN_RCV', null, '125.50'),
      registro('VENTA', folio, '4-3', 'DIFERENCIA_MONTO', '125.49', '125.50')
    ];
    assert.equal(r.body.data.periodo, periodo);
    assert.deepEqual(r.body.data.resumen,
      { coincidentes: 1, diferencias: 1, sinXml: 1, sinRcv: 1, noComparables: 2 });
    assert.deepEqual(new Set(r.body.data.registros), new Set(esperados));
    assert.deepEqual(await historico(), antes);
    const b = await consultar(adminB);
    assert.equal(b.status, 200);
    assert.deepEqual(b.body.data.registros, [registro('COMPRA', '43', '4-3', 'SIN_RCV', null, '125.50')]);
    assert.equal(b.body.data.resumen.noComparables, 1);
  });
  await t.test('valida el período y exige permiso efectivo', async () => {
    assert.equal((await get(ruta)).status, 401);
    assert.equal((await consultar(sales)).status, 403);
    for (const mes of ['', '0999-01', '2040-00', '2040-13', '2040-2', '2040-02-01']) {
      assert.equal((await get(`${ruta}?periodo=${mes}`, adminA)).status, 400, mes);
    }
    for (const mes of ['1000-01', '9999-12']) {
      assert.equal((await get(`${ruta}?periodo=${mes}`, adminA)).body.data.periodo, mes);
    }
    assert.equal((await get(ruta, adminA)).body.data.periodo, fechaChile(0).slice(0, 7));
  });
  await t.test('las identidades ambiguas o fiscalmente ajenas no concilian', async () => {
    await doc('COMPRA', folio, '3-5', '1-9');
    await doc('COMPRA', '50', '4-3', '2-7');
    await fila('COMPRA', '50', '4-3');
    const r = await consultar();
    assert.equal(r.status, 200);
    assert.equal(r.body.data.resumen.coincidentes, 0);
    assert.ok(r.body.data.registros.some(x => x.folio === folio && x.estado === 'NO_COMPARABLE'));
    assert.ok(r.body.data.registros.some(x => x.folio === '50' && x.estado === 'SIN_XML'));
  });
});
