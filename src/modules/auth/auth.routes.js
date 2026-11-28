const express = require('express');
const validate = require('../../middlewares/validate.middleware');
const authController = require('./auth.controller');
const { requireApplication } = require('./application');
const { registerSchema, loginSchema } = require('./auth.validation');

const router = express.Router();

router.post('/register', requireApplication, validate(registerSchema), authController.register);
router.post('/login', requireApplication, validate(loginSchema), authController.login);

module.exports = router;
