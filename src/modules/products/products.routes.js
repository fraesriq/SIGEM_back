const express = require('express');
const { authenticate, requireCurrentUser } = require('../../middlewares/auth.middleware');
const { failure } = require('../../utils/response');

const router = express.Router();

const deny = (req, res) => failure(res, 'El catálogo global no está disponible', 403);
router.use(authenticate, requireCurrentUser);
router.route('/').get(deny).post(deny);
router.route('/:id').get(deny).put(deny).delete(deny);

module.exports = router;
