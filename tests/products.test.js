const test = require('node:test');
const assert = require('node:assert/strict');
const { catalogFixture } = require('../test-support/disposable-mysql');

const options = { skip: process.env.T2_CATALOG_MYSQL !== '1' };
const master = {
  codigo: 'RF09', nombre: 'Arroz', categoriaId: null, unidad: 'kg',
  costoPromedio: 0, precioVenta: 999999999999.99, stockMinimo: 999999999.999,
  controlaVencimiento: true
};

test('RF09', options, async t => {
  const fixture = await catalogFixture(t);
  await t.test('catálogo del POS, categorías y saldos independientes del maestro', () => catalogo(fixture));
  await t.test('validación estricta, permisos efectivos y rollback de auditoría', () => restricciones(fixture));
});

async function catalogo({ query, request, adminA, adminB, sales }) {
  await query("INSERT INTO categoria(id,empresa_id,nombre) VALUES (1,1,'Granos'),(2,2,'Privada')");
  const categories = await request('GET', 'categorias', undefined, sales);
  assert.deepEqual(categories, { status: 200, body: { success: true, data: [{ id: 1, nombre: 'Granos' }] } });
  const snapshot = async () => Promise.all(['stock_bodega', 'lote', 'movimiento_inventario'].map(
    table => query(`SELECT * FROM ${table} ORDER BY producto_id, bodega_id`)
  ));
  const empty = await snapshot();
  const created = await request('POST', 'productos', master, adminA);
  assert.equal(created.status, 201);
  const { id } = created.body.data;
  assert.equal(typeof id, 'number');
  assert.deepEqual(created.body, { success: true, data: { id } });
  assert.deepEqual(await snapshot(), empty);
  const catalog = async token => {
    const response = await request('GET', 'productos', undefined, token);
    assert.equal(response.status, 200);
    return response.body.data;
  };
  assert.deepEqual(await catalog(sales), [{
    id, ...master, categoria: 'Sin categoría', activo: true, stock: 0
  }]);
  assert.deepEqual(await catalog(adminB), []);
  await query("INSERT INTO bodega(id,empresa_id,nombre) VALUES(1,1,'A'),(2,2,'B')");
  // Las FK simples del DDL permiten inconsistencias históricas entre producto y bodega.
  await query('INSERT INTO stock_bodega(producto_id,bodega_id,cantidad) VALUES (?,1,8),(?,2,99)', [id,id]);
  await query(`INSERT INTO lote(producto_id,bodega_id,codigo_lote,fecha_vencimiento,cantidad_actual)
    VALUES (?,1,'L','2031-01-02',8),(?,2,'B','2029-01-02',99)`, [id,id]);
  await query(`INSERT INTO movimiento_inventario(empresa_id,producto_id,bodega_id,tipo,cantidad,saldo_posterior,referencia_tipo,usuario_id)
    SELECT 1,?,1,'AJUSTE_POSITIVO',8,8,'MANUAL',id FROM usuario WHERE empresa_id=1 AND nombre='adminA'`, [id]);
  const before = await snapshot();
  const changes = {
    codigo: 'AR-2', nombre: 'Arroz integral', categoriaId: 1, unidad: 'UN',
    precioVenta: 12.34, costoPromedio: 1.15, stockMinimo: 2.001, controlaVencimiento: false
  };
  assert.deepEqual(await request('PATCH', `productos/${id}`, changes, adminA),
    { status: 200, body: { success: true, data: { ok: true } } });
  const [product] = await catalog(sales);
  const { vencimiento, ...pos } = product;
  assert.deepEqual(pos, { id, ...changes, categoria: 'Granos', activo: true, stock: 8 });
  assert.match(vencimiento, /^2031-01-02/);
  assert.equal((await request('PATCH', `productos/${id}`, { categoriaId: null }, adminA)).status, 200);
  assert.equal((await catalog(sales))[0].categoriaId, null);
  assert.deepEqual(await snapshot(), before);
  const audit = await query(`SELECT b.accion, u.nombre FROM bitacora_auditoria b JOIN usuario u ON u.id=b.usuario_id
    WHERE b.empresa_id=1 AND b.entidad='producto' AND b.entidad_id=? ORDER BY b.id`, [id]);
  assert.deepEqual(audit, ['CREAR_PRODUCTO','MODIFICAR_PRODUCTO','MODIFICAR_PRODUCTO']
    .map(accion => ({ accion, nombre: 'adminA' })));
}

async function restricciones({ db, request, adminA, adminB, sales }) {
  const create = (data, token = adminA) => request('POST', 'productos', data, token);
  const first = await create(master);
  assert.equal(first.status, 201);
  const id = first.body.data.id;
  const patch = (data, token = adminA) => request('PATCH', `productos/${id}`, data, token);
  assert.equal((await create(master, adminB)).status, 201);
  assert.equal((await create({ ...master, codigo: 'segundo' })).status, 201);
  const state = async () => Promise.all(['productos','bitacora'].flatMap(path =>
    [adminA,adminB].map(token => request('GET', path, undefined, token))));
  const original = await state();
  for (const invalid of [
    { stock: 2 }, { bodegaId: 1 }, { vencimiento: '2031-01-01' }, { empresaId: 2 },
    { precioVenta: '' }, { costoPromedio: null }, { stockMinimo: '0' }, { precioVenta: -1 },
    { precioVenta: 1.005 }, { costoPromedio: 1e-7 }, { stockMinimo: 1.0001 },
    { costoPromedio: 1e12 }, { stockMinimo: 1e9 }, { categoriaId: 2 },
    { categoriaId: 1.1 }, { controlaVencimiento: 1 }, { unidad: ' ' },
    { nombre: 'x'.repeat(151) }, { codigo: 'x'.repeat(41) }, { unidad: 'x'.repeat(16) }
  ]) {
    assert.equal((await create({ ...master, codigo: 'nuevo', ...invalid })).status, 400, JSON.stringify(invalid));
    assert.equal((await patch(invalid)).status, 400, JSON.stringify(invalid));
  }
  assert.equal((await create({ codigo: 'X' })).status, 400);
  assert.equal((await patch({})).status, 400);
  assert.equal((await create(master)).status, 409);
  assert.equal((await patch({ codigo: 'segundo' })).status, 409);
  assert.equal((await patch({ unidad: 'X' }, adminB)).status, 404);
  assert.equal((await create(master, sales)).status, 403);
  assert.equal((await patch({ nombre: 'X' }, sales)).status, 403);
  assert.equal((await request('GET', 'categorias')).status, 401);
  await db.query(`CREATE TRIGGER fallo_auditoria BEFORE INSERT ON bitacora_auditoria
    FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Prueba de rollback'`);
  assert.equal((await create({ ...master, codigo: 'rollback' })).status, 500);
  assert.equal((await patch({ nombre: 'Rollback' })).status, 500);
  assert.deepEqual(await state(), original);
}
