const test = require('node:test');
const assert = require('node:assert/strict');
const { catalogFixture } = require('../test-support/disposable-mysql');

const options = { skip: process.env.T3_MYSQL !== '1' };

async function preparar(t) {
  const { db, query, request, adminA, adminB, sales } = await catalogFixture(t);
  await query("INSERT INTO bodega(id,empresa_id,nombre) VALUES(8,1,'Principal'),(9,2,'Otra empresa')");
  await query(`INSERT INTO producto(id,empresa_id,codigo,nombre,controla_vencimiento,precio_venta)
    VALUES(1,1,'S','Seco',0,100),(2,1,'L','Con lote',1,100),(3,2,'P','Privado',0,200)`);
  const get = async (ruta, token = adminA) => {
    const r = await request('GET', ruta, undefined, token);
    assert.equal(r.status, 200);
    return r.body.data;
  };
  const leer = async (id = 1) => (await get('conteos/disponibles')).find(p => p.productoId === id);
  const ajustar = (p, cantidadContada, extra = {}, token = adminA) => request('POST', 'conteos/ajustar', {
    productoId: p.productoId, cantidadSistema: p.cantidadSistema, version: p.version,
    cantidadContada, motivo: 'Recuento manual', ...extra
  }, token);
  const estado = () => Promise.all(['conteos/disponibles', 'inventario/kardex', 'bitacora', 'productos'].map(r => get(r)));
  return { db, query, request, get, leer, ajustar, estado, adminA, adminB, sales };
}

test('RF12: un conteo por producto; decimales, permisos y conflictos sin escrituras', options, async t => {
  const { request, get, leer, ajustar, estado, adminA, adminB, sales } = await preparar(t);
  const inicial = await leer();
  assert.equal(typeof inicial.version, 'string');
  assert.deepEqual(inicial, {
    productoId: 1, producto: 'Seco', cantidadSistema: 0, controlaVencimiento: false, version: inicial.version
  });
  assert.deepEqual((await get('conteos/disponibles', sales)).map(p => p.productoId), [2, 1]);
  const antes = await estado();
  assert.equal((await ajustar(inicial, 0)).status, 400);
  for (const extra of [
    { bodegaId: 8 }, { empresaId: 1 }, { diferencia: 1 }, { motivo: ' ' }, { version: 1 },
    { cantidadSistema: '0' }, { cantidadContada: -1 }, { cantidadContada: 0.0001 },
    { lote: { loteId: 9 } }, { productoId: [1, 2] }
  ]) assert.equal((await ajustar(inicial, 1, extra)).status, 400, JSON.stringify(extra));
  assert.equal((await ajustar(inicial, 1, { cantidadSistema: 1 })).status, 409);
  assert.equal((await ajustar(inicial, 1, {}, sales)).status, 403);
  assert.equal((await ajustar(inicial, 1, {}, adminB)).status, 404);
  assert.deepEqual(await estado(), antes);

  const clientes = await Promise.all([leer(), leer()]);
  const respuestas = await Promise.all(clientes.map(p => ajustar(p, 2.301)));
  assert.deepEqual(respuestas.map(r => r.status).sort(), [201, 409]);
  const alta = respuestas.find(r => r.status === 201).body.data;
  assert.ok(alta.id > 0);
  assert.deepEqual(alta, { id: alta.id, diferencia: 2.301, saldo: 2.301 });
  const actual = await leer();
  assert.notEqual(actual.version, inicial.version);
  const baja = await ajustar(actual, 2.1);
  assert.equal(baja.status, 201);
  assert.deepEqual(baja.body.data, { id: baja.body.data.id, diferencia: -0.201, saldo: 2.1 });
  const [mov, previo] = await get('inventario/kardex');
  assert.deepEqual([mov.tipo, mov.saldoPosterior, mov.usuario, mov.origen], [
    'AJUSTE_NEGATIVO', 2.1, 'adminA', `Conteo #${baja.body.data.id} (Recuento manual)`
  ]);
  assert.equal(previo.tipo, 'AJUSTE_POSITIVO');
  assert.deepEqual(await get('inventario/kardex', adminB), []);

  const antesVenta = await leer();
  const venta = await request('POST', 'ventas', {
    formaPago: 'CONTADO', medioPago: 'EFECTIVO', recibido: 100000, lineas: [{ productoId: 1, cantidad: 1 }]
  }, adminA);
  assert.equal(venta.status, 201);
  assert.equal((await leer()).cantidadSistema, 1.1);
  const despuesVenta = await estado();
  assert.equal((await ajustar(antesVenta, 2)).status, 409);
  assert.deepEqual(await estado(), despuesVenta);
  assert.equal((await ajustar(await leer(), 2.1)).status, 201);
  const restaurado = await estado();
  assert.equal((await ajustar(antesVenta, 3)).status, 409);
  assert.deepEqual(await estado(), restaurado);
});

