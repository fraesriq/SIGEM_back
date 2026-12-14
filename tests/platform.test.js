const { after, test } = require('node:test');
const assert = require('node:assert/strict');
const { createHash, randomBytes } = require('node:crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const secret = randomBytes(32).toString('hex');
process.env.NODE_ENV = 'test';
process.env.APPLICATION_CLIENT_STORE = 'env';
process.env.JWT_SECRET = randomBytes(32).toString('hex');
process.env.APPLICATION_JWT_SECRET = randomBytes(32).toString('hex');
process.env.APPLICATION_CLIENTS = JSON.stringify({ portal: createHash('sha256').update(secret).digest('hex') });
const users = require('../src/modules/users/users.repository');
const server = require('../src/app').listen(0, '127.0.0.1');
after(() => new Promise(resolve => server.close(resolve)));

async function post(path, body, headers = {}) {
  if (!server.listening) await require('node:events').once(server, 'listening');
  return fetch(`http://127.0.0.1:${server.address().port}${path}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body)
  });
}

const basic = value => ({ Authorization: `Basic ${Buffer.from(`portal:${value}`).toString('base64')}` });
const grant = { grant_type: 'client_credentials' };

function mockUsuario(t, overrides = {}) {
  const password = 'demo1234';
  const usuario = {
    id: 42, empresaId: 1, nombre: 'Ana Admin', email: 'admin@minimarket.cl', activo: 1, bloqueado: 0,
    rolId: 1, rol: 'ADMIN', rolNombre: 'Administrador', empresa: 'Minimarket Don Lucho',
    passwordHash: bcrypt.hashSync(password, 4), ...overrides
  };
  const calls = { bitacora: [], exitoso: 0, fallido: 0 };
  t.mock.method(users, 'findByEmailWithPassword', async email => email === usuario.email ? usuario : null);
  t.mock.method(users, 'findById', async id => id === usuario.id ? usuario : null);
  t.mock.method(users, 'findPermisos', async () => ['ventas:ver', 'usuarios:crear']);
  t.mock.method(users, 'getParametroEntero', async (e, k, fallback) => fallback);
  t.mock.method(users, 'registrarLoginExitoso', async () => { calls.exitoso += 1; });
  t.mock.method(users, 'registrarIntentoFallido', async () => { calls.fallido += 1; return false; });
  t.mock.method(users, 'registrarBitacora', async entry => { calls.bitacora.push(entry.accion); });
  return { usuario, password, calls };
}

test('only a registered platform may request a token; register still requires it', async () => {
  assert.equal((await post('/oauth/token', grant, basic('incorrect'))).status, 401);
  assert.equal((await post('/oauth/token', { ...grant, scope: 'admin' }, basic(secret))).status, 400);
  assert.equal((await post('/api/auth/register', {})).status, 401);
});

test('login against usuario returns the shape the front expects', async t => {
  const { usuario, password, calls } = mockUsuario(t);
  const fail = await post('/api/auth/login', { email: usuario.email, password: 'otra-clave' });
  assert.equal(fail.status, 401);
  assert.equal(calls.fallido, 1);

  const res = await post('/api/auth/login', { email: usuario.email, password });
  assert.equal(res.status, 200);
  const { data } = await res.json();
  assert.deepEqual(data.user, {
    id: 42, nombre: 'Ana Admin', email: usuario.email, rol: 'ADMIN', rolNombre: 'Administrador',
    empresa: 'Minimarket Don Lucho', permisos: ['ventas:ver', 'usuarios:crear']
  });
  const claims = jwt.verify(data.token, process.env.JWT_SECRET);
  assert.equal(claims.id, 42);
  assert.equal(claims.empresaId, 1);
  const wrongCredential = await post('/api/auth/register', {}, {
    'X-Application-Token': data.token
  });
  assert.equal(wrongCredential.status, 401);
  assert.deepEqual(await wrongCredential.json(), {
    success: false, message: 'Token de aplicación inválido o ausente'
  });
  assert.equal(calls.exitoso, 1);
  assert.deepEqual(calls.bitacora, ['LOGIN_FALLIDO', 'LOGIN']);

  const base = `http://127.0.0.1:${server.address().port}`;
  const profile = await fetch(`${base}/api/users/me`, { headers: { Authorization: `Bearer ${data.token}` } });
  assert.equal(profile.status, 200);
  assert.equal((await profile.json()).data.id, 42);
  assert.equal((await post('/api/auth/logout', {}, { Authorization: `Bearer ${data.token}` })).status, 200);
});

test('inactive or blocked users cannot log in', async t => {
  const { usuario, password } = mockUsuario(t, { activo: 0 });
  assert.equal((await post('/api/auth/login', { email: usuario.email, password })).status, 403);
  usuario.activo = 1;
  usuario.bloqueado = 1;
  assert.equal((await post('/api/auth/login', { email: usuario.email, password })).status, 423);
  assert.equal((await post('/api/auth/login', { email: 'nadie@minimarket.cl', password })).status, 401);
});

test('an application token is not a user session', async () => {
  const base = `http://127.0.0.1:${server.address().port}`;
  const issued = await fetch(`${base}/oauth/token`, {
    method: 'POST', headers: basic(secret), body: new URLSearchParams(grant)
  });
  const { access_token } = await issued.json();
  const products = await fetch(`${base}/api/products`, { headers: { Authorization: `Bearer ${access_token}` } });
  assert.equal(products.status, 401);
});
