const test = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { catalogFixture } = require('../test-support/disposable-mysql');
const { fechaChile } = require('../src/utils/fechas');

const opciones = { skip: process.env.T3_MYSQL !== '1' };
const ruta = 'cuentas-por-pagar';
test('una compra gratuita pendiente se cierra una vez sin inventar un pago', opciones, async t => {
  const {query,db,request,adminA,listar,pagar,filas,financiero}=await preparar(t);
  await query("INSERT INTO bodega(id,empresa_id,nombre) VALUES(8,1,'Local')");
  await query("INSERT INTO producto(id,empresa_id,codigo,nombre) VALUES(1,1,'M','Muestra')");
  const compra=await request('POST','compras',{confirmacionId:randomUUID(),proveedorId:1,condicionPago:'PENDIENTE',
    lineas:[{productoId:1,cantidad:1,costoUnitario:0}]},adminA);
  assert.equal(compra.status,201);
  const [cuenta]=await listar(), base=await financiero();
  assert.deepEqual([cuenta.estado,cuenta.saldo],['PENDIENTE',0]);
  assert.equal((await pagar(cuenta.id,{medioPago:'CHEQUE'})).status,409);
  assert.deepEqual(await financiero(),base);
  const comercial=()=>filas(['orden_compra','orden_compra_detalle','stock_bodega','lote','movimiento_inventario']);
  const antes=await comercial();
  await db.query("CREATE TRIGGER fallo_cierre BEFORE INSERT ON bitacora_auditoria FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='fixture'");
  assert.equal((await pagar(cuenta.id,{})).status,500);
  assert.deepEqual(await financiero(),base);
  await db.query('DROP TRIGGER fallo_cierre');
  for(const r of await Promise.all([pagar(cuenta.id,{}),pagar(cuenta.id,{})])) assert.equal(r.status,200);
  const [cerrada]=await listar(),final=await financiero();
  assert.deepEqual([cerrada.estado,cerrada.saldo,cerrada.pagadaEnOrigen,cerrada.fechaPago,cerrada.cierreSinImporte],
    ['PAGADA',0,false,null,{fecha:fechaChile(),responsable:'adminA'}]);
  assert.equal(final[1].length,0);
  assert.equal(final[2].length,base[2].length+1);
  assert.equal(final[2].at(-1).accion,'CERRAR_SIN_IMPORTE');
  assert.equal((await pagar(cuenta.id,{})).status,200);
  assert.equal((await pagar(cuenta.id,{medioPago:'CHEQUE'})).status,409);
  assert.deepEqual(await financiero(),final);assert.deepEqual(await comercial(),antes);
});
async function preparar(t) {
  const f = await catalogFixture(t);
  const { query, request, adminA } = f;
  await query(`INSERT INTO proveedor(id,empresa_id,rut,razon_social) VALUES
    (1,1,'6-K','Principal'),(2,1,'8-6','Alternativo'),(3,2,'6-K','Ajeno')`);
  const listar = async (sufijo = '', token = adminA) => {
    const r = await request('GET', ruta + sufijo, undefined, token);
    assert.equal(r.status, 200);
    return r.body.data;
  };
  const pagar = (id, body = { medioPago: 'TRANSFERENCIA' }, token = adminA) =>
    request('POST', `${ruta}/${id}/pago`, body, token);
  const crear = async (proveedor, saldo, estado, empresa = 1) => (await query(`INSERT INTO cuenta_por_pagar
    (empresa_id,proveedor_id,fecha_emision,fecha_vencimiento,monto_total,saldo,estado)
    VALUES (?,?,'2026-01-01','2026-01-31',100,?,?)`, [empresa, proveedor, saldo, estado])).insertId;
  const filas = tablas => Promise.all(tablas.map(tabla => query(`SELECT * FROM ${tabla} ORDER BY 1,2`)));
  const financiero = () => filas(['cuenta_por_pagar','pago_proveedor','bitacora_auditoria']);
  return { ...f, listar, pagar, crear, filas, financiero };
}

