const mysql = require('mysql2/promise');
const { database, applications } = require('./env');

const pool = mysql.createPool({
  host: database.host,
  port: database.port,
  user: database.user,
  password: database.password,
  database: database.name,
  ...(applications.store === 'mysql' && !['127.0.0.1', '::1', 'localhost'].includes(database.host)
    ? { ssl: { rejectUnauthorized: true, verifyIdentity: true } } : {}),
  connectionLimit: database.connectionLimit,
  waitForConnections: true,
  queueLimit: 0,
  // DECIMAL como número y DATE/DATETIME como texto (evita corrimientos por zona horaria)
  decimalNumbers: true,
  dateStrings: true
});

module.exports = pool;