test('RF12: identidad de bodega, stock dividido y versión BIGINT sin pérdida', options, async t => {
  const { query, request, adminA, leer, ajustar, estado } = await preparar(t);
  const inicial = await leer();
  await query("INSERT INTO bodega(id,empresa_id,nombre) VALUES(10,1,'Nueva')");
  await query("INSERT INTO parametro_empresa(empresa_id,clave,valor) VALUES(1,'bodega_venta_id','10')");
  const nueva = await leer();
  assert.notEqual(nueva.version, inicial.version);
  assert.equal((await ajustar(inicial, 1)).status, 409);
  const evento = id => query(`INSERT INTO movimiento_inventario
    (id,empresa_id,producto_id,bodega_id,tipo,cantidad,saldo_posterior,referencia_tipo,usuario_id)
    SELECT ?,1,1,10,'AJUSTE_POSITIVO',1,0,'MANUAL',id FROM usuario WHERE nombre='adminA'`, [id]);
  await evento('9007199254740992');
  const grande = await leer();
  await evento('9007199254740993');
  assert.notEqual((await leer()).version, grande.version);
  const antes = await estado();
  assert.equal((await ajustar(grande, 1)).status, 409);
  assert.deepEqual(await estado(), antes);
  await query('INSERT INTO stock_bodega(producto_id,bodega_id,cantidad) VALUES (1,8,1),(1,10,1)');
  assert.equal((await leer()).ajustable, false);
  assert.equal((await ajustar(grande, 1)).status, 409);
});

test('RF12: lotes, vencidos primero, cobertura insuficiente y rollback de auditoría', options, async t => {
  const { db, query, get, leer, ajustar, estado } = await preparar(t);
  const inicial = await leer(2);
  const futuro = { lote: { codigo: 'FUT', vencimiento: '2099-01-01' } };
  const antes = await estado();
  assert.equal((await ajustar(inicial, 1)).status, 400);
  assert.equal((await ajustar(inicial, 1, { lote: { codigo: 'F', vencimiento: '2031-02-30' } })).status, 400);
  assert.deepEqual(await estado(), antes);
  assert.equal((await ajustar(inicial, 1, futuro)).status, 201);
  // Un lote histórico vencido conserva saldo y debe participar en una baja, aunque no se pueda vender.
  await query(`INSERT INTO lote(producto_id,bodega_id,codigo_lote,fecha_vencimiento,cantidad_actual)
    VALUES(2,8,'VENCIDO','2001-01-01',0.2)`);
  await query('UPDATE stock_bodega SET cantidad=1.2 WHERE producto_id=2 AND bodega_id=8');
  assert.equal((await ajustar(await leer(2), 0.9)).status, 201);
  const movimientos = (await get('inventario/kardex')).filter(m => m.tipo === 'AJUSTE_NEGATIVO');
  assert.deepEqual(movimientos.map(m => [Math.abs(m.cantidad), m.saldoPosterior]), [[0.1, 0.9], [0.2, 1]]);
  assert.match((await get('productos')).find(p => p.id === 2).vencimiento, /^2099-01-01/);
  await db.query(`CREATE TRIGGER fallo_auditoria BEFORE INSERT ON bitacora_auditoria
    FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Prueba de rollback'`);
  const previo = await estado();
  assert.equal((await ajustar(await leer(2), 2, { lote: { codigo: 'NUEVO', vencimiento: '2098-01-01' } })).status, 500);
  assert.deepEqual(await estado(), previo);
  await query('UPDATE stock_bodega SET cantidad=2 WHERE producto_id=2 AND bodega_id=8');
  const inconsistente = await estado();
  assert.equal((await ajustar(await leer(2), 0)).status, 409);
  assert.deepEqual(await estado(), inconsistente);
});