test('liquidación concurrente de una compra T3: una sola operación sin alterar la compra ni el inventario', opciones, async t => {
  const { query, request, adminA, listar, pagar, filas, financiero } = await preparar(t);
  await query("INSERT INTO bodega(id,empresa_id,nombre) VALUES(8,1,'Principal')");
  await query("INSERT INTO producto(id,empresa_id,codigo,nombre,controla_vencimiento) VALUES(1,1,'L','Leche',1)");
  const comprar = async (proveedorId, condicionPago) => {
    const r = await request('POST', 'compras', { proveedorId, condicionPago, confirmacionId: randomUUID(),
      lineas: [{ productoId: 1, cantidad: 2, costoUnitario: 54.23, lote: { codigo: 'L', vencimiento: '2099-01-01' } }]
    }, adminA);
    assert.equal(r.status, 201);
    return r.body.data;
  };
  const compra = await comprar(1, 'PENDIENTE');
  const origen = await comprar(2, 'PAGADA');
  const [deuda, contado] = await listar();
  const comercial = () => filas(['orden_compra','orden_compra_detalle','recepcion_mercaderia','recepcion_detalle',
    'stock_bodega','lote','movimiento_inventario']);
  const base = await comercial();
  const previas = await financiero();
  assert.deepEqual([deuda.estado, deuda.saldo, deuda.documento], ['PENDIENTE', compra.total, compra.numero]);
  for (const r of await Promise.all([pagar(deuda.id), pagar(deuda.id)])) {
    assert.equal(r.status, 200);
    assert.deepEqual(r.body.data, { estado: 'PAGADA', saldo: 0 });
  }
  const [pagada] = await listar('?proveedorId=1');
  assert.deepEqual(await listar('?proveedorId=1'), [{ ...deuda, estado: 'PAGADA', saldo: 0,
    fechaPago: fechaChile(), responsable: 'adminA' }]);
  assert.deepEqual([pagada.proveedorId, pagada.ordenCompraId, pagada.pagadaEnOrigen], [1, compra.id, false]);
  assert.deepEqual(await listar('?proveedorId=2'), [contado]);
  assert.deepEqual([contado.estado, contado.saldo, contado.ordenCompraId, contado.pagadaEnOrigen,
    contado.fechaPago, contado.responsable], ['PAGADA', 0, origen.id, true, null, null]);
  const despues = await financiero();
  const [pago] = despues[1];
  assert.equal(despues[1].length, 1);
  assert.deepEqual([pago.cuenta_por_pagar_id, Number(pago.monto), pago.medio_pago], [deuda.id, compra.total, 'TRANSFERENCIA']);
  assert.equal(despues[2].length, previas[2].length + 1);
  const auditoria = despues[2].at(-1);
  assert.deepEqual([auditoria.empresa_id, auditoria.usuario_id, auditoria.entidad, Number(auditoria.entidad_id)],
    [1, pago.usuario_id, 'cuenta_por_pagar', deuda.id]);
  for (const id of [deuda.id, contado.id]) assert.equal((await pagar(id)).status, 200);
  assert.deepEqual(await financiero(), despues);
  assert.deepEqual(await comercial(), base);
});

test('conserva cuentas históricas; no liquida parciales, anuladas o cuentas con pagos previos', opciones, async t => {
  const { query, listar, pagar, crear, financiero } = await preparar(t);
  const parcial = await crear(1, 60, 'PARCIAL');
  const anulada = await crear(1, 100, 'ANULADA');
  const inconsistente = await crear(1, 80, 'PENDIENTE');
  const conPago = await crear(1, 100, 'PENDIENTE');
  for (const [id, monto, fecha] of [[parcial, 30, '2026-01-10'], [parcial, 10, '2026-01-11'], [conPago, 20, '2026-01-01']])
    await query(`INSERT INTO pago_proveedor(cuenta_por_pagar_id,usuario_id,fecha,monto,medio_pago)
      SELECT ?,id,?,?,'CHEQUE' FROM usuario WHERE nombre='adminA'`, [id, fecha, monto]);
  const base = await financiero();
  const cuentas = await listar();
  assert.equal(cuentas.length, 4);
  assert.deepEqual(cuentas.find(x => x.id === parcial), { id: parcial, proveedor: 'Principal', documento: '—',
    vence: '2026-01-31', estado: 'PARCIAL', saldo: 60, proveedorId: 1, ordenCompraId: null,
    fechaPago: '2026-01-11', responsable: 'adminA', pagadaEnOrigen: false });
  for (const id of [parcial, anulada, inconsistente, conPago]) assert.equal((await pagar(id)).status, 409);
  assert.deepEqual(await financiero(), base);
});

