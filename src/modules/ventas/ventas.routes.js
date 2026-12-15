const express = require('express');
const { z } = require('zod');
const validate = require('../../middlewares/validate.middleware');
const ventasService = require('./ventas.service');
const pool = require('../../config/database');
const { authenticate } = require('../../middlewares/auth.middleware');
const { requirePermiso } = require('../../middlewares/permission.middleware');
const { success } = require('../../utils/response');
const { lineasPorPadre } = require('../../utils/lineas');
const { fechaChile } = require('../../utils/fechas');

// Rutas montadas en /api: /clientes, /cotizaciones, /cuentas-por-cobrar, POST /ventas
const router = express.Router();
const ver = [authenticate, requirePermiso('ventas:ver')];

router.get('/clientes', ver, async (req, res) => {
  const [rows] = await pool.execute(
    'SELECT id, razon_social AS razonSocial, rut FROM cliente WHERE empresa_id = ? AND activo = 1 ORDER BY razon_social',
    [req.user.empresaId]
  );
  return success(res, rows);
});

router.get('/cotizaciones', ver, async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT q.id, CONCAT('C-', LPAD(q.numero, 3, '0')) AS numero, COALESCE(c.razon_social, 'Consumidor final') AS cliente,
            c.rut, q.vigencia_hasta AS vigenciaHasta, q.total, q.estado
       FROM cotizacion q LEFT JOIN cliente c ON c.id = q.cliente_id
      WHERE q.empresa_id = ? ORDER BY q.fecha DESC, q.numero DESC`,
    [req.user.empresaId]
  );
  const lineas = await lineasPorPadre(
    `SELECT d.cotizacion_id AS padreId, p.nombre AS producto, d.cantidad, d.precio_unitario AS precio
       FROM cotizacion_detalle d JOIN producto p ON p.id = d.producto_id
      WHERE d.cotizacion_id IN (?) ORDER BY d.id`,
    rows.map((r) => r.id)
  );
  return success(res, rows.map((q) => ({ ...q, rut: q.rut || undefined, lineas: lineas.get(q.id) || [] })));
});

router.get('/cuentas-por-cobrar', ver, async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT cc.id, COALESCE(c.razon_social, 'Consumidor final') AS cliente, c.rut,
            CONCAT('V-', v.numero) AS venta, cc.venta_id AS ventaId, cc.fecha_vencimiento AS vence,
            cc.saldo, cc.estado
       FROM cuenta_por_cobrar cc
       LEFT JOIN cliente c ON c.id = cc.cliente_id
       LEFT JOIN venta v ON v.id = cc.venta_id
      WHERE cc.empresa_id = ?
      ORDER BY cc.estado IN ('COBRADA', 'ANULADA'), cc.fecha_vencimiento`,
    [req.user.empresaId]
  );
  const hoy = fechaChile(0);
  const lineas = await lineasPorPadre(
    `SELECT d.venta_id AS padreId, p.nombre AS producto, d.cantidad, d.precio_unitario AS precio
       FROM venta_detalle d JOIN producto p ON p.id = d.producto_id
      WHERE d.venta_id IN (?) ORDER BY d.id`,
    rows.map((r) => r.ventaId).filter(Boolean)
  );
  return success(res, rows.map(({ ventaId, ...cc }) => ({
    ...cc,
    rut: cc.rut || undefined,
    venta: cc.venta || '—',
    vencida: ['PENDIENTE', 'PARCIAL'].includes(cc.estado) && cc.vence < hoy,
    lineas: lineas.get(ventaId) || []
  })));
});

const camposCalculo = {
  medioPago: z.enum(['EFECTIVO', 'TARJETA', 'TRANSFERENCIA']),
  lineas: z.array(z.strictObject({
    productoId: z.number().int().positive().max(4294967295),
    cantidad: z.number().positive().max(100000)
  })).min(1).max(200)
};
const pesos = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER);
const nuevaVenta = z.object({ body: z.strictObject({
  ...camposCalculo, formaPago: z.enum(['CONTADO']).optional(),
  folioExterno: z.string().trim().max(30).optional(),
  recibido: pesos.optional(), montoCobroEsperado: pesos.optional(), totalComercialEsperado: pesos.optional()
}).refine(b => (b.medioPago === 'EFECTIVO') === (b.recibido !== undefined)) });
const crear = [authenticate, requirePermiso('ventas:crear')];

router.post('/ventas/calculo', crear, validate(z.object({ body: z.strictObject(camposCalculo) })), async (req, res) => {
  return success(res, await ventasService.calcularVenta(req.user.empresaId, req.validated.body));
});

router.post('/ventas', crear, validate(nuevaVenta), async (req, res) => {
  const ctx = { empresaId: req.user.empresaId, usuarioId: req.user.id, ip: req.ip };
  const venta = await ventasService.enTransaccion((conn) => ventasService.crearVenta(conn, ctx, req.validated.body));
  return success(res, venta, 201);
});

module.exports = router;
