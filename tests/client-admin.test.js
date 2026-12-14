const { test } = require('node:test');
const assert = require('node:assert/strict');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const { randomBytes, createHash } = require('node:crypto');
const { readFile } = require('node:fs/promises');
const path = require('node:path');
const mysql = require('mysql2/promise');
const root = path.join(__dirname, '..');
const run = promisify(execFile);
const port = process.env.SIGEM_TEST_MYSQL_PORT;

for (const flag of ['--help', '-h']) {
  // Invalid configuration makes it observable if argument handling reaches the store.
  const options = { cwd: root, env: { ...process.env, APPLICATION_CLIENT_STORE: 'invalid' } };
  test(`${flag} alone documents the lifecycle without connecting`, async () => {
    const { stdout, stderr } = await run(process.execPath, ['bin/client.js', flag], options);
    assert.equal(stderr, '');
    for (const cmd of ['create', 'list', 'rotate', 'revoke-secret', 'suspend', 'activate', 'revoke', 'grant-scope', 'revoke-scope']) {
      assert.match(stdout, new RegExp(cmd));
    }
  });
  test(`${flag} mixed with other arguments is a usage error`, async () => {
    for (const args of [[flag, 'revoke', 'client-id'], [flag, 'rotate']]) {
      await assert.rejects(run(process.execPath, ['bin/client.js', ...args], options), {
        code: 1, stdout: '', stderr: /^npm run client -- <comando>/
      });
    }
  });
}

test('MySQL administration controls platform access and audits committed changes', { skip: !port }, async t => {
  // Opt-in disposable loopback server only. Never use a configured application database.
  const name = 'sigem_test_' + randomBytes(10).toString('hex');
  const db = await mysql.createConnection({ host: '127.0.0.1', port: Number(port), user: 'root', password: '', multipleStatements: true });
  await db.query(`CREATE DATABASE ${name}`);
  t.after(async () => { await db.query(`DROP DATABASE ${name}`); await db.end(); });
  await db.changeUser({ database: name });
  Object.assign(process.env, {
    DB_NAME: name, DB_PORT: port, DB_HOST: '127.0.0.1', DB_USER: 'root', DB_PASSWORD: '',
    JWT_SECRET: randomBytes(32).toString('hex'), APPLICATION_JWT_SECRET: randomBytes(32).toString('hex'),
    APPLICATION_CLIENT_STORE: 'mysql', APPLICATION_CLIENTS: JSON.stringify({ legacy: createHash('sha256').update('legacy').digest('hex') })
  });
  await db.query(await readFile(path.join(root, 'database/migrations/002_platform_clients.sql'), 'utf8'));
  const server = require('../src/app').listen(0, '127.0.0.1');
  await require('node:events').once(server, 'listening');
  t.after(async () => { await new Promise(resolve => server.close(resolve)); await require('../src/config/database').end(); });
  const cli = async (...args) => (await run(process.execPath, ['bin/client.js', ...args], { cwd: root })).stdout;
  const fields = text => Object.fromEntries(text.trim().split('\n').map(line => line.split('=')));
  const post = (url, headers, body) => fetch(`http://127.0.0.1:${server.address().port}${url}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body)
  });
  const token = (id, secret) => post('/oauth/token', { Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString('base64')}` }, { grant_type: 'client_credentials' });
  // Observation table in the disposable schema: no public request may create an account.
  await db.query('CREATE TABLE usuario (id INT PRIMARY KEY, email VARCHAR(255))');
  const registration = { name: 'Test Account', email: 'account@example.test', password: randomBytes(16).toString('hex') };
  const checkRegistration = async (tok, platformAccepted) => {
    const res = await post('/api/auth/register', tok ? { 'X-Application-Token': tok } : {}, registration);
    assert.equal(res.status, platformAccepted ? 403 : 401);
    assert.deepEqual(await res.json(), platformAccepted
      ? { success: false, error: { message: 'El registro público no está disponible' } }
      : { success: false, message: 'Token de aplicación inválido o ausente' });
    const [[{ total }]] = await db.query('SELECT COUNT(*) AS total FROM usuario');
    assert.equal(total, 0);
  };
  const { client_id: id, client_secret: first, secret_id: sid } = fields(await cli('create', 'Portal', 'auth:access'));
  const issued = await token(id, first);
  assert.equal(issued.status, 200);
  const jwt = (await issued.json()).access_token;
  await checkRegistration(null, false);
  await checkRegistration(jwt, true);
  assert.equal((await token('legacy', 'legacy')).status, 401);
  await assert.rejects(cli('create', 'Portal', 'unsupported'));
  const rotations = await Promise.allSettled([cli('rotate', id), cli('rotate', id)]);
  assert.equal(rotations.filter(x => x.status === 'fulfilled').length, 1);
  const snapshot = async () => {
    const rows = [];
    for (const table of ['platform_clients', 'platform_client_scopes', 'platform_secrets', 'platform_audit']) {
      rows.push((await db.query(`SELECT * FROM ${table} ORDER BY 1, 2`))[0]);
    }
    return createHash('sha256').update(JSON.stringify(rows)).digest('hex');
  };
  for (const [args, message] of [
    [['rotate', id], 'La rotación requiere un cliente activo con menos de dos secretos activos.'],
    [['revoke-secret', id, '789'], 'Secreto activo no encontrado.']
  ]) {
    const before = await snapshot();
    await assert.rejects(cli(...args), { code: 1, stderr: `${message}\n` });
    assert.equal(await snapshot(), before);
  }
  const second = fields(rotations.find(x => x.status === 'fulfilled').value).client_secret;
  assert.equal((await token(id, first)).status, 200);
  assert.equal((await token(id, second)).status, 200);
  assert.ok(!(await cli('list')).includes(second));
  await cli('revoke-secret', id, sid);
  assert.equal((await token(id, first)).status, 401);
  await cli('suspend', id);
  await checkRegistration(jwt, false);
  await cli('activate', id);
  assert.equal((await token(id, second)).status, 200);
  await cli('revoke-scope', id, 'auth:access');
  await checkRegistration(jwt, false);
  assert.notEqual((await token(id, second)).status, 200);
  await cli('grant-scope', id, 'auth:access');
  await checkRegistration(jwt, true);
  await cli('revoke', id);
  await assert.rejects(cli('activate', id));
  await checkRegistration(jwt, false);
  const [events] = await db.query('SELECT action FROM platform_audit ORDER BY id');
  assert.deepEqual(events.map(row => row.action), ['create', 'rotate', 'revoke-secret', 'suspend', 'activate', 'revoke-scope', 'grant-scope', 'revoke']);
  const [secrets] = await db.query('SELECT digest FROM platform_secrets ORDER BY id');
  assert.deepEqual(secrets.map(s => s.digest), [first, second].map(s => createHash('sha256').update(s).digest()));
  for (const name of ['-h', '--help']) {
    const created = fields(await cli('create', name, 'auth:access'));
    const [[stored]] = await db.execute('SELECT name FROM platform_clients WHERE id=?', [created.client_id]);
    assert.equal(stored.name, name);
    assert.equal((await token(created.client_id, created.client_secret)).status, 200);
  }
});
