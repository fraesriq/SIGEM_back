const express = require('express');
const validate = require('../../middlewares/validate.middleware');
const authController = require('./auth.controller');
const { requireApplication } = require('./application');
const { authenticate } = require('../../middlewares/auth.middleware');
const { registerSchema, loginSchema } = require('./auth.validation');

const router = express.Router();

router.post('/register', requireApplication, validate(registerSchema), authController.register);
// El front (SPA en el navegador) no puede guardar un secreto de plataforma,
// así que el login de usuarios no exige X-Application-Token.
router.post('/login', validate(loginSchema), authController.login);
router.post('/logout', authenticate, authController.logout);

module.exports = router;
