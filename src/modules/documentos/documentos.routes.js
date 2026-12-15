const express = require('express');
const { z } = require('zod');
const pool = require('../../config/database');
const { authenticate } = require('../../middlewares/auth.middleware');
const { requirePermiso } = require('../../middlewares/permission.middleware');
const validate = require('../../middlewares/validate.middleware');
const { success, failure } = require('../../utils/response');
const { fechaChile } = require('../../utils/fechas');

// Lecturas del repositorio tributario y de la conciliación, montadas en /api.
const router = express.Router();
const ver = [authenticate, requirePermiso('documentos:ver')];
const clp = (n) => `$${Math.round(Number(n)).toLocaleString('es-CL')}`;

router.get('/documentos', ver, async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT d.id, CONCAT(d.tipo_documento, ' ', COALESCE(t.nombre, '')) AS tipo, CAST(d.folio AS CHAR) AS folio,
            CASE d.origen WHEN 'COMPRA' THEN COALESCE(pr.razon_social, d.rut_emisor)
                          ELSE COALESCE(c.razon_social, 'Consumidor final') END AS contraparte,
            d.fecha_emision AS fecha, d.monto_total AS total, d.estado
       FROM documento_tributario d
       LEFT JOIN tipo_documento t ON t.codigo = d.tipo_documento
       LEFT JOIN proveedor pr ON pr.id = d.proveedor_id AND pr.empresa_id = d.empresa_id
       LEFT JOIN cliente c ON c.id = d.cliente_id AND c.empresa_id = d.empresa_id
      WHERE d.empresa_id = ?
      ORDER BY d.fecha_emision DESC, d.id DESC`,
    [req.user.empresaId]
  );
  return success(res, rows.map(({ folio, ...doc }) => {
    const numero = Number(folio);
    return { ...doc, folio: Number.isSafeInteger(numero) ? numero : folio };
  }));
});

const idParams = validate(z.object({ params: z.object({ id: z.coerce.number().int().positive() }) }));
router.get('/documentos/:id', ver, idParams, async (req, res) => {
  const params = [req.validated.params.id, req.user.empresaId];
  const [[doc]] = await pool.execute(
    `SELECT id, tipo_documento AS tipo, CAST(folio AS CHAR) AS folio, origen,
            rut_emisor AS rutEmisor, rut_receptor AS rutReceptor, fecha_emision AS fecha,
            CAST(monto_neto AS CHAR) AS neto, CAST(monto_exento AS CHAR) AS exento,
            CAST(monto_iva AS CHAR) AS iva, CAST(monto_total AS CHAR) AS total
       FROM documento_tributario WHERE id = ? AND empresa_id = ?`, params
  );
  if (!doc) return failure(res, 'Documento no encontrado', 404);
  const [detalles] = await pool.execute(
    `SELECT l.linea, l.descripcion, CAST(l.cantidad AS CHAR) AS cantidad,
            CAST(l.precio_unitario AS CHAR) AS precio, CAST(l.monto_linea AS CHAR) AS monto
       FROM documento_tributario_detalle l
       JOIN documento_tributario d ON d.id = l.documento_id
      WHERE d.id = ? AND d.empresa_id = ? ORDER BY l.linea`, params
  );
  return success(res, { ...doc, detalles });
});

router.get('/documentos/:id/xml', ver, idParams, async (req, res) => {
  const [[doc]] = await pool.execute(
    'SELECT tipo_documento, CAST(folio AS CHAR) AS folio, xml_contenido FROM documento_tributario WHERE id = ? AND empresa_id = ?',
    [req.validated.params.id, req.user.empresaId]
  );
  if (!doc) return failure(res, 'Documento no encontrado', 404);
  if (!doc.xml_contenido) return failure(res, 'El documento no tiene XML guardado', 404);
  res.set('Content-Disposition', `attachment; filename="DTE_${doc.tipo_documento}_${doc.folio}.xml"`);
  return res.type('application/xml').send(doc.xml_contenido);
});

const DETALLE = {
  SIN_DOCUMENTO: 'El RCV tiene el documento pero no está importado',
  PENDIENTE: 'Aún no se ha conciliado'
};

router.get('/rcv/conciliacion', ver,
  validate(z.object({ query: z.object({ periodo: z.string().regex(/^\d{4}-\d{2}$/).optional() }) })),
  async (req, res) => {
    const periodo = req.validated.query.periodo || fechaChile(0).slice(0, 7);
    const [rows] = await pool.execute(
      `SELECT r.id, r.libro, r.tipo_documento AS tipo, r.folio, r.razon_social AS contraparte,
              r.monto_total AS monto, r.estado_conciliacion AS estado, d.monto_total AS montoSistema
         FROM rcv_registro r LEFT JOIN documento_tributario d ON d.id = r.documento_id AND d.empresa_id = r.empresa_id
        WHERE r.empresa_id = ? AND r.periodo = ?
        ORDER BY FIELD(r.estado_conciliacion, 'DIFERENCIA_MONTO', 'SIN_DOCUMENTO', 'PENDIENTE', 'CONCILIADO'), r.libro, r.folio`,
      [req.user.empresaId, periodo]
    );
    const resumen = { conciliados: 0, diferencia: 0, sinDocumento: 0, pendientes: 0 };
    const registros = rows.map(({ montoSistema, ...r }) => {
      if (r.estado === 'CONCILIADO') resumen.conciliados += 1;
      else if (r.estado === 'DIFERENCIA_MONTO') resumen.diferencia += 1;
      else if (r.estado === 'SIN_DOCUMENTO') resumen.sinDocumento += 1;
      else resumen.pendientes += 1;
      let detalle = DETALLE[r.estado];
      if (r.estado === 'DIFERENCIA_MONTO' && montoSistema != null) {
        detalle = `Sistema ${clp(montoSistema)} vs RCV ${clp(r.monto)} (diferencia ${clp(Math.abs(r.monto - montoSistema))})`;
      }
      return detalle ? { ...r, detalle } : r;
    });
    return success(res, { periodo, resumen, registros });
  });

module.exports = router;
