const { createHash, randomBytes, randomUUID } = require('node:crypto');
const pool = require('../../config/database');
const scope = 'auth:access';

// Both issuance and use require a currently active client with the assigned scope.
async function permits(id, digest) {
  const [rows] = await pool.execute(
    `SELECT 1 FROM platform_clients c JOIN platform_client_scopes s ON s.client_id=c.id
     WHERE c.id=? AND c.status='active' AND s.scope=?` +
     (digest ? ' AND EXISTS (SELECT 1 FROM platform_secrets WHERE client_id=c.id AND active=1 AND digest=?)' : ''),
    digest ? [id, scope, digest] : [id, scope]);
  return rows.length > 0;
}

async function issueSecret(conn, id) {
  const secret = randomBytes(32).toString('hex');
  const digest = createHash('sha256').update(secret).digest();
  const [row] = await conn.execute('INSERT INTO platform_secrets (client_id,digest) VALUES (?,?)', [id, digest]);
  return { client_id: id, client_secret: secret, secret_id: row.insertId };
}

class ClientError extends Error {}

async function mutate(action, args) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    let id = args[0];
    let result;
    let details = {};
    if (action === 'create') {
      id = `client_${randomUUID()}`;
      await conn.execute('INSERT INTO platform_clients (id,name) VALUES (?,?)', [id, args[0]]);
      await conn.execute('INSERT INTO platform_client_scopes (client_id,scope) VALUES (?,?)', [id, scope]);
      result = await issueSecret(conn, id);
      details = { scopes: [scope], secret_id: result.secret_id };
    } else {
      // Every administrative writer locks the same parent row, including rotations.
      const [[client]] = await conn.execute('SELECT status FROM platform_clients WHERE id=? FOR UPDATE', [id]);
      if (!client) throw new ClientError('Cliente no encontrado.');
      const status = { suspend: 'suspended', activate: 'active', revoke: 'revoked' }[action];
      if (status && status === client.status) {
        await conn.commit();
        return;
      }
      if (client.status === 'revoked') throw new ClientError('El cliente está revocado.');
      if (status) {
        await conn.execute('UPDATE platform_clients SET status=? WHERE id=?', [status, id]);
        if (status === 'revoked') await conn.execute('UPDATE platform_secrets SET active=0 WHERE client_id=?', [id]);
      } else if (action === 'rotate') {
        const [[{ total }]] = await conn.execute('SELECT COUNT(*) AS total FROM platform_secrets WHERE client_id=? AND active=1', [id]);
        if (client.status !== 'active' || total >= 2) throw new ClientError('La rotación requiere un cliente activo con menos de dos secretos activos.');
        result = await issueSecret(conn, id);
        details = { secret_id: result.secret_id };
      } else if (action === 'revoke-secret') {
        const [row] = await conn.execute('UPDATE platform_secrets SET active=0 WHERE client_id=? AND id=? AND active=1', [id, args[1]]);
        if (!row.affectedRows) throw new ClientError('Secreto activo no encontrado.');
        details = { secret_id: Number(args[1]) };
      } else if (action === 'grant-scope' || action === 'revoke-scope') {
        const [row] = await conn.execute(action === 'grant-scope'
          ? 'INSERT INTO platform_client_scopes (client_id,scope) VALUES (?,?)'
          : 'DELETE FROM platform_client_scopes WHERE client_id=? AND scope=?', [id, scope]);
        if (!row.affectedRows) throw new ClientError('Permiso no asignado.');
        details = { scope };
      } else {
        throw new ClientError('Comando no reconocido.');
      }
    }
    await conn.execute('INSERT INTO platform_audit (client_id,action,details) VALUES (?,?,?)', [id, action, JSON.stringify(details)]);
    await conn.commit();
    return result;
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

async function list() {
  const [rows] = await pool.query(`SELECT c.id, c.name, c.status,
    (SELECT GROUP_CONCAT(id ORDER BY id) FROM platform_secrets WHERE client_id=c.id AND active=1) AS active_secret_ids,
    (SELECT GROUP_CONCAT(scope ORDER BY scope) FROM platform_client_scopes WHERE client_id=c.id) AS scopes
    FROM platform_clients c ORDER BY c.name, c.id`);
  return rows;
}

module.exports = { permits, list, mutate, ClientError, scope };
