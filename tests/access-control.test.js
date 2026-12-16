const { before, after, test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { randomBytes } = require('node:crypto');
const jwt = require('jsonwebtoken');

process.env.NODE_ENV = 'test';
process.env.APPLICATION_CLIENT_STORE = 'env';
process.env.APPLICATION_CLIENTS = '{}';
process.env.JWT_SECRET = randomBytes(32).toString('hex');
process.env.APPLICATION_JWT_SECRET = randomBytes(32).toString('hex');
const pool = require('../src/config/database');
const users = require('../src/modules/users/users.repository');
const app = require('../src/app');
let server;
before(async () => {
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
});
after(() => new Promise(resolve => server.close(resolve)));

const roles = {
  ADMIN: ['ventas', 'compras', 'inventario', 'documentos', 'usuarios'],
  ADMINISTRATIVO: ['ventas', 'compras', 'inventario', 'documentos'],
  BODEGA: ['compras', 'inventario'],
  VENTAS: ['ventas', 'inventario'],
  CONTADOR: ['ventas', 'compras', 'inventario', 'documentos']
};
const campos = {
  ventas: ['ventasHoy', 'ventasAyer', 'margenMes', 'margenPct', 'porCobrar', 'porCobrarVencido', 'ventasSemana', 'ventasPeriodo', 'margenPeriodo', 'margenPctPeriodo'],
  compras: ['comprasMes', 'porPagar', 'comprasPeriodo'],
  inventario: ['bajoMinimo', 'sobrestock', 'lotesProximos', 'lotesVencidos'],
  documentos: ['rcvConciliados', 'rcvTotal', 'periodoRcv']
};

function fixture(t, rol = 'ADMIN', empresaId = 17) {
  const usuario = { id: 31, empresaId, rol, rolId: Object.keys(roles).indexOf(rol) + 1, activo: 1 };
  const token = jwt.sign({ ...usuario }, process.env.JWT_SECRET);
  const lookup = t.mock.method(users, 'findById', async (id, empresa) =>
    id === usuario.id && empresa === usuario.empresaId ? { ...usuario, passwordHash: 'no-publicar' } : null);
  const list = t.mock.method(users, 'findAll', async empresa => [{ empresaId: empresa }]);
  const queries = t.mock.method(pool, 'execute', async (sql, params) => {
    if (sql.includes('FROM rol r')) return [roles[params[0]].map(modulo => ({ permiso: `${modulo}:ver` }))];
    if (sql.includes('FROM rol_permiso rp')) {
      assert.equal(params[0], usuario.rolId);
      return [roles[usuario.rol].map(modulo => ({ permiso: `${modulo}:ver` }))];
    }
    if (sql.includes('SELECT e.razon_social')) {
      assert.deepEqual(params, ['dias_alerta_vencimiento', empresaId]);
      return [[{ diasAlertaVencimiento: '7' }]];
    }
    if (sql.includes("'STOCK_MINIMO' AS tipo")) {
      assert.deepEqual(params.slice(0, 2), [empresaId, empresaId]);
      return [Array.from({ length: empresaId }, (_, id) => ({ id, tipo: 'STOCK_MINIMO' }))];
    }
    if (sql.includes('FROM products')) return [[]];
    assert.match(sql, /empresa_id\s*=\s*\?/);
    assert.equal(params[sql.includes('FROM cuenta_por_cobrar cc') ? 1 : 0], empresaId);
    return [[{ total: empresaId, bajo: empresaId, periodo: '2026-01' }]];
  });
  return { usuario, token, lookup, list, queries };
}

async function request(path, token, method = 'GET') {
  const res = await fetch(`http://127.0.0.1:${server.address().port}/api${path}`, {
    method, headers: { Authorization: `Bearer ${token}` }
  });
  return { status: res.status, body: await res.json() };
}
const rechazo = (status, message) => ({ status, body: { success: false, error: { message } } });
const sesionInvalida = rechazo(401, 'La sesión no es válida; vuelve a iniciar sesión');

for (const [rol, modulos] of Object.entries(roles)) {
  test(`${rol}: el panel solo entrega los indicadores permitidos de su empresa`, async t => {
    const { token, usuario } = fixture(t, rol, rol === 'BODEGA' ? 29 : 17);
    const { status, body } = await request('/dashboard?empresaId=99', token);
    assert.equal(status, 200);
    assert.deepEqual(Object.keys(body.data).sort(), ['periodo', ...modulos.flatMap(m => campos[m] || [])].sort());
    assert.equal(body.data.bajoMinimo, usuario.empresaId);
    if (modulos.includes('ventas')) assert.equal(body.data.ventasSemana.length, 7);
  });
}

test('un cambio de rol se aplica al mismo token; /me no requiere usuarios:ver', async t => {
  const { usuario, token, lookup, list } = fixture(t);
  assert.deepEqual(await request('/users?empresaId=29', token), {
    status: 200, body: { success: true, data: [{ empresaId: 17 }] }
  });
  usuario.rol = 'BODEGA';
  usuario.rolId = Object.keys(roles).indexOf(usuario.rol) + 1;
  for (const path of ['/users', '/usuarios']) {
    assert.deepEqual(await request(path, token), rechazo(403, 'No tienes permiso para esta acción'));
  }
  assert.equal(list.mock.callCount(), 1);
  const prev = lookup.mock.callCount();
  assert.deepEqual(await request('/users/me', token), { status: 200, body: { success: true, data: usuario } });
  assert.equal(lookup.mock.callCount(), prev + 1);
  assert.equal('ventasSemana' in (await request('/dashboard', token)).body.data, false);
});

for (const cambio of [{ activo: 0 }, { empresaId: 29 }]) {
  test(`el token anterior no sirve después de ${Object.keys(cambio)[0]}`, async t => {
    const { usuario, token, list, queries } = fixture(t);
    Object.assign(usuario, cambio);
    for (const path of ['/dashboard', '/users/me', '/users', '/usuarios']) {
      assert.deepEqual(await request(path, token), sesionInvalida);
    }
    assert.equal(list.mock.callCount(), 0);
    assert.equal(queries.mock.callCount(), 0);
  });
}

test('ninguna operación de productos globales llega a persistencia', async t => {
  const { token, queries } = fixture(t);
  for (const [method, path] of [
    ['GET', '/products'], ['GET', '/products/1'], ['POST', '/products'],
    ['PUT', '/products/1'], ['DELETE', '/products/1']
  ]) {
    assert.deepEqual(await request(path, token, method), rechazo(403, 'El catálogo global no está disponible'));
  }
  assert.equal(queries.mock.callCount(), 0);
});
