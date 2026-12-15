const express = require('express');
const { z } = require('zod');
const { authenticate } = require('../../middlewares/auth.middleware');
const { requirePermisoVigente } = require('../../middlewares/permission.middleware');
const validate = require('../../middlewares/validate.middleware');
const { success, failure } = require('../../utils/response');
const alertas = require('./alertas.service');

const router = express.Router();
router.use(authenticate, requirePermisoVigente('inventario:ver'));

router.get('/', async (req, res) => {
  return success(res, await alertas.vigentes(req.user.empresaId));
});

router.patch('/:id/leida', validate(z.object({ params: z.object({ id: z.coerce.number().int().positive() }) })), async (req, res) => {
  if (!await alertas.marcarHistorica(req.user.empresaId, req.validated.params.id))
    return failure(res, 'Alerta no encontrada', 404);
  return success(res, { ok: true });
});

module.exports = router;
