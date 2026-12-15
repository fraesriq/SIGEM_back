const test = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { catalogFixture } = require('../test-support/disposable-mysql');
const { fechaChile } = require('../src/utils/fechas');

const mysql = { skip: process.env.T6_MYSQL !== '1' };

async function preparar(t) {
  const f = await catalogFixture(t);
  await f.query(`INSERT INTO bodega(id,empresa_id,nombre) VALUES (8,1,'Local'),(9,2,'Ajena'),(10,1,'Auxiliar')`);
  await f.query(`INSERT INTO producto(id,empresa_id,codigo,nombre,stock_minimo,precio_venta)
    VALUES (1,1,'P','Papel',3,100),(2,1,'L','Leche',0,100),(3,2,'X','Ajeno',1,100)`);
  async function listar(token = f.adminA) {
    const r = await f.request('GET', 'alertas', undefined, token);
    assert.equal(r.status, 200);
    return r.body.data;
  }
  return { ...f, listar };
}

test('El stock bajo cambia tras comprar y vender y suma solo bodegas de la empresa', mysql, async t => {
  const { query, request, adminA, adminB, listar } = await preparar(t);
  // Producto de consulta: solo la suma de las dos bodegas propias alcanza su mínimo.
  await query(`INSERT INTO producto(id,empresa_id,codigo,nombre,stock_minimo) VALUES (4,1,'D','Distribuido',3)`);
  await query(`INSERT INTO stock_bodega(producto_id,bodega_id,cantidad) VALUES (4,8,2),(4,10,1),(1,9,50),(1,8,1)`);
  await query(`INSERT INTO parametro_empresa(empresa_id,clave,valor) VALUES (1,'bodega_venta_id','8')`);
  const { insertId: proveedorId } = await query(`INSERT INTO proveedor(empresa_id,rut,razon_social) VALUES (1,'6-K','Proveedor')`);
  const inicial = await listar();
  assert.deepEqual(inicial.map(a => a.id), ['stock:1']);
  assert.deepEqual(inicial[0], { id: 'stock:1', tipo: 'STOCK_MINIMO', mensaje: inicial[0].mensaje, leida: false });
  assert.match(inicial[0].mensaje, /Papel/);
  assert.deepEqual((await listar(adminB)).map(a => a.id), ['stock:3']);
  assert.equal((await request('POST', 'compras', { confirmacionId: randomUUID(), proveedorId,
    condicionPago: 'PAGADA', lineas: [{ productoId: 1, cantidad: 2, costoUnitario: 50 }] }, adminA)).status, 201);
  assert.deepEqual(await listar(), []); // La compra deja el papel exactamente en su mínimo.
  assert.equal((await request('POST', 'ventas', { medioPago: 'TARJETA',
    lineas: [{ productoId: 1, cantidad: 1 }] }, adminA)).status, 201);
  assert.deepEqual((await listar()).map(a => a.id), ['stock:1']);
});

test('El plazo incluye hoy y el último día; excluye lotes agotados y asociaciones cruzadas', mysql, async t => {
  const { query, listar } = await preparar(t);
  const hoy = fechaChile();
  for (const [id, dias, saldo, producto, bodega] of [
    [1,-1,1,2,8], [2,0,1,2,8], [3,7,1,2,8], [4,8,1,2,8], [5,-1,0,2,8],
    [6,0,1,2,9], [7,0,1,3,8], [8,0,1,3,9]
  ]) {
    await query(`INSERT INTO lote(id,producto_id,bodega_id,codigo_lote,fecha_vencimiento,cantidad_actual)
      VALUES(?,?,?,?,DATE_ADD(?, INTERVAL ? DAY),?)`, [id, producto, bodega, `L-${id}`, hoy, dias, saldo]);
  }
  const lotes = async () => (await listar()).filter(a => a.tipo === 'VENCIMIENTO').sort((a,b) => a.id.localeCompare(b.id));
  const vigentes = await lotes();
  assert.deepEqual(vigentes.map(a => a.id), ['lote:1','lote:2','lote:3']);
  assert.match(vigentes[0].mensaje, /vencid/i);
  for (const [i, alerta] of vigentes.entries()) {
    assert.match(alerta.mensaje, new RegExp(`L-${i + 1}`));
    assert.equal(alerta.leida, false);
    const [{ fecha }] = await query("SELECT DATE_FORMAT(fecha_vencimiento,'%Y-%m-%d') AS fecha FROM lote WHERE id=?", [i+1]);
    assert.equal(alerta.fechaLimite, fecha);
  }
  await query("INSERT INTO parametro_empresa(empresa_id,clave,valor) VALUES (2,'dias_alerta_vencimiento','365'),(1,'dias_alerta_vencimiento','0')");
  assert.deepEqual((await lotes()).map(a => a.id), ['lote:1','lote:2']);
});

test('El historial no genera avisos; marcar leído exige permiso vigente, tipo y referencias de la empresa', mysql, async t => {
  const { query, request, adminA, sales, listar } = await preparar(t);
  await query(`INSERT INTO lote(id,producto_id,bodega_id,codigo_lote,fecha_vencimiento,cantidad_actual)
    VALUES (1,2,9,'Cruzado','2026-01-01',0)`);
  await query(`INSERT INTO alerta(id,empresa_id,tipo,producto_id,lote_id,mensaje) VALUES
    (1,1,'STOCK_MINIMO',1,NULL,'Histórico'),(2,1,'PLAZO_TRIBUTARIO',NULL,NULL,'Tributario'),
    (3,2,'STOCK_MINIMO',3,NULL,'Ajeno'),(4,1,'STOCK_MINIMO',3,NULL,'Cruzado'),
    (5,1,'VENCIMIENTO',2,1,'Bodega ajena')`);
  const patch = (id, token) => request('PATCH', `alertas/${id}/leida`, {}, token);
  assert.deepEqual((await listar(sales)).map(a => a.id), ['stock:1']);
  assert.equal((await patch('stock:1', adminA)).status, 422);
  for (const id of [2,3,4,5,999]) assert.equal((await patch(id, adminA)).status, 404, `id=${id}`);
  await query("INSERT INTO rol(codigo,nombre,descripcion) VALUES('SIN_ACCESO','Sin acceso','Prueba')");
  await query("UPDATE usuario SET rol_id=(SELECT id FROM rol WHERE codigo='SIN_ACCESO') WHERE nombre='sales'");
  const acceso = async (token, status) => {
    assert.equal((await request('GET','alertas',undefined,token)).status, status);
    assert.equal((await patch(1,token)).status, status);
  };
  await acceso(undefined, 401);
  await acceso(sales, 403);
  await query("UPDATE usuario SET activo=0 WHERE nombre='sales'");
  await acceso(sales, 401);
  assert.deepEqual((await query('SELECT leida FROM alerta ORDER BY id')).map(a => Number(a.leida)), [0,0,0,0,0]);
  const r = await patch(1,adminA);
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.data, { ok: true });
  assert.deepEqual((await query('SELECT leida FROM alerta ORDER BY id')).map(a => Number(a.leida)), [1,0,0,0,0]);
  assert.equal((await listar())[0].leida, false);
});
