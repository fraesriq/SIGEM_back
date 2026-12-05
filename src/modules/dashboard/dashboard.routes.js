const express = require('express');
const { authenticate } = require('../../middlewares/auth.middleware');
const { success } = require('../../utils/response');
const repo = require('./dashboard.repository');

const router = express.Router();
router.use(authenticate);
router.get('/', async (req, res) => success(res, await repo.getDashboard(req.user.empresaId)));

module.exports = router;
