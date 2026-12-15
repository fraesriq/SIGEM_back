const test = require('node:test');
const assert = require('node:assert/strict');
const { catalogFixture } = require('../test-support/disposable-mysql');

test('límites del catálogo', { skip: process.env.T2_CATALOG_MYSQL !== '1' }, async t => {
  const { request, adminA, adminB } = await catalogFixture(t);
  const proveedor = { rut: '6-K', razonSocial: 'Proveedor de prueba' };

  await t.test('la dirección admite 200 caracteres Unicode, no 201', async sub => {
    const alta = await request('POST', 'proveedores', proveedor, adminA);
    assert.equal(alta.status, 201);
    const { id } = alta.body.data;
    const patch = body => request('PATCH', `proveedores/${id}`, body, adminA);
    // Libera la clave de prueba sin eliminar el proveedor de la base desechable.
    sub.after(async () => assert.equal((await patch({ rut: '12345678-5' })).status, 200));
    const direccion = '📍' + 'a'.repeat(199);
    assert.equal((await patch({ direccion })).status, 200);
    assert.equal((await patch({ direccion: direccion + 'A' })).status, 400);
    const lista = await request('GET', 'proveedores', undefined, adminA);
    assert.equal(lista.status, 200);
    assert.equal(lista.body.data.find(row => row.id === id).direccion, direccion);
  });

  await t.test('las altas concurrentes respetan la clave única por empresa', async () => {
    const producto = { codigo: 'VER-T2', nombre: 'Producto de prueba', categoriaId: null,
      unidad: 'UN', costoPromedio: 1, precioVenta: 2, stockMinimo: 0, controlaVencimiento: false };
    for (const [ruta, clave, body] of [['proveedores', 'rut', proveedor], ['productos', 'codigo', producto]]) {
      const post = token => request('POST', ruta, body, token);
      const altas = await Promise.all([post(adminA), post(adminA)]);
      assert.deepEqual(altas.map(r => r.status).sort((a, b) => a - b), [201, 409], ruta);
      assert.equal((await post(adminB)).status, 201, ruta);
      for (const token of [adminA, adminB]) {
        const lista = await request('GET', ruta, undefined, token);
        assert.equal(lista.status, 200);
        assert.equal(lista.body.data.filter(row => row[clave] === body[clave]).length, 1, ruta);
      }
    }
  });
});
