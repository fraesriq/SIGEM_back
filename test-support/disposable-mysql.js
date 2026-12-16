const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { randomBytes, randomUUID } = require('node:crypto');
const { once } = require('node:events');
const mysql = require('mysql2/promise');


// Newly created random schema on an explicitly selected disposable loopback instance only.
async function openFixture(t) {
  const password = process.env.T1_DB_PASSWORD;
  assert.ok(password && process.env.T1_DB_USER, 'Explicit disposable MySQL credentials required');
  const schema = `sigem_fixture_${randomUUID().replaceAll('-', '')}`;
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
  // Each sequential fixture has its own application modules, pool and schema.
  // Node runs test files in separate processes; never replace application modules outside this helper.
  const source = join(__dirname, '../src') + '/';
  for (const file of Object.keys(require.cache)) if (file.startsWith(source)) delete require.cache[file];
  pool = require('../src/config/database');
  server = require('../src/app').listen(0, '127.0.0.1');
  await once(server, 'listening');
  const requestRaw = (method, path, body, token) =>
    fetch(`http://127.0.0.1:${server.address().port}/api/${path}`, {
      method, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
      body: JSON.stringify(body)
    });
  const request = async (method, path, body, token) => {
    const res = await requestRaw(method, path, body, token);
    return { status: res.status, body: await res.json() };
  };
  return { db, query, request, requestRaw };
}

module.exports = { openFixture };

// T2 uses the same business schema and identity rules as T1, after migration 003.
async function catalogFixture(t) {
  const fixture = await openFixture(t);
  const { db, query, request } = fixture;
  for (const file of ['001_create_users_and_products.sql', '002_platform_clients.sql', '003_usuario_email_global.sql', '004_compra_directa.sql']) {
    const migration = readFileSync(join(__dirname, '../database/migrations', file), 'utf8');
    for (const sql of migration.split(';').filter(s => s.trim())) await db.query(sql);
  }
  await query("INSERT INTO empresa(id,rut,razon_social) VALUES (1,'1-1','Alpha'),(2,'2-2','Beta')");
  const seed = readFileSync(join(__dirname, '../database/seeds/001_seed_sigem_pyme.sql'), 'utf8');
  for (const [sql] of seed.matchAll(/^INSERT IGNORE INTO (?:rol_permiso|rol|permiso)\b[^;]+;/gm)) await db.query(sql);
  const password = 'Catalog-fixture-42';
  const hash = await require('bcryptjs').hash(password, 4);
  const tokens = {};
  for (const [key, company, role] of [['adminA',1,'ADMIN'],['adminB',2,'ADMIN'],['sales',1,'VENTAS']]) {
    const email = `${key}@example.test`;
    await query('INSERT INTO usuario(empresa_id,rol_id,nombre,email,password_hash) SELECT ?,id,?,?,? FROM rol WHERE codigo=?', [company, key, email, hash, role]);
    const response = await request('POST', 'auth/login', {email,password});
    assert.equal(response.status, 200);
    tokens[key] = response.body.data.token;
  }
  return { ...fixture, ...tokens };
}
module.exports.catalogFixture = catalogFixture;
