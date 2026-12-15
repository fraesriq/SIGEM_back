const test = require('node:test');
const assert = require('node:assert/strict');
const { catalogFixture } = require('../test-support/disposable-mysql');

const mysql = { skip: process.env.T4_MYSQL !== '1' };
const linea = (productoId, cantidad) => ({ productoId, cantidad });
const pedido = (medioPago, ...lineas) => ({ medioPago, lineas });
const importes = (totalComercial, montoCobrado) => ({
  totalComercial, ajusteRedondeo: montoCobrado - totalComercial, montoCobrado
});

async function pos(t) {
  const f = await catalogFixture(t);
  await f.query("INSERT INTO bodega(id,empresa_id,nombre) VALUES(8,1,'Local'),(9,2,'Otra')");
  await f.query(`INSERT INTO producto(id,empresa_id,codigo,nombre,controla_vencimiento,precio_venta) VALUES
    (1,1,'A','Fraccionado',1,251),(2,1,'B','Granel',0,1),(3,2,'X','Ajeno',0,50)`);
  await f.query('INSERT INTO stock_bodega(producto_id,bodega_id,cantidad) VALUES(1,8,3),(2,8,10),(3,9,1)');
  await f.query(`INSERT INTO lote(id,producto_id,bodega_id,codigo_lote,fecha_vencimiento,cantidad_actual)
    VALUES(1,1,8,'A','2099-01-01',3)`);
  const tablas = ['venta','venta_detalle','stock_bodega','lote','movimiento_inventario','bitacora_auditoria','cuenta_por_cobrar'];
  const estado = () => Promise.all(tablas.map(tabla => f.query(`SELECT * FROM ${tabla} ORDER BY 1,2`)));
  const enviar = (ruta, body) => f.request('POST', ruta, body, f.adminA);
  return { ...f, estado, enviar };
}

test('El cálculo usa precios del negocio, conserva centavos y milésimas y no registra operaciones', mysql, async t => {
  const { enviar, query, estado } = await pos(t);
  const antes = await estado();
  async function calcular(body, esperado) {
    const r = await enviar('ventas/calculo', body);
    assert.equal(r.status, 200);
    assert.deepEqual(r.body.data, esperado);
  }
  for (const [medio, cobro] of [['EFECTIVO',130],['TARJETA',126],['TRANSFERENCIA',126]])
    await calcular(pedido(medio, linea(1,0.5)), importes(126,cobro));
  for (let n = 0; n < 10; n++)
    await calcular(pedido('EFECTIVO', linea(2,100+n)), importes(100+n,n <= 5 ? 100 : 110));
  await query('UPDATE producto SET precio_venta=1.25 WHERE id=1');
  await calcular(pedido('TARJETA', linea(1,0.2), linea(2,0.25)), importes(1,1));
  await calcular(pedido('TARJETA', linea(1,0.2), linea(2,0.249)), importes(0,0));
  await calcular(pedido('TARJETA', linea(1,0.4), linea(2,0.5)), importes(1,1));
  // Dos productos: el total comercial cabe, pero el ajuste al alza excede DECIMAL(14,2).
  await query('UPDATE producto SET precio_venta=9999999.99 WHERE id=1');
  const limite = [linea(1,100000),linea(2,999)];
  await calcular(pedido('TARJETA', ...limite), importes(999999999999,999999999999));
  for (const body of [pedido('EFECTIVO', ...limite),pedido('TARJETA',linea(1,100000),linea(2,1000))])
    assert.equal((await enviar('ventas/calculo',body)).status,400);
  assert.deepEqual(await estado(), antes);
});

