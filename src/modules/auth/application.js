const { createHash, randomUUID, timingSafeEqual } = require('node:crypto');
const jwt = require('jsonwebtoken');
const { applications } = require('../../config/env');

const issuer = 'sigem:platforms';
const audience = 'sigem:auth';
const scope = 'auth:access';
const expiresIn = 900;

async function authenticateClient(header = '') {
  const basic = /^Basic ([A-Za-z0-9+/]+={0,2})$/i.exec(header);
  if (!basic) return null;
  const credentials = Buffer.from(basic[1], 'base64').toString('utf8');
  const separator = credentials.indexOf(':');
  if (separator < 1 || separator === credentials.length - 1) return null;
  const id = credentials.slice(0, separator);
  const supplied = createHash('sha256').update(credentials.slice(separator + 1)).digest();
  if (applications.store === 'mysql') {
    return await require('./client-store').permits(id, supplied) ? id : null;
  }
  const expected = applications.hashes.get(id);
  return expected && timingSafeEqual(expected, supplied) ? id : null;
}

async function issueApplicationToken(req, res) {
  res.set({ 'Cache-Control': 'no-store', Pragma: 'no-cache' });
  if (req.body?.grant_type !== 'client_credentials') {
    return res.status(400).json({ error: 'unsupported_grant_type' });
  }
  const id = await authenticateClient(req.get('Authorization'));
  if (!id) {
    return res.set('WWW-Authenticate', 'Basic realm="oauth"').status(401).json({ error: 'invalid_client' });
  }
  if (req.body.scope !== undefined && req.body.scope !== scope) {
    return res.status(400).json({ error: 'invalid_scope' });
  }
  const claims = applications.store === 'mysql' ? { scope, store: 'mysql' } : { scope };
  const accessToken = jwt.sign(claims, applications.secret, {
    algorithm: 'HS256', subject: id, issuer, audience, expiresIn, jwtid: randomUUID()
  });
  return res.json({ access_token: accessToken, token_type: 'Bearer', expires_in: expiresIn, scope });
}

async function requireApplication(req, res, next) {
  let claims;
  const deny = () => res.status(401).json({ success: false, message: 'Token de aplicación inválido o ausente' });
  try {
    claims = jwt.verify(req.get('X-Application-Token'), applications.secret, {
      algorithms: ['HS256'], issuer, audience, maxAge: expiresIn
    });
    if (!claims.exp || claims.scope !== scope || typeof claims.sub !== 'string' ||
        (claims.store ?? 'env') !== applications.store) return deny();
  } catch {
    return deny();
  }
  const active = applications.store === 'mysql'
    ? await require('./client-store').permits(claims.sub) : applications.hashes.has(claims.sub);
  if (!active) return deny();
  req.application = { id: claims.sub };
  return next();
}

module.exports = { issueApplicationToken, requireApplication };