test('permiso efectivo, revalidación, aislamiento y contrato estricto de pago', opciones, async t => {
  const { query, request, adminA, adminB, sales, pagar, crear, financiero, listar } = await preparar(t);
  const propia = await crear(1, 100, 'PENDIENTE');
  const ajena = await crear(3, 100, 'PENDIENTE', 2);
  // Las claves foráneas históricas no son compuestas por empresa.
  const proveedorCruzado = await crear(3, 100, 'PENDIENTE');
  const ordenCruzada = await crear(1, 100, 'PENDIENTE');
  const documentoCruzado = await crear(1, 100, 'PENDIENTE');
  const { insertId: orden } = await query(`INSERT INTO orden_compra(empresa_id,numero,proveedor_id,usuario_id,fecha)
    SELECT 2,1,3,id,'2026-01-01' FROM usuario WHERE nombre='adminB'`);
  await query('UPDATE cuenta_por_pagar SET orden_compra_id=? WHERE id=?', [orden, ordenCruzada]);
  await query("INSERT INTO tipo_documento(codigo,nombre,afecto_iva) VALUES (33,'Factura',1)");
  for (const [empresa, cuenta] of [[1, propia], [2, documentoCruzado]]) {
    const { insertId } = await query(`INSERT INTO documento_tributario
      (empresa_id,origen,tipo_documento,folio,rut_emisor,rut_receptor,fecha_emision,monto_total)
      VALUES (?,'COMPRA',33,19,'6-K','8-6','2026-01-01',100)`, [empresa]);
    await query('UPDATE cuenta_por_pagar SET documento_id=? WHERE id=?', [insertId, cuenta]);
  }
  const base = await financiero();
  assert.equal((await pagar(propia, {}, null)).status, 401);
  assert.equal((await pagar(propia, undefined, sales)).status, 403);
  assert.equal((await request('GET', ruta, undefined, sales)).status, 403);
  const inexistente = await pagar(4294967295);
  assert.equal(inexistente.status, 404);
  for (const id of [ajena, proveedorCruzado, ordenCruzada, documentoCruzado])
    assert.deepEqual(await pagar(id), inexistente);
  assert.deepEqual((await listar()).map(x => [x.id, x.documento]), [[propia, 'F-19']]);
  assert.deepEqual(await listar('?proveedorId=3'), []);
  assert.deepEqual((await listar('', adminB)).map(x => x.id), [ajena]);
  for (const body of [{}, { medioPago: 'PENDIENTE' }, { medioPago: 'OTRO', monto: 100 }, { medioPago: 'OTRO', empresaId: 2 }])
    assert.equal((await pagar(propia, body)).status, 400);
  assert.equal((await request('GET', `${ruta}?proveedorId=1x`, undefined, adminA)).status, 400);
  await query("UPDATE usuario SET rol_id=(SELECT id FROM rol WHERE codigo='VENTAS') WHERE nombre='adminA'");
  assert.equal((await pagar(propia)).status, 403);
  await query("UPDATE usuario SET activo=0 WHERE nombre='adminA'");
  assert.equal((await pagar(propia)).status, 401);
  assert.deepEqual(await financiero(), base);
});

test('el fallo de auditoría revierte el pago y el saldo', opciones, async t => {
  const { db, pagar, crear, financiero } = await preparar(t);
  const id = await crear(1, 100, 'PENDIENTE');
  const base = await financiero();
  await db.query(`CREATE TRIGGER impedir_auditoria BEFORE INSERT ON bitacora_auditoria FOR EACH ROW
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='fixture'`);
  assert.equal((await pagar(id)).status, 500);
  assert.deepEqual(await financiero(), base);
});
