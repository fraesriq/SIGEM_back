const test = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { catalogFixture } = require('../test-support/disposable-mysql');

test('POS uses the tenant warehouse and consumes valid fractional lots in FEFO order', {
  skip: process.env.T3_MYSQL !== '1'
}, async t => {
  const { query, request, adminA } = await catalogFixture(t);
  await query("INSERT INTO bodega(id,empresa_id,nombre) VALUES(1,2,'Beta'),(8,1,'Alpha')");
  await query(`INSERT INTO producto(id,empresa_id,codigo,nombre,controla_vencimiento,precio_venta)
    VALUES(1,1,'V','Vigente',1,100)`);
  await query('INSERT INTO stock_bodega(producto_id,bodega_id,cantidad) VALUES(1,8,1.3)');
  await query(`INSERT INTO lote(id,producto_id,bodega_id,codigo_lote,fecha_vencimiento,cantidad_actual)
    VALUES(1,1,8,'EXP','2000-01-01',1),(2,1,8,'NEW','2040-01-01',0.1),(3,1,8,'OLD','2039-01-01',0.2)`);
  const sale = cantidad => request('POST','ventas',{formaPago:'CONTADO',medioPago:'EFECTIVO',recibido:100000,lineas:[{productoId:1,cantidad}]},adminA);
  const result = await sale(0.3);
  assert.equal(result.status,201);
  assert.equal(result.body.data.total,30);
  assert.deepEqual((await query('SELECT lote_id, cantidad, saldo_posterior FROM movimiento_inventario ORDER BY id'))
    .map(r => [r.lote_id,Number(r.cantidad),Number(r.saldo_posterior)]),[[3,0.2,1.1],[2,0.1,1]]);
  assert.equal((await sale(0.1)).status,409);
  await query("INSERT INTO parametro_empresa(empresa_id,clave,valor) VALUES(1,'bodega_venta_id','1')");
  assert.equal((await sale(0.1)).status,409);
  assert.equal(Number((await query('SELECT COUNT(*) n FROM venta'))[0].n),1);
});

test('purchase and POS serialize opposite product orders; failed audits leave every business table unchanged', {
  skip: process.env.T3_MYSQL !== '1'
}, async t => {
  const { db, query, request, adminA } = await catalogFixture(t);
  await query("INSERT INTO bodega(id,empresa_id,nombre) VALUES(8,1,'Interna')");
  await query("INSERT INTO proveedor(id,empresa_id,rut,razon_social) VALUES(1,1,'6-K','Proveedor')");
  await query(`INSERT INTO producto(id,empresa_id,codigo,nombre,precio_venta,controla_vencimiento)
    VALUES(1,1,'S','Seco',100,0),(2,1,'L','Leche',200,1)`);
  const lineas = [
    { productoId:1, cantidad:2, costoUnitario:50 },
    { productoId:2, cantidad:2, costoUnitario:80, lote:{ codigo:'M', vencimiento:'2099-09-30' } }
  ];
  const comprar = () => request('POST','compras',{confirmacionId:randomUUID(), proveedorId:1, condicionPago:'PAGADA',lineas},adminA);
  const vender = () => request('POST','ventas',{formaPago:'CONTADO',medioPago:'EFECTIVO',recibido:100000,
    lineas:[{productoId:2,cantidad:1},{productoId:1,cantidad:1}]},adminA);
  assert.equal((await comprar()).status,201);
  assert.deepEqual((await Promise.all([comprar(), vender()])).map(r=>r.status),[201,201]);
  assert.deepEqual((await query('SELECT cantidad FROM stock_bodega ORDER BY producto_id')).map(r=>Number(r.cantidad)),[3,3]);
  assert.equal(Number((await query('SELECT cantidad_actual FROM lote'))[0].cantidad_actual),3);
  const tables = ['orden_compra','orden_compra_detalle','recepcion_mercaderia','recepcion_detalle','cuenta_por_pagar',
    'stock_bodega','lote','movimiento_inventario','conteo_fisico','conteo_fisico_detalle','bitacora_auditoria'];
  const before = async () => Promise.all(tables.map(table => query(`SELECT * FROM ${table} ORDER BY 1,2`)));
  const base = await before();
  await db.query(`CREATE TRIGGER no_auditar BEFORE INSERT ON bitacora_auditoria FOR EACH ROW
    BEGIN IF NEW.accion IN ('INGRESO_COMPRA','AJUSTAR_INVENTARIO') THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='fixture'; END IF; END`);
  assert.equal((await comprar()).status,500);
  assert.deepEqual(await before(),base);
  const { productoId,cantidadSistema,version } = (await request('GET','conteos/disponibles',undefined,adminA)).body.data.find(r=>r.productoId===2);
  const adjustment = {productoId,cantidadSistema,version,cantidadContada:5,motivo:'Prueba',lote:{codigo:'NUEVO',vencimiento:'2099-10-01'}};
  assert.equal((await request('POST','conteos/ajustar',adjustment,adminA)).status,500);
  assert.deepEqual(await before(),base);
});
