const test = require('node:test');
const assert = require('node:assert/strict');
const { catalogFixture } = require('../test-support/disposable-mysql');

test('el perfil efectivo conserva el contrato de login sin alterar el perfil por defecto',
  { skip: process.env.T2_CATALOG_MYSQL !== '1' }, async t => {
    const { request, requestRaw } = await catalogFixture(t);
    const login = await request('POST', 'auth/login', { email: 'sales@example.test', password: 'Catalog-fixture-42' });
    assert.equal(login.status, 200);
    const { token, user } = login.body.data;
    const plain = await request('GET', 'users/me', undefined, token);
    assert.equal(plain.status, 200);
    assert.equal('permisos' in plain.body.data, false);
    const effective = await requestRaw('GET', 'users/me?permisos=1', undefined, token);
    assert.equal(effective.status, 200);
    const { data } = await effective.json();
    assert.deepEqual(data.permisos, user.permisos);
    for (const key of Object.keys(user)) assert.deepEqual(data[key], user[key]);
    assert.equal(effective.headers.get('cache-control'), 'no-store');
  });

test('dos sesiones del mismo rol observan la revocación y la restitución confirmadas',
  { skip: process.env.T2_CATALOG_MYSQL !== '1' }, async t => {
    const { db, query, request, adminA, adminB } = await catalogFixture(t);
    const sesiones = [adminA, adminB];
    const permiso = 'usuarios:ver';
    const [grant] = await query(`SELECT rp.rol_id, rp.permiso_id FROM rol_permiso rp
      JOIN rol r ON r.id=rp.rol_id JOIN permiso p ON p.id=rp.permiso_id
      WHERE r.codigo='ADMIN' AND p.modulo='usuarios' AND p.accion='ver'`);
    const ids = [grant.rol_id, grant.permiso_id];
    for (const token of sesiones) assert.equal((await request('GET', 'users', undefined, token)).status, 200);

    for (const vigente of [false, true]) {
      await db.beginTransaction();
      const cambio = await query(vigente
        ? 'INSERT INTO rol_permiso(rol_id,permiso_id) VALUES (?,?)'
        : 'DELETE FROM rol_permiso WHERE rol_id=? AND permiso_id=?', ids);
      assert.equal(cambio.affectedRows, 1);
      await db.commit();
      const confirmado = process.hrtime.bigint();
      for (const [i, token] of sesiones.entries()) {
        const inicio = process.hrtime.bigint();
        const respuesta = await request('GET', 'users', undefined, token);
        t.diagnostic(`vigente=${vigente} sesión=${i+1} commit_ns=${confirmado} inicio_ns=${inicio} HTTP=${respuesta.status}`);
        assert.ok(inicio > confirmado);
        assert.equal(respuesta.status, vigente ? 200 : 403);
        if (vigente) {
          assert.ok(respuesta.body.data.length > 0);
          assert.ok(respuesta.body.data.every(u => u.empresaId === i + 1));
        } else {
          assert.deepEqual(respuesta.body, { success: false, error: { message: 'No tienes permiso para esta acción' } });
        }
        const perfil = await request('GET', 'users/me?permisos=1', undefined, token);
        assert.equal(perfil.status, 200);
        assert.equal(perfil.body.data.permisos.includes(permiso), vigente);
      }
    }
  });
