const test = require('node:test');
const assert = require('node:assert/strict');
const { catalogFixture } = require('../test-support/disposable-mysql');

test('proveedores: permisos, identidad tributaria y edición transaccional', {
  skip: process.env.T2_CATALOG_MYSQL !== '1'
}, async t => {
  const { request, db, query, adminA, adminB, sales } = await catalogFixture(t);
  const list = token => request('GET', 'proveedores', undefined, token);
  const create = (body, token = adminA) => request('POST', 'proveedores', body, token);
  const patch = (id, body, token = adminA) => request('PATCH', `proveedores/${id}`, body, token);
  const input = { rut: '12.345.670-k', razonSocial: 'Suministros' };
  assert.equal((await list()).status, 401);
  assert.equal((await list(sales)).status, 403);
  assert.equal((await create(input, sales)).status, 403);
  const created = await create(input);
  assert.equal(created.status, 201);
  const { id } = created.body.data;
  const row = { id, rut: '12345670-K', razonSocial: 'Suministros',
    contactoNombre: null, email: null, telefono: null, direccion: null };
  assert.deepEqual((await list(adminA)).body, { success: true, data: [row] });
  assert.deepEqual((await list(adminB)).body.data, []);
  const audit = () => query(`SELECT b.accion, u.nombre, b.empresa_id FROM bitacora_auditoria b
    JOIN usuario u ON u.id=b.usuario_id WHERE b.entidad='proveedor' AND b.entidad_id=? ORDER BY b.id`, [id]);
  assert.deepEqual(await audit(), [{ accion: 'CREAR_PROVEEDOR', nombre: 'adminA', empresa_id: 1 }]);
  assert.equal((await create(input, adminB)).status, 201);
  assert.equal((await patch(id, { telefono: '123' }, adminB)).status, 404);
  assert.equal((await patch(id, { telefono: '123' }, sales)).status, 403);
  for (const body of [{}, { empresaId: 2 }, { activo: false }, { diasPago: 30 }, { email: 'invalido' },
    { razonSocial: null }, { telefono: 123 }, { direccion: 'a'.repeat(201) },
    { rut: '12.345.670-0' }, { rut: '12..345670K' }]) {
    assert.equal((await patch(id, body)).status, 400);
  }
  assert.equal((await request('DELETE', `proveedores/${id}`, undefined, adminA)).status, 404);
  assert.deepEqual((await list(adminA)).body.data, [row]);
  assert.equal((await audit()).length, 1);
  const conflict = { success: false, error: { message: 'Ya existe un registro con esos datos' } };
  const duplicate = await create({ ...input, rut: '12345670K' });
  assert.equal(duplicate.status, 409);
  assert.deepEqual(duplicate.body, conflict);
  await query("INSERT INTO proveedor(empresa_id,rut,razon_social) VALUES (1,'12.345.678-5','Histórico')");
  for (const response of [await create({ ...input, rut: '123456785' }), await patch(id, { rut: '12345678-5' })]) {
    assert.equal(response.status, 409);
    assert.deepEqual(response.body, conflict);
  }
  await query(`INSERT INTO orden_compra(empresa_id,numero,proveedor_id,usuario_id,fecha)
    SELECT 1,1,?,id,'2026-01-01' FROM usuario WHERE nombre='adminA'`, [id]);
  const changes = { razonSocial: 'Nuevo nombre', email: 'contacto@example.test',
    contactoNombre: 'Contacto', telefono: '123', direccion: 'Dirección' };
  const edited = await patch(id, changes);
  assert.equal(edited.status, 200);
  assert.deepEqual(edited.body, { success: true, data: { ok: true } });
  assert.deepEqual((await list(adminA)).body.data.find(x => x.id === id), { ...row, ...changes });
  const orders = await request('GET', 'ordenes-compra', undefined, adminA);
  assert.equal(orders.body.data[0].proveedor, changes.razonSocial);
  assert.deepEqual((await audit())[1], { accion: 'MODIFICAR_PROVEEDOR', nombre: 'adminA', empresa_id: 1 });
  assert.equal((await patch(id, { email: null })).status, 200);
  const before = (await list(adminA)).body;
  assert.equal(before.data.find(x => x.id === id).email, null);
  const events = await audit();
  await db.query(`CREATE TRIGGER reject_supplier_event BEFORE INSERT ON bitacora_auditoria
    FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='fixture-only failure'`);
  for (const response of [await patch(id, { razonSocial: 'Rollback' }), await create({ ...input, rut: '6-K' })]) {
    assert.equal(response.status, 500);
    assert.deepEqual(response.body, { success: false, error: { message: 'No se pudo guardar el proveedor' } });
  }
  assert.deepEqual((await list(adminA)).body, before);
  assert.deepEqual(await audit(), events);
});
