function fechaValida(valor) {
  if (typeof valor !== 'string' || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(valor)) return false;
  const fecha = new Date(`${valor}T00:00:00Z`);
  return Number.isFinite(fecha.getTime()) && fecha.toISOString().slice(0, 10) === valor;
}

const evidenciaCobros = `
  WITH ventas_periodo AS (
    SELECT id, empresa_id, usuario_id, numero, fecha, forma_pago, medio_pago, total
      FROM venta
     WHERE empresa_id = ? AND estado = 'CONFIRMADA'
       AND fecha >= ? AND fecha <= ?
  ), detalles AS (
    SELECT v.id, v.medio_pago, v.total, b.id AS auditoria,
           IF(JSON_VALID(b.detalle), b.detalle, NULL) AS detalle
      FROM ventas_periodo v
      JOIN bitacora_auditoria b ON b.empresa_id = v.empresa_id AND b.entidad_id = v.id
                               AND b.entidad = 'venta' AND b.accion = 'CREAR'
  ), importes AS (
    SELECT id, medio_pago, total, auditoria,
           JSON_UNQUOTE(JSON_EXTRACT(detalle, '$.medioPago')) AS medio,
           JSON_EXTRACT(detalle, '$.totalComercial') AS comercial,
           JSON_EXTRACT(detalle, '$.ajusteRedondeo') AS ajuste,
           JSON_EXTRACT(detalle, '$.montoCobrado') AS cobrado
      FROM detalles
  ), registros AS (
    SELECT id, CAST(ajuste AS DECIMAL(30,0)) AS ajuste, CAST(cobrado AS DECIMAL(30,0)) AS cobrado,
           ROW_NUMBER() OVER (PARTITION BY id ORDER BY auditoria) AS ordinal
      FROM importes
     WHERE BINARY medio = BINARY medio_pago
       AND JSON_TYPE(comercial) IN ('INTEGER','DOUBLE','DECIMAL')
       AND JSON_TYPE(ajuste) IN ('INTEGER','DOUBLE','DECIMAL')
       AND JSON_TYPE(cobrado) IN ('INTEGER','DOUBLE','DECIMAL')
       AND comercial + 0 = total AND cobrado + 0 = total + ajuste
       AND ajuste + 0 = FLOOR(ajuste) AND cobrado + 0 = FLOOR(cobrado)
  )`;

module.exports = { evidenciaCobros, fechaValida };
