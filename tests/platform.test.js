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
test('only a registered platform may request a token for user authentication', async () => {
  assert.equal((await post('/oauth/token', grant, basic('incorrect'))).status, 401);
  assert.equal((await post('/oauth/token', { ...grant, scope: 'admin' }, basic(secret))).status, 400);
  for (const action of ['login', 'register']) {
    assert.equal((await post(`/api/auth/${action}`, {})).status, 401);
  }
});

test('platform authorizes login but cannot replace the user or their password', async t => {
  const base = `http://127.0.0.1:${server.address().port}`;
  const issued = await fetch(`${base}/oauth/token`, {
    method: 'POST', headers: basic(secret), body: new URLSearchParams(grant)
  });
  assert.equal(issued.status, 200);
  const { access_token, expires_in, scope } = await issued.json();
  assert.equal(expires_in, 900);
  assert.equal(scope, 'auth:access');
  const headers = { 'X-Application-Token': access_token };
  const body = { email: 'user@example.org', password: 'valid-user-password' };
  t.mock.method(users, 'findByEmail', async () => ({ id: 42, email: body.email, passwordHash: bcrypt.hashSync(body.password, 4) }));
  assert.equal((await post('/api/auth/login', { ...body, password: 'not-the-password' }, headers)).status, 401);
  const login = await post('/api/auth/login', body, headers);
  assert.equal(login.status, 200);
  const { data } = await login.json();
  assert.equal(jwt.verify(data.token, process.env.JWT_SECRET).id, 42);
  t.mock.method(users, 'findById', async id => id === 42 ? { id, email: body.email } : null);
  const profile = await fetch(`${base}/api/users/me`, { headers: { Authorization: `Bearer ${data.token}` } });
  assert.equal(profile.status, 200);
  assert.equal((await profile.json()).data.id, 42);
  assert.equal((await post('/api/auth/login', body, { 'X-Application-Token': data.token })).status, 401);
  const products = await fetch(`http://127.0.0.1:${server.address().port}/api/products`, {
    headers: { Authorization: `Bearer ${access_token}` }
  });
  assert.equal(products.status, 401);
});
