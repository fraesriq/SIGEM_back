const express = require('express');
const { authenticate, requireCurrentUser } = require('../../middlewares/auth.middleware');
const { requirePermiso } = require('../../middlewares/permission.middleware');
const usersController = require('./users.controller');

const router = express.Router();

router.use(authenticate);
router.get('/me', requireCurrentUser, usersController.getProfile);
router.get('/', requirePermiso('usuarios:ver'), usersController.listUsers);

module.exports = router;
