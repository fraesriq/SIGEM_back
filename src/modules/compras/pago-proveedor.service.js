const pool = require('../../config/database');
const { enTransaccion } = require('../ventas/ventas.service');
const { fechaChile } = require('../../utils/fechas');
const bitacora = require('../../utils/bitacora');

const medios = ['EFECTIVO', 'TRANSFERENCIA', 'CHEQUE', 'TARJETA', 'OTRO'];
const error = (statusCode, message) => Object.assign(new Error(message), { statusCode });
const idValido = id => typeof id === 'string' && /^[1-9]\d*$/.test(id) && Number(id) <= 4294967295;
const relaciones = `FROM cuenta_por_pagar cp
  JOIN proveedor pr ON pr.id=cp.proveedor_id AND pr.empresa_id=cp.empresa_id
  LEFT JOIN documento_tributario dt ON dt.id=cp.documento_id AND dt.empresa_id=cp.empresa_id
  LEFT JOIN orden_compra oc ON oc.id=cp.orden_compra_id AND oc.empresa_id=cp.empresa_id`;
const visible = `cp.empresa_id=? AND (cp.documento_id IS NULL OR dt.id IS NOT NULL)
  AND (cp.orden_compra_id IS NULL OR oc.id IS NOT NULL)`;

async function listar(empresaId, proveedorId) {
  const params = [empresaId];
  if (proveedorId !== undefined) {
    if (!idValido(proveedorId)) throw error(400, 'Identificador de proveedor no válido');
    params.push(Number(proveedorId));
  }
  const [rows] = await pool.execute(`SELECT cp.id, pr.id AS proveedorId, pr.razon_social AS proveedor,
    oc.id AS ordenCompraId,
    COALESCE(CONCAT(IF(dt.tipo_documento IN (33, 34, 30, 32), 'F-', CONCAT(dt.tipo_documento, '-')), dt.folio),
             CONCAT('OC-', LPAD(oc.numero, 4, '0')), '—') AS documento,
    cp.fecha_vencimiento AS vence, cp.saldo, cp.estado, pp.fecha AS fechaPago, u.nombre AS responsable,
    cp.monto_total=0 AS sinImporte, DATE(cierre.fecha) AS fechaCierre, autor.nombre AS autorCierre,
    (oc.confirmacion_uuid IS NOT NULL AND cp.estado='PAGADA' AND cp.saldo=0 AND pp.id IS NULL AND cierre.id IS NULL) AS pagadaEnOrigen
    ${relaciones}
    LEFT JOIN pago_proveedor pp ON pp.id=(SELECT p.id FROM pago_proveedor p
      WHERE p.cuenta_por_pagar_id=cp.id ORDER BY p.fecha DESC,p.id DESC LIMIT 1)
    LEFT JOIN usuario u ON u.id=pp.usuario_id AND u.empresa_id=cp.empresa_id
    LEFT JOIN bitacora_auditoria cierre ON cp.monto_total=0 AND cierre.empresa_id=cp.empresa_id
      AND cierre.entidad='cuenta_por_pagar' AND cierre.entidad_id=cp.id AND cierre.accion='CERRAR_SIN_IMPORTE'
    LEFT JOIN usuario autor ON autor.id=cierre.usuario_id AND autor.empresa_id=cp.empresa_id
    WHERE ${visible} ${proveedorId === undefined ? '' : 'AND cp.proveedor_id=?'}
    ORDER BY cp.estado IN ('PAGADA','ANULADA'), cp.fecha_vencimiento`, params);
  return rows.map(({sinImporte,fechaCierre,autorCierre,...row}) => ({
    ...row, pagadaEnOrigen: Boolean(row.pagadaEnOrigen),
    ...(sinImporte && {sinImporte:true}),
    ...(fechaCierre && {cierreSinImporte:{fecha:fechaCierre,responsable:autorCierre}})
  }));
}

async function liquidar({ empresaId, id: usuarioId }, id, body, ip) {
  if (!idValido(id)) throw error(400, 'Identificador de obligación no válido');
  if (!body || typeof body !== 'object' || Array.isArray(body) ||
      Object.keys(body).some(k=>k!=='medioPago') || (Object.hasOwn(body,'medioPago') && !medios.includes(body.medioPago)))
    throw error(400, 'Indique únicamente un medio de pago válido');
  const resultado = { estado: 'PAGADA', saldo: 0 };
  try {
    return await enTransaccion(async conn => {
      const [[cuenta]] = await conn.execute(`SELECT cp.estado, cp.saldo, cp.monto_total AS total
        ${relaciones} WHERE ${visible} AND cp.id=? FOR UPDATE OF cp`, [empresaId, id]);
      if (!cuenta) throw error(404, 'Obligación no encontrada');
      if (cuenta.total === 0 && Object.hasOwn(body,'medioPago'))
        throw error(409, 'Una obligación sin importe se cierra sin medio de pago');
      if (cuenta.total > 0 && !body.medioPago) throw error(400, 'Indique un medio de pago válido');
      if (cuenta.estado === 'PAGADA' && cuenta.saldo === 0) return resultado;
      const [[previo]] = await conn.execute('SELECT id FROM pago_proveedor WHERE cuenta_por_pagar_id=? LIMIT 1', [id]);
      if (cuenta.estado !== 'PENDIENTE' || cuenta.total !== cuenta.saldo || previo)
        throw error(409, 'Solo se puede liquidar una obligación pendiente por su importe completo');
      let detalle={monto:cuenta.saldo};
      if (cuenta.saldo > 0) {
        const [pago] = await conn.execute(`INSERT INTO pago_proveedor(cuenta_por_pagar_id,usuario_id,fecha,monto,medio_pago)
          VALUES (?,?,?,?,?)`, [id, usuarioId, fechaChile(), cuenta.saldo, body.medioPago]);
        detalle={...detalle,pagoId:pago.insertId,medioPago:body.medioPago};
      }
      await conn.execute("UPDATE cuenta_por_pagar SET saldo=0, estado='PAGADA' WHERE empresa_id=? AND id=?", [empresaId, id]);
      await bitacora.registrar({ empresaId, usuarioId, ip, accion: cuenta.saldo>0?'PAGAR_PROVEEDOR':'CERRAR_SIN_IMPORTE',
        entidad:'cuenta_por_pagar', entidadId:id, detalle }, conn);
      return resultado;
    });
  } catch (err) {
    if (err.statusCode) throw err;
    throw error(500, 'No se pudo registrar el pago al proveedor');
  }
}

module.exports = { listar, liquidar };
