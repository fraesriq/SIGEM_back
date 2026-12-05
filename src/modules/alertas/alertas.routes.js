const express = require('express');
const { z } = require('zod');
const pool = require('../../config/database');
const { authenticate } = require('../../middlewares/auth.middleware');
const validate = require('../../middlewares/validate.middleware');
const { success, failure } = require('../../utils/response');

const router = express.Router();
router.use(authenticate);

router.get('/', async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT id, tipo, mensaje, fecha_limite AS fechaLimite, leida
       FROM alerta WHERE empresa_id = ?
      ORDER BY leida, creada_en DESC, id DESC`,
    [req.user.empresaId]
  );
  return success(res, rows.map((a) => ({ ...a, fechaLimite: a.fechaLimite || undefined, leida: Boolean(a.leida) })));
});

router.patch('/:id/leida', validate(z.object({ params: z.object({ id: z.coerce.number().int().positive() }) })), async (req, res) => {
  const [result] = await pool.execute(
    'UPDATE alerta SET leida = 1 WHERE id = ? AND empresa_id = ?',
    [req.validated.params.id, req.user.empresaId]
  );
  if (!result.affectedRows) return failure(res, 'Alerta no encontrada', 404);
  return success(res, { ok: true });
});

module.exports = router;
