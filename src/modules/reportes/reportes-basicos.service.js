const pool = require('../../config/database');
const { evidenciaCobros } = require('../ventas/evidencia-cobros');

async function ventas(empresaId, { desde, hasta }) {
  const [rows] = await pool.execute(`${evidenciaCobros}
    SELECT DATE_FORMAT(v.fecha,'%Y-%m-%d') fecha, CAST(v.numero AS CHAR) folio, v.medio_pago medio,
           CAST(v.total AS CHAR) total, CAST(r.ajuste AS CHAR) ajuste, CAST(r.cobrado AS CHAR) cobrado,
           IF(r.id IS NULL,'HISTORICO','REGISTRADO') evidencia, u.nombre operador
      FROM ventas_periodo v LEFT JOIN registros r ON r.id=v.id AND r.ordinal=1
      LEFT JOIN usuario u ON u.id=v.usuario_id AND u.empresa_id=v.empresa_id
     WHERE v.forma_pago='CONTADO'
     ORDER BY v.fecha,v.id`, [empresaId, desde, `${hasta} 23:59:59.999999`]);
  return {
    columnas: ['Fecha','Folio','Medio de pago','Total comercial','Ajuste de efectivo','Monto cobrado','Evidencia','Operador'],
    numericas: ['Total comercial','Ajuste de efectivo','Monto cobrado'],
    filas: rows.map(r => [r.fecha,r.folio,r.medio,r.total,r.ajuste,r.cobrado,r.evidencia,r.operador])
  };
}

async function compras(empresaId, { desde, hasta }) {
  const [rows] = await pool.execute(`SELECT DATE_FORMAT(oc.fecha,'%Y-%m-%d') fecha, oc.numero,
      pr.razon_social proveedor, CAST(oc.total AS CHAR) importe, cp.estado, CAST(cp.saldo AS CHAR) saldo,
      (SELECT JSON_UNQUOTE(JSON_EXTRACT(IF(JSON_VALID(b.detalle),b.detalle,NULL),'$.condicionPago'))
         FROM bitacora_auditoria b WHERE b.empresa_id=oc.empresa_id AND b.entidad='orden_compra'
          AND b.entidad_id=oc.id AND b.accion='CREAR_COMPRA' ORDER BY b.id LIMIT 1) origen
    FROM orden_compra oc JOIN proveedor pr ON pr.id=oc.proveedor_id AND pr.empresa_id=oc.empresa_id
    LEFT JOIN cuenta_por_pagar cp ON cp.id=(
      SELECT IF(COUNT(*)=1,MIN(c.id),NULL) FROM cuenta_por_pagar c
       WHERE c.orden_compra_id=oc.id AND c.empresa_id=oc.empresa_id AND c.proveedor_id=pr.id)
    WHERE oc.empresa_id=? AND oc.confirmacion_uuid IS NOT NULL AND oc.estado='RECIBIDA' AND oc.fecha BETWEEN ? AND ?
    ORDER BY oc.fecha,oc.numero`, [empresaId, desde, `${hasta} 23:59:59.999999`]);
  return {
    columnas: ['Fecha','Referencia','Proveedor','Importe','Condición en origen','Estado de pago','Saldo pendiente'],
    numericas: ['Importe','Saldo pendiente'],
    filas: rows.map(r => [r.fecha, `OC-${String(r.numero).padStart(4,'0')}`, r.proveedor, r.importe,
      ['PENDIENTE','PAGADA'].includes(r.origen) ? r.origen : null, r.estado, r.saldo])
  };
}

async function inventario(empresaId) {
  const [rows] = await pool.execute(`WITH existencias AS (
    SELECT p.id,p.codigo,p.nombre,p.unidad_medida,p.stock_minimo,
           COALESCE((SELECT SUM(s.cantidad) FROM stock_bodega s
             JOIN bodega b ON b.id=s.bodega_id AND b.empresa_id=p.empresa_id
             WHERE s.producto_id=p.id),0) stock
      FROM producto p WHERE p.empresa_id=? AND p.activo=1
    )
    SELECT CAST(id AS CHAR) identificador,codigo,nombre,unidad_medida unidad,
           CAST(stock AS CHAR) vigente,CAST(stock_minimo AS CHAR) minimo,IF(stock<stock_minimo,'Sí','No') bajo
      FROM existencias ORDER BY id`, [empresaId]);
  return {
    columnas: ['ID de producto','Código','Nombre','Unidad','Stock vigente','Stock mínimo','Stock bajo'],
    numericas: ['Stock vigente','Stock mínimo'],
    filas: rows.map(r => [r.identificador,r.codigo,r.nombre,r.unidad,r.vigente,r.minimo,r.bajo])
  };
}

module.exports = { ventas, compras, inventario };
