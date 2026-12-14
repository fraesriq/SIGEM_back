function loadApplications(userSigningKey) {
  const secret = process.env.APPLICATION_JWT_SECRET;
  if (!secret || secret.length < 32 || secret === userSigningKey) {
    throw new Error('APPLICATION_JWT_SECRET debe tener al menos 32 caracteres y ser diferente de JWT_SECRET');
  }
  const store = process.env.APPLICATION_CLIENT_STORE ?? 'env';
  if (store === 'mysql') return { secret, store };
  if (store !== 'env') throw new Error('APPLICATION_CLIENT_STORE debe ser env o mysql');
  let clients;
  try {
    clients = JSON.parse(process.env.APPLICATION_CLIENTS || '{}');
  } catch {
    throw new Error('APPLICATION_CLIENTS debe ser un objeto JSON');
  }
  if (!clients || typeof clients !== 'object' || Array.isArray(clients)) {
    throw new Error('APPLICATION_CLIENTS debe ser un objeto JSON');
  }
  const hashes = new Map();
  for (const [id, digest] of Object.entries(clients)) {
    if (!/^[a-zA-Z0-9._-]{1,128}$/.test(id) || typeof digest !== 'string' || !/^[a-f0-9]{64}$/i.test(digest)) {
      throw new Error('APPLICATION_CLIENTS contiene un identificador o hash SHA-256 inválido');
    }
    hashes.set(id, Buffer.from(digest, 'hex'));
  }
  return { secret, store, hashes };
}

module.exports = loadApplications;
