const express = require('express');
const pool = require('../../config/database');
const { authenticate } = require('../../middlewares/auth.middleware');
const { requirePermiso } = require('../../middlewares/permission.middleware');
const { success } = require('../../utils/response');
const productos = require('./productos.service');
const ajustes = require('./ajustes.service');

// Rutas montadas en /api: /productos, /inventario/kardex, /conteos/actual
const router = express.Router();
const ver = [authenticate, requirePermiso('inventario:ver')];

router.get('/categorias', ver, async (req, res) => {
  const [rows] = await pool.execute('SELECT id, nombre FROM categoria WHERE empresa_id=? ORDER BY nombre', [req.user.empresaId]);
  return success(res, rows);
});

router.post('/productos', authenticate, requirePermiso('inventario:crear'), async (req, res) =>
  success(res, await productos.crear(req.user, req.body, req.ip), 201));
router.patch('/productos/:id', authenticate, requirePermiso('inventario:editar'), async (req, res) =>
  success(res, await productos.editar(req.user, req.params.id, req.body, req.ip)));

router.get('/productos', ver, async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT p.id, p.codigo, p.codigo_barras AS codigoBarras, p.nombre, COALESCE(c.nombre, 'Sin categoría') AS categoria,
            p.unidad_medida AS unidad, p.costo_promedio AS costoPromedio, p.precio_venta AS precioVenta,
            c.id AS categoriaId, p.controla_vencimiento AS controlaVencimiento,
            COALESCE((SELECT SUM(s.cantidad) FROM stock_bodega s
                       JOIN bodega b ON b.id=s.bodega_id AND b.empresa_id=p.empresa_id
                      WHERE s.producto_id=p.id AND p.activo=1), 0) AS stock,
            p.stock_minimo AS stockMinimo, p.stock_maximo AS stockMaximo,
            (SELECT MIN(l.fecha_vencimiento) FROM lote l JOIN bodega b ON b.id=l.bodega_id AND b.empresa_id=p.empresa_id
              WHERE l.producto_id = p.id AND l.cantidad_actual > 0 AND l.fecha_vencimiento IS NOT NULL) AS vencimiento,
            p.activo
       FROM producto p
        LEFT JOIN categoria c ON c.id = p.categoria_id AND c.empresa_id=p.empresa_id
      WHERE p.empresa_id = ?
      ORDER BY p.nombre`,
    [req.user.empresaId]
  );
  return success(res, rows.map((p) => ({
    ...p,
    controlaVencimiento: Boolean(p.controlaVencimiento),
    codigoBarras: p.codigoBarras || undefined,
    stockMaximo: p.stockMaximo ?? undefined,
    vencimiento: p.vencimiento || undefined,
    activo: Boolean(p.activo)
  })));
});

router.get('/inventario/kardex', ver, async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT m.id, DATE_FORMAT(m.fecha, '%Y-%m-%d %H:%i') AS fecha, p.nombre AS producto, m.tipo,
            m.cantidad, m.saldo_posterior AS saldoPosterior,
            CASE m.referencia_tipo
              WHEN 'VENTA' THEN CONCAT('Venta V-', COALESCE(v.numero, m.referencia_id))
              WHEN 'RECEPCION' THEN CONCAT('Recepción #', m.referencia_id)
              WHEN 'CONTEO' THEN CONCAT('Conteo #', m.referencia_id, IF(m.motivo IS NULL, '', CONCAT(' (', m.motivo, ')')))
              WHEN 'TRASPASO' THEN COALESCE(m.motivo, 'Traspaso entre bodegas')
              ELSE COALESCE(m.motivo, 'Movimiento manual')
            END AS origen,
            COALESCE(u.nombre, '—') AS usuario
       FROM movimiento_inventario m
       JOIN producto p ON p.id = m.producto_id AND p.empresa_id = m.empresa_id
       JOIN bodega b ON b.id = m.bodega_id AND b.empresa_id = m.empresa_id
       LEFT JOIN venta v ON m.referencia_tipo = 'VENTA' AND v.id = m.referencia_id AND v.empresa_id = m.empresa_id
       LEFT JOIN usuario u ON u.id = m.usuario_id AND u.empresa_id = m.empresa_id
      WHERE m.empresa_id = ?
      ORDER BY m.fecha DESC, m.id DESC
      LIMIT 500`,
    [req.user.empresaId]
  );
  return success(res, rows);
});

// Consulta histórica de T2. Un conteo anterior no es una lectura válida para confirmar un ajuste nuevo.
router.get('/conteos/actual', ver, async (req, res) => {
  const empresaId = req.user.empresaId;
  const [[conteo]] = await pool.execute(`SELECT cf.id FROM conteo_fisico cf
    JOIN bodega b ON b.id=cf.bodega_id AND b.empresa_id=cf.empresa_id
    WHERE cf.empresa_id=? AND cf.estado IN ('ABIERTO','CERRADO') ORDER BY cf.fecha DESC,cf.id DESC LIMIT 1`, [empresaId]);
  if (conteo) {
    const [rows] = await pool.execute(`SELECT p.id AS productoId,p.nombre AS producto,
      d.cantidad_sistema AS cantidadSistema,d.cantidad_contada AS cantidadContada
      FROM conteo_fisico_detalle d JOIN producto p ON p.id=d.producto_id AND p.empresa_id=?
      WHERE d.conteo_id=? ORDER BY p.nombre`, [empresaId, conteo.id]);
    return success(res, rows.map(l => ({ ...l, cantidadContada: l.cantidadContada ?? undefined })));
  }
  const [rows] = await pool.execute(`SELECT p.id AS productoId,p.nombre AS producto,
    COALESCE((SELECT SUM(s.cantidad) FROM stock_bodega s JOIN bodega b ON b.id=s.bodega_id
      WHERE s.producto_id=p.id AND b.empresa_id=p.empresa_id),0) AS cantidadSistema
    FROM producto p WHERE p.empresa_id=? AND p.activo=1 ORDER BY p.nombre`, [empresaId]);
  return success(res, rows);
});
router.get('/conteos/disponibles', ver, async (req, res) =>
  success(res, await ajustes.actual(req.user.empresaId)));
router.post('/conteos/ajustar', authenticate, requirePermiso('inventario:editar'), async (req, res) =>
  success(res, await ajustes.ajustar(req.user, req.body, req.ip), 201));

module.exports = router;
