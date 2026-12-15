const express = require('express');
const pool = require('../../config/database');
const { authenticate } = require('../../middlewares/auth.middleware');
const { requirePermiso, requirePermisoVigente } = require('../../middlewares/permission.middleware');
const { success } = require('../../utils/response');
const { lineasPorPadre } = require('../../utils/lineas');
const proveedores = require('./proveedores.service');
const compras = require('./compra-directa.service');
const pagos = require('./pago-proveedor.service');

// Rutas montadas en /api: /ordenes-compra, /ordenes-compra/pendiente-recepcion, /cuentas-por-pagar
const router = express.Router();
const ver = [authenticate, requirePermiso('compras:ver')];

router.get('/compras', ver, async (req, res) =>
  success(res, await compras.listar(req.user.empresaId)));

router.post('/compras', authenticate, requirePermiso('compras:crear'), async (req, res) =>
  success(res, await compras.confirmar(req.user, req.body, req.ip), 201));

router.get('/proveedores', ver, async (req, res) =>
  success(res, await proveedores.listar(req.user.empresaId)));

router.post('/proveedores', authenticate, requirePermiso('compras:crear'), async (req, res) =>
  success(res, await proveedores.guardar(req.user, req.body, req.ip), 201));

router.patch('/proveedores/:id', authenticate, requirePermiso('compras:editar'), async (req, res) =>
  success(res, await proveedores.guardar(req.user, req.body, req.ip, req.params.id)));

router.get('/ordenes-compra', ver, async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT oc.id, CONCAT('OC-', LPAD(oc.numero, 4, '0')) AS numero, pr.razon_social AS proveedor, pr.rut,
            oc.fecha, oc.estado, oc.total
       FROM orden_compra oc JOIN proveedor pr ON pr.id = oc.proveedor_id
      WHERE oc.empresa_id = ? ORDER BY oc.fecha DESC, oc.numero DESC`,
    [req.user.empresaId]
  );
  const lineas = await lineasPorPadre(
    `SELECT d.orden_compra_id AS padreId, p.nombre AS producto, d.cantidad, d.costo_unitario AS precio
       FROM orden_compra_detalle d JOIN producto p ON p.id = d.producto_id
      WHERE d.orden_compra_id IN (?) ORDER BY d.id`,
    rows.map((r) => r.id)
  );
  return success(res, rows.map((oc) => ({ ...oc, lineas: lineas.get(oc.id) || [] })));
});

// La OC emitida (o recibida en parte) más antigua, con lo pedido y lo ya recibido por producto.
router.get('/ordenes-compra/pendiente-recepcion', ver, async (req, res) => {
  const [[oc]] = await pool.execute(
    `SELECT oc.id AS ordenCompraId, CONCAT('OC-', LPAD(oc.numero, 4, '0')) AS numero, pr.razon_social AS proveedor
       FROM orden_compra oc JOIN proveedor pr ON pr.id = oc.proveedor_id
      WHERE oc.empresa_id = ? AND oc.estado IN ('EMITIDA', 'RECIBIDA_PARCIAL')
      ORDER BY oc.fecha, oc.id LIMIT 1`,
    [req.user.empresaId]
  );
  if (!oc) return success(res, null);
  const [lineas] = await pool.execute(
    `SELECT d.producto_id AS productoId, p.nombre AS producto, d.cantidad AS pedido, d.cantidad_recibida AS recibido
       FROM orden_compra_detalle d JOIN producto p ON p.id = d.producto_id
      WHERE d.orden_compra_id = ? ORDER BY d.id`,
    [oc.ordenCompraId]
  );
  return success(res, { ...oc, lineas });
});

router.get('/cuentas-por-pagar', authenticate, requirePermisoVigente('compras:ver'), async (req, res) =>
  success(res, await pagos.listar(req.user.empresaId, req.query.proveedorId)));

router.post('/cuentas-por-pagar/:id/pago', authenticate, requirePermisoVigente('compras:editar'), async (req, res) =>
  success(res, await pagos.liquidar(req.user, req.params.id, req.body, req.ip)));

module.exports = router;