test('La confirmación anónima persiste importes, folio, kardex y consumo de lote en los tres medios', mysql, async t => {
  const { enviar, query } = await pos(t);
  for (const [medioPago, cobro] of [['EFECTIVO',130],['TARJETA',126],['TRANSFERENCIA',126]]) {
    const cash = medioPago === 'EFECTIVO';
    const body = { ...pedido(medioPago,linea(1,0.5)), montoCobroEsperado:cobro,
      ...(cash ? {recibido:200,formaPago:'CONTADO',folioExterno:'EXT-123'} : {}) };
    const r = await enviar('ventas',body);
    assert.equal(r.status,201);
    const { id, numero } = r.body.data;
    const datos = { total:126, ...importes(126,cobro), medioPago, recibido:cash ? 200 : null, vuelto:cash ? 70 : null };
    assert.deepEqual(r.body.data,{id,numero,...datos});
    const [v] = await query('SELECT * FROM venta WHERE id=?',[id]);
    assert.deepEqual([numero,v.cliente_id,v.folio_externo,v.forma_pago,v.medio_pago,Number(v.total),
      Number(v.total_neto)+Number(v.total_iva)], [`V-${v.numero}`,null,cash ? 'EXT-123' : null,'CONTADO',medioPago,126,126]);
    const [audit] = await query("SELECT detalle FROM bitacora_auditoria WHERE accion='CREAR' AND entidad='venta' AND entidad_id=?",[id]);
    const detalle = typeof audit.detalle === 'string' ? JSON.parse(audit.detalle) : audit.detalle;
    for (const [k,v] of Object.entries({...datos,formaPago:'CONTADO'})) assert.equal(detalle[k],v,k);
    const movimientos = await query("SELECT tipo,cantidad,lote_id FROM movimiento_inventario WHERE referencia_tipo='VENTA' AND referencia_id=?",[id]);
    assert.deepEqual(movimientos.map(m=>[m.tipo,Number(m.cantidad),m.lote_id]),[['SALIDA_VENTA',0.5,1]]);
  }
  assert.equal(Number((await query('SELECT cantidad FROM stock_bodega WHERE producto_id=1'))[0].cantidad),1.5);
  assert.equal(Number((await query('SELECT cantidad_actual FROM lote WHERE id=1'))[0].cantidad_actual),1.5);
  assert.equal((await query('SELECT id FROM cuenta_por_cobrar')).length,0);
});

test('El POS rechaza datos no admitidos, cobros obsoletos y faltantes sin modificar la operación', mysql, async t => {
  const { enviar, query, db, estado, request } = await pos(t);
  const tarjeta = pedido('TARJETA',linea(1,0.5));
  const antes = await estado();
  for (const ruta of ['ventas','ventas/calculo']) {
    assert.equal((await request('POST',ruta,tarjeta)).status,401);
    assert.equal((await enviar(ruta,pedido('TARJETA',linea(3,1)))).status,404);
    for (const cambio of [{medioPago:undefined},{medioPago:'OTRO'},{clienteId:1},{rut:'X'},
      {lineas:[{...linea(1,1),precio:1}]},{lineas:[linea('1',1)]},{lineas:[linea(1,'1')]}])
      assert.equal((await enviar(ruta,{...tarjeta,...cambio})).status,422);
  }
  for (const cambio of [{formaPago:'CREDITO'},{folioExterno:'F'.repeat(31)},{recibido:200},
    {montoCobroEsperado:'126'},{medioPago:'TRANSFERENCIA',recibido:0}])
    assert.equal((await enviar('ventas',{...tarjeta,...cambio})).status,422);
  for (const recibido of [undefined,-1,2.5,'200',Number.MAX_SAFE_INTEGER+1,129]) {
    const r = await enviar('ventas',{...tarjeta,medioPago:'EFECTIVO',recibido});
    assert.ok([400,422].includes(r.status),`recibido=${recibido}: ${r.status}`);
  }
  const quote = await enviar('ventas/calculo',tarjeta);
  assert.equal(quote.status,200);
  // $126 y $127 se cobran a $130 en efectivo; el desglose mostrado también debe seguir vigente.
  await query('UPDATE producto SET precio_venta=253 WHERE id=1');
  assert.equal((await enviar('ventas',{...tarjeta,medioPago:'EFECTIVO',recibido:200,
    montoCobroEsperado:130,totalComercialEsperado:126})).status,409);
  await query('UPDATE producto SET precio_venta=261 WHERE id=1');
  assert.equal((await enviar('ventas',{...tarjeta,montoCobroEsperado:quote.body.data.montoCobrado})).status,409);
  assert.equal((await enviar('ventas',pedido('TARJETA',linea(1,4)))).status,409);
  assert.deepEqual(await estado(),antes);
  await db.query(`CREATE TRIGGER no_auditar_venta BEFORE INSERT ON bitacora_auditoria FOR EACH ROW
    BEGIN IF NEW.entidad='venta' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='fixture'; END IF; END`);
  assert.equal((await enviar('ventas',tarjeta)).status,500);
  assert.deepEqual(await estado(),antes);
});

test('El permiso vigente del operador se aplica al cálculo y al cobro con el mismo token', mysql, async t => {
  const { query, enviar, estado } = await pos(t);
  const antes = await estado();
  await query("UPDATE usuario SET rol_id=(SELECT id FROM rol WHERE codigo='BODEGA') WHERE nombre='adminA'");
  for (const ruta of ['ventas/calculo','ventas'])
    assert.equal((await enviar(ruta,pedido('TARJETA',linea(1,1)))).status,403);
  assert.deepEqual(await estado(),antes);
});
