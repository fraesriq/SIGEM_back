const help = `npm run client -- <comando>
  create <nombre> auth:access
  list
  rotate <client-id>
  revoke-secret <client-id> <secret-id>
  suspend|activate|revoke <client-id>
  grant-scope|revoke-scope <client-id> auth:access`;

async function main([action, ...args]) {
  const isHelp = value => value === '--help' || value === '-h';
  if (isHelp(action) && args.length === 0) return console.log(help);
  const arity = new Map([['create', 2], ['list', 0], ['rotate', 1], ['revoke-secret', 2],
    ['suspend', 1], ['activate', 1], ['revoke', 1], ['grant-scope', 2], ['revoke-scope', 2]]);
  if (arity.get(action) !== args.length ||
      (action === 'create' && (!args[0].trim() || args[0].length > 120)) ||
      (['create', 'grant-scope', 'revoke-scope'].includes(action) && args[1] !== 'auth:access') ||
      (action === 'revoke-secret' && !/^[1-9]\d{0,9}$/.test(args[1]))) {
    console.error(help);
    process.exitCode = 1;
    return;
  }
  const { applications } = require('../src/config/env');
  if (applications.store !== 'mysql') throw new Error('La CLI requiere APPLICATION_CLIENT_STORE=mysql.');
  const pool = require('../src/config/database');
  const store = require('../src/modules/auth/client-store');
  try {
    if (action === 'list') return console.table(await store.list());
    const result = await store.mutate(action, args);
    if (result) for (const [key, value] of Object.entries(result)) console.log(`${key}=${value}`);
  } catch (error) {
    if (error instanceof store.ClientError) throw error;
    throw new Error(`Falló la operación MySQL (${error.code || 'error'}).`);
  } finally {
    await pool.end();
  }
}

main(process.argv.slice(2)).catch(error => { console.error(error.message); process.exitCode = 1; });
