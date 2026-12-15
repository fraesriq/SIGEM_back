const usersRepository = require('./users.repository');

async function listUsers(empresaId) {
  return usersRepository.findAll(empresaId);
}

module.exports = { listUsers };
