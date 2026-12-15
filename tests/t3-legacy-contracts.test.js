const test = require('node:test');
const assert = require('node:assert/strict');
const { catalogFixture } = require('../test-support/disposable-mysql');
const options = { skip: process.env.T3_MYSQL !== '1' };

test('RF12: stock distribuido no bloquea otros productos ni reemplaza el conteo histórico', options, async t => {
  const { query, request, adminA } = await catalogFixture(t);
  await query("INSERT INTO bodega(id,empresa_id,nombre) VALUES(8,1,'A'),(9,1,'B')");
  await query("INSERT INTO parametro_empresa(empresa_id,clave,valor) VALUES(1,'bodega_venta_id','8')");
  await query(`INSERT INTO producto(id,empresa_id,codigo,nombre)
    VALUES(1,1,'A','Local'),(2,1,'B','Distribuido')`);
  await query('INSERT INTO stock_bodega(producto_id,bodega_id,cantidad) VALUES(1,8,97),(2,8,40),(2,9,24)');
  const read = async ruta => {
    const res = await request('GET', ruta, undefined, adminA);
    assert.equal(res.status, 200);
    return res.body.data;
  };
  const list = await read('conteos/disponibles');
  const [local, distribuido] = [1, 2].map(id => list.find(p => p.productoId === id));
  const ajuste = (p, cantidadContada) => request('POST', 'conteos/ajustar', {
    productoId: p.productoId, cantidadSistema: p.cantidadSistema, version: p.version, cantidadContada, motivo:'Merma'
  }, adminA);
  assert.equal(distribuido.ajustable, false);
  assert.equal((await ajuste(distribuido, 39)).status, 409);
  assert.equal(local.cantidadSistema, 97);
  const r = await ajuste(local, 96);
  assert.equal(r.status, 201);
  assert.equal(r.body.data.saldo, 96);
  assert.deepEqual((await query('SELECT cantidad FROM stock_bodega WHERE producto_id=2 ORDER BY bodega_id')).map(s => Number(s.cantidad)), [40,24]);
  assert.equal((await read('conteos/actual')).find(p=>p.productoId===2).cantidadSistema, 64);
  const { insertId } = await query(`INSERT INTO conteo_fisico(empresa_id,bodega_id,usuario_id,fecha,estado)
    SELECT 1,8,id,NOW(),'CERRADO' FROM usuario WHERE nombre='adminA'`);
  await query('INSERT INTO conteo_fisico_detalle(conteo_id,producto_id,cantidad_sistema,cantidad_contada) VALUES(?,1,95,94)',[insertId]);
  assert.deepEqual(await read('conteos/actual'),[{productoId:1,producto:'Local',cantidadSistema:95,cantidadContada:94}]);
  assert.equal((await read('conteos/disponibles')).find(p=>p.productoId===1).cantidadSistema, 96);
});

test('POS conserva sus mensajes; el DDL real no permite lotes sin fecha', options, async t => {
  const { query, request, adminA } = await catalogFixture(t);
  await query("INSERT INTO bodega(id,empresa_id,nombre) VALUES(1,1,'Principal')");
  const sale = () => request('POST', 'ventas', {formaPago:'CONTADO',medioPago:'EFECTIVO',recibido:100000,lineas:[{productoId:7,cantidad:1}]}, adminA);
  const missing = await sale();
  assert.deepEqual([missing.status, missing.body.error.message], [404,'El producto 7 no existe o está inactivo']);
  await query(`INSERT INTO producto(id,empresa_id,codigo,nombre,controla_vencimiento,precio_venta) VALUES(7,1,'L','Leche',1,100)`);
  await assert.rejects(query(`INSERT INTO lote(producto_id,bodega_id,codigo_lote,fecha_vencimiento,cantidad_actual)
    VALUES(7,1,'SIN-FECHA',NULL,1)`), { code:'ER_BAD_NULL_ERROR' });
  await query('INSERT INTO stock_bodega(producto_id,bodega_id,cantidad) VALUES(7,1,2)');
  await query(`INSERT INTO lote(producto_id,bodega_id,codigo_lote,fecha_vencimiento,cantidad_actual)
    VALUES(7,1,'EXP','2001-01-01',2)`);
  const expired = await sale();
  assert.deepEqual([expired.status, expired.body.error.message], [409,'No hay lotes vigentes suficientes de Leche (faltan 1; puede haber lotes vencidos)']);
  assert.equal(Number((await query('SELECT COUNT(*) n FROM venta'))[0].n),0);
});
