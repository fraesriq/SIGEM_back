const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const usersRepository = require('../users/users.repository');
const { jwt: jwtConfig } = require('../../config/env');

const CREDENCIALES_INVALIDAS = 'Correo electrónico o contraseña incorrectos';

function httpError(message, statusCode) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

async function register() {
  // Los usuarios se crean desde Administración (tabla usuario, con empresa y rol).
  throw httpError('El registro público no está disponible', 403);
}

/**
 * Login contra la tabla `usuario` de sigem_pyme.
 * Aplica bloqueo por intentos fallidos según parametro_empresa
 * (max_intentos_login, minutos_bloqueo) y deja registro en bitacora_auditoria.
 */
async function login({ email, password }, { ip } = {}) {
  const user = await usersRepository.findByEmailWithPassword(email);
  if (!user) throw httpError(CREDENCIALES_INVALIDAS, 401);

  const audit = (accion, detalle) => usersRepository.registrarBitacora({
    empresaId: user.empresaId, usuarioId: user.id, accion, entidadId: user.id, detalle, ip
  });

  if (!user.activo) {
    await audit('LOGIN_FALLIDO', { motivo: 'Usuario inactivo' });
    throw httpError('Tu usuario está desactivado. Contacta al administrador.', 403);
  }
  if (Number(user.bloqueado)) {
    await audit('LOGIN_FALLIDO', { motivo: 'Cuenta bloqueada' });
    throw httpError('Tu cuenta está bloqueada temporalmente por intentos fallidos. Intenta más tarde.', 423);
  }

  if (!(await bcrypt.compare(password, user.passwordHash))) {
    const [maxIntentos, minutosBloqueo] = await Promise.all([
      usersRepository.getParametroEntero(user.empresaId, 'max_intentos_login', 3),
      usersRepository.getParametroEntero(user.empresaId, 'minutos_bloqueo', 15)
    ]);
    const bloqueado = await usersRepository.registrarIntentoFallido(user.id, maxIntentos, minutosBloqueo);
    await audit('LOGIN_FALLIDO', { motivo: 'Contraseña incorrecta' });
    if (bloqueado) {
      await audit('BLOQUEAR', { motivo: `${maxIntentos} intentos fallidos`, minutos: minutosBloqueo });
      throw httpError(`Cuenta bloqueada por ${minutosBloqueo} minutos tras ${maxIntentos} intentos fallidos.`, 423);
    }
    throw httpError(CREDENCIALES_INVALIDAS, 401);
  }

  await usersRepository.registrarLoginExitoso(user.id);
  await audit('LOGIN', { resultado: 'OK' });

  const permisos = await usersRepository.findPermisos(user.rolId);
  return {
    token: createToken(user),
    user: {
      id: user.id,
      nombre: user.nombre,
      email: user.email,
      rol: user.rol,
      rolNombre: user.rolNombre,
      empresa: user.empresa,
      permisos
    }
  };
}

function createToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, empresaId: user.empresaId, rol: user.rol },
    jwtConfig.secret,
    { expiresIn: jwtConfig.expiresIn }
  );
}

module.exports = { register, login };
