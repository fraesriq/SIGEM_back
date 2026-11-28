const { createHash, randomUUID, timingSafeEqual } = require('node:crypto');
const jwt = require('jsonwebtoken');
const { applications } = require('../../config/env');

const issuer = 'sigem:platforms';
const audience = 'sigem:auth';
const scope = 'auth:access';
const expiresIn = 900;

function authenticateClient(header = '') {
  const basic = /^Basic ([A-Za-z0-9+/]+={0,2})$/i.exec(header);
  if (!basic) return null;
  const credentials = Buffer.from(basic[1], 'base64').toString('utf8');
  const separator = credentials.indexOf(':');
  if (separator < 1 || separator === credentials.length - 1) return null;
  const id = credentials.slice(0, separator);
  const expected = applications.hashes.get(id);
  const supplied = createHash('sha256').update(credentials.slice(separator + 1)).digest();
  return expected && timingSafeEqual(expected, supplied) ? id : null;
}

function issueApplicationToken(req, res) {
  res.set({ 'Cache-Control': 'no-store', Pragma: 'no-cache' });
  if (req.body?.grant_type !== 'client_credentials') {
    return res.status(400).json({ error: 'unsupported_grant_type' });
  }
  const id = authenticateClient(req.get('Authorization'));
  if (!id) {
    return res.set('WWW-Authenticate', 'Basic realm="oauth"').status(401).json({ error: 'invalid_client' });
  }
  if (req.body.scope !== undefined && req.body.scope !== scope) {
    return res.status(400).json({ error: 'invalid_scope' });
  }
  const accessToken = jwt.sign({ scope }, applications.secret, {
    algorithm: 'HS256', subject: id, issuer, audience, expiresIn, jwtid: randomUUID()
  });
  return res.json({ access_token: accessToken, token_type: 'Bearer', expires_in: expiresIn, scope });
}

function requireApplication(req, res, next) {
  try {
    const claims = jwt.verify(req.get('X-Application-Token'), applications.secret, {
      algorithms: ['HS256'], issuer, audience, maxAge: expiresIn
    });
    if (!claims.exp || claims.scope !== scope || !applications.hashes.has(claims.sub)) {
      throw new Error('Invalid application claims');
    }
    req.application = { id: claims.sub };
  } catch {
    return res.status(401).json({ success: false, message: 'Token de aplicación inválido o ausente' });
  }
  return next();
}

module.exports = { issueApplicationToken, requireApplication };
