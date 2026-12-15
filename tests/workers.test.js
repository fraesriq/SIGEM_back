const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { randomBytes, randomUUID } = require('node:crypto');
const { once } = require('node:events');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

// No configurable host, dump, schema, or SQL batch. Never load a .env file.
test('worker administration on the disposable loopback MySQL daemon', {
  skip: process.env.T1_WORKERS_MYSQL !== '1'
}, async t => {
  const password = process.env.T1_DB_PASSWORD;
  assert.ok(password && process.env.T1_DB_USER, 'Explicit disposable MySQL credentials required');
  const schema = `t1_workers_${randomUUID().replaceAll('-', '')}`;
  const port = Number(process.env.T1_DB_PORT);
  assert.ok(Number.isInteger(port) && port > 0 && port <= 65535, 'Explicit disposable MySQL port required');
  const config = { host: '127.0.0.1', port, user: process.env.T1_DB_USER, password };
  const db = await mysql.createConnection(config);
  let created = false;
  let server, pool;
  t.after(async () => {
    try {
      if (server) await new Promise(resolve => server.close(resolve));
      if (pool) await pool.end();
    } finally {
      try {
        if (created) await db.query(`DROP DATABASE \`${schema}\``);
      } finally { await db.end(); }
    }
  });
  await db.query(`CREATE DATABASE \`${schema}\``);
  created = true;
  await db.query(`USE \`${schema}\``);
  const query = async (sql, args = []) => (await db.execute(sql, args))[0];
  assert.equal((await query('SELECT DATABASE() AS db'))[0].db, schema);
  const dump = readFileSync(join(__dirname, '../../SIGEM-Pyme_schema.sql'), 'utf8');
  // The dump is alphabetical, not in dependency order. Import only unqualified structural DDL.
  await db.query('SET SESSION FOREIGN_KEY_CHECKS=0');
  try {
    for (const [ddl] of dump.matchAll(/^CREATE TABLE `[a-z_]+` \(\r?\n[\s\S]*?^\) ENGINE=InnoDB[^;\n]*;/gm)) {
      await db.query(ddl);
    }
  } finally {
    await db.query('SET SESSION FOREIGN_KEY_CHECKS=1');
  }
  await db.query('SET NAMES utf8mb4 COLLATE utf8mb4_0900_ai_ci');
  const views = [...dump.matchAll(/^\/\*!50001 CREATE ALGORITHM=UNDEFINED \*\/\r?\n\/\*!50013 DEFINER=`root`@`%` SQL SECURITY DEFINER \*\/\r?\n\/\*!50001 VIEW `([a-z_]+)` AS select [^;\n]+ \*\/;/gm)];
  assert.deepEqual(views.map(v => v[1]).sort(), ['v_conciliacion_rcv', 'v_margen_venta', 'v_resumen_cuentas', 'v_stock_total']);
  for (const [ddl] of views) {
    await db.query(ddl.replace('DEFINER=`root`@`%`', 'DEFINER=CURRENT_USER'));
  }
  Object.assign(process.env, {
    NODE_ENV: 'test', DB_HOST: config.host, DB_PORT: String(config.port),
    DB_USER: config.user, DB_PASSWORD: password, DB_NAME: schema,
    JWT_SECRET: randomBytes(32).toString('hex'), APPLICATION_JWT_SECRET: randomBytes(32).toString('hex'),
    APPLICATION_CLIENT_STORE: 'env', APPLICATION_CLIENTS: '{}'
  });
  t.mock.method(require('dotenv'), 'config', () => ({}));
  pool = require('../src/config/database');
  server = require('../src/app').listen(0, '127.0.0.1');
  await once(server, 'listening');
  const request = async (method, path, body, token) => {
    const res = await fetch(`http://127.0.0.1:${server.address().port}/api/${path}`, {
      method, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
      body: JSON.stringify(body)
    });
    return { status: res.status, body: await res.json() };
  };
  await query("INSERT INTO empresa (id,rut,razon_social) VALUES (1,'1-1','Alpha'),(2,'2-2','Beta')");
  await query("INSERT INTO rol (id,codigo,nombre) VALUES (1,'ADMIN','Admin'),(2,'BODEGA','Bodega'),(3,'EXTRA','Extra')");
  await query("INSERT INTO permiso (id,modulo,accion) VALUES (1,'usuarios','ver'),(2,'usuarios','crear'),(3,'usuarios','editar'),(4,'usuarios','eliminar')");
  await query("INSERT INTO permiso (id,modulo,accion) VALUES (5,'inventario','ver'),(6,'ventas','ver')");
  await query('INSERT INTO rol_permiso VALUES (1,1),(1,2),(1,3),(1,4),(1,6),(2,3),(2,5)');
  await query("INSERT INTO producto (empresa_id,codigo,nombre) VALUES (1,'P1','Producto de prueba')");
  const workerPassword = 'Synthetic-worker-42';
  const hash = await bcrypt.hash(workerPassword, 4);
  for (const [id, tenant, email, role] of [
    [1, 1, 'a@example.test', 1], [2, 2, 'b@example.test', 1],
    [3, 1, 'amb@example.test', 2], [4, 2, 'amb@example.test', 2], [5, 1, 'edit@example.test', 2]
  ]) await query('INSERT INTO usuario (id,empresa_id,rol_id,nombre,email,password_hash) VALUES (?,?,?,?,?,?)',
    [id, tenant, role, 'Fixture', email, hash]);
  const login = email => request('POST', 'auth/login', { email, password: workerPassword });
  const token = async email => {
    const result = await login(email);
    assert.equal(result.status, 200);
    return result.body.data.token;
  };
  const a = await token('a@example.test'), b = await token('b@example.test'), editor = await token('edit@example.test');
  const create = (who, email, extra) => request('POST', 'usuarios', {
    nombre: 'Worker', rol: 'BODEGA', email, password: workerPassword, ...extra
  }, who);
  const edit = (who, id, body) => request('PATCH', `usuarios/${id}`, body, who);
  const migrate = () => db.query(readFileSync(join(__dirname, '../database/migrations/003_usuario_email_global.sql'), 'utf8'));

  await t.test('ambiguous login rejects both identities without attributing an attempt', async () => {
    assert.deepEqual(await login('amb@example.test'), await login('absent@example.test'));
    const rows = await query('SELECT ultimo_login,intentos_fallidos FROM usuario WHERE id IN (3,4)');
    assert.deepEqual(rows, Array(2).fill({ ultimo_login: null, intentos_fallidos: 0 }));
    assert.equal((await query('SELECT id FROM bitacora_auditoria WHERE usuario_id IN (3,4)')).length, 0);
  });
  await t.test('migration refuses duplicates without altering either account', async () => {
    await assert.rejects(async () => migrate(), { code: 'ER_DUP_ENTRY' });
    assert.equal((await query("SELECT id FROM usuario WHERE email='amb@example.test'")).length, 2);
  });
  // Separate the synthetic identities solely to exercise the clean migration path.
  await query("UPDATE usuario SET email='other@example.test' WHERE id=4");
  await t.test('migration adds global uniqueness without replacing the tenant key', async () => {
    await migrate();
    const keys = await query(`SELECT GROUP_CONCAT(column_name ORDER BY seq_in_index) AS cols
      FROM information_schema.statistics WHERE table_schema=DATABASE() AND table_name='usuario' AND non_unique=0
      GROUP BY index_name`);
    for (const cols of ['empresa_id,email', 'email']) assert.ok(keys.some(k => k.cols === cols));
  });
  await t.test('authorized /productos reads the inventory view', async () => {
    const result = await request('GET', 'productos', undefined, editor);
    assert.equal(result.status, 200);
    assert.deepEqual(result.body.data.map(p => [p.codigo, p.stock]), [['P1', 0]]);
  });
  await t.test('/dashboard projects only the permitted sales or inventory fields', async () => {
    const sales = await request('GET', 'dashboard', undefined, a);
    assert.equal(sales.status, 200);
    assert.deepEqual(Object.keys(sales.body.data).sort(),
      ['ventasHoy', 'ventasAyer', 'margenMes', 'margenPct', 'porCobrar', 'porCobrarVencido', 'ventasSemana'].sort());
    const inventory = await request('GET', 'dashboard', undefined, editor);
    assert.equal(inventory.status, 200);
    assert.deepEqual(inventory.body.data, { bajoMinimo: 1, sobrestock: 0 });
  });
  await t.test('same- and cross-company duplicates return identical conflicts on create and edit', async () => {
    const outcomes = [
      await create(a, 'a@example.test'), await create(a, 'b@example.test'),
      await edit(a, 5, { email: 'a@example.test' }), await edit(a, 5, { email: 'b@example.test' })
    ];
    for (const result of outcomes) {
      assert.equal(result.status, 409);
      assert.deepEqual(result.body, outcomes[0].body);
      assert.doesNotMatch(JSON.stringify(result.body), /alpha|beta|example\.test/i);
    }
    assert.equal((await query('SELECT id FROM usuario')).length, 5);
    assert.equal((await query('SELECT email FROM usuario WHERE id=5'))[0].email, 'edit@example.test');
  });
  await t.test('simultaneous creates across tenants persist a single worker', async () => {
    const results = await Promise.all([a,b].map(who => create(who, 'race@example.test')));
    assert.deepEqual(results.map(r => r.status).sort(), [201,409]);
    const rows = await query("SELECT id FROM usuario WHERE email='race@example.test'");
    assert.deepEqual(rows, [results.find(r => r.status === 201).body.data]);
  });
  await t.test('authorized worker lifecycle is tenant scoped, hashed and audited by category', async () => {
    const email = 'new@example.test';
    const result = await create(a, email);
    assert.equal(result.status, 201);
    const { id } = result.body.data;
    assert.deepEqual(result.body.data, { id });
    const [row] = await query('SELECT password_hash,activo,empresa_id FROM usuario WHERE id=?', [id]);
    assert.equal(row.activo, 1);
    assert.equal(row.empresa_id, 1);
    assert.ok(await bcrypt.compare(workerPassword, row.password_hash));
    assert.equal((await login(email)).status, 200);
    const list = await request('GET', 'usuarios', undefined, b);
    assert.equal(list.status, 200);
    assert.ok(!list.body.data.some(u => u.id === id));
    assert.equal((await edit(b, id, { nombre: 'Foreign' })).status, 404);
    assert.equal((await edit(editor, id, { nombre: 'Denied', activo: false })).status, 403);
    assert.equal((await create(editor, 'denied@example.test')).status, 403);
    for (const body of [{ rol: 'EXTRA' }, { rol: 'ADMINISTRATIVO' }, { password: 'Rejected' }]) {
      assert.equal((await edit(a, id, body)).status, 400);
    }
    const [[unchanged]] = await db.execute(`SELECT nombre='Worker' AND email=? AND rol_id=2 AND activo=1
      AND password_hash=? AS unchanged FROM usuario WHERE id=?`, [email, row.password_hash, id]);
    assert.equal(unchanged.unchanged, 1);
    const update = await edit(a, id, { nombre: 'Updated', email: 'updated@example.test', rol: 'ADMIN', activo: false });
    assert.equal(update.status, 200);
    assert.deepEqual(update.body.data, { ok: true });
    const [edited] = await query('SELECT nombre,email,rol_id,activo,password_hash FROM usuario WHERE id=?', [id]);
    assert.deepEqual(edited, { nombre: 'Updated', email: 'updated@example.test', rol_id: 1, activo: 0, password_hash: row.password_hash });
    assert.equal((await login(edited.email)).status, 403);
    const events = await query(`SELECT accion,empresa_id,fecha,detalle FROM bitacora_auditoria
      WHERE entidad='usuario' AND entidad_id=? AND usuario_id=1 ORDER BY id`, [id]);
    assert.equal(events.length, 4);
    assert.equal(new Set(events.map(e => e.accion)).size, 4);
    assert.ok(events.every(e => e.empresa_id === 1 && e.fecha));
    assert.doesNotMatch(JSON.stringify(events), /password|Synthetic-worker|\$2[aby]\$/i);
  });
  await t.test('concurrent basic and role patches both persist on the same worker', async () => {
    const results = await Promise.all([edit(a, 3, { nombre: 'Concurrent' }), edit(a, 3, { rol: 'ADMIN' })]);
    for (const result of results) {
      assert.equal(result.status, 200);
      assert.deepEqual(result.body.data, { ok: true });
    }
    assert.deepEqual(await query('SELECT nombre,rol_id FROM usuario WHERE id=3'), [{ nombre: 'Concurrent', rol_id: 1 }]);
  });
  await t.test('audit failure rolls back creation and edits', async () => {
    await db.query(`CREATE TRIGGER reject_worker_event BEFORE INSERT ON bitacora_auditoria
      FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Synthetic audit failure'`);
    assert.equal((await create(a, 'rollback@example.test')).status, 500);
    assert.equal((await edit(a, 5, { nombre: 'Rollback', activo: false })).status, 500);
    assert.equal((await query("SELECT id FROM usuario WHERE email='rollback@example.test'")).length, 0);
    assert.deepEqual(await query('SELECT nombre,activo FROM usuario WHERE id=5'), [{ nombre: 'Fixture', activo: 1 }]);
  });
});
