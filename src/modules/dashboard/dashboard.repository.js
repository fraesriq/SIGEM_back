const pool = require('../../config/database');
const { fechaChile, nombreDia, rangoMes } = require('../../utils/fechas');

async function one(sql, params) {
  const [rows] = await pool.execute(sql, params);
  return rows[0] || {};
}

async function getDashboard(empresaId) {
  const hoy = fechaChile(0);
  const ayer = fechaChile(-1);
  const hace6 = fechaChile(-6);
  const [mesIni, mesFin] = rangoMes(hoy);

  const ventasDia = (dia) => one(
    `SELECT COALESCE(SUM(total), 0) AS total FROM venta
      WHERE empresa_id = ? AND estado = 'CONFIRMADA' AND fecha >= ? AND fecha < DATE_ADD(?, INTERVAL 1 DAY)`,
    [empresaId, dia, dia]
  );

  const [vHoy, vAyer, margen, compras, stock, cuentas, rcv, semana] = await Promise.all([
    ventasDia(hoy),
    ventasDia(ayer),
    one(
      `SELECT COALESCE(SUM(margen), 0) AS margen, COALESCE(SUM(venta_neta), 0) AS neto
         FROM v_margen_venta WHERE empresa_id = ? AND dia >= ? AND dia < ?`,
      [empresaId, mesIni, mesFin]
    ),
    one(
      `SELECT COALESCE(SUM(total), 0) AS total FROM orden_compra
        WHERE empresa_id = ? AND estado NOT IN ('BORRADOR', 'ANULADA') AND fecha >= ? AND fecha < ?`,
      [empresaId, mesIni, mesFin]
    ),
    one(
      `SELECT SUM(situacion = _utf8mb4'BAJO_MINIMO' COLLATE utf8mb4_0900_ai_ci) AS bajo,
              SUM(situacion = _utf8mb4'SOBRESTOCK' COLLATE utf8mb4_0900_ai_ci) AS sobre
         FROM v_stock_total WHERE empresa_id = ?`,
      [empresaId]
    ),
    pool.execute('SELECT tipo, saldo_pendiente, saldo_vencido FROM v_resumen_cuentas WHERE empresa_id = ?', [empresaId])
      .then(([rows]) => Object.fromEntries(rows.map((r) => [r.tipo, r]))),
    one(
      `SELECT periodo, SUM(estado_conciliacion = 'CONCILIADO') AS conciliados, COUNT(*) AS total
         FROM rcv_registro WHERE empresa_id = ?
        GROUP BY periodo ORDER BY periodo DESC LIMIT 1`,
      [empresaId]
    ),
    pool.execute(
      `SELECT DATE_FORMAT(fecha, '%Y-%m-%d') AS dia, SUM(total) AS total FROM venta
        WHERE empresa_id = ? AND estado = 'CONFIRMADA' AND fecha >= ? AND fecha < DATE_ADD(?, INTERVAL 1 DAY)
        GROUP BY dia`,
      [empresaId, hace6, hoy]
    ).then(([rows]) => new Map(rows.map((r) => [r.dia, Number(r.total)])))
  ]);

  const ventasSemana = [];
  for (let i = -6; i <= 0; i += 1) {
    const dia = fechaChile(i);
    ventasSemana.push({ dia: nombreDia(dia), total: semana.get(dia) || 0 });
  }

  return {
    ventasHoy: Number(vHoy.total),
    ventasAyer: Number(vAyer.total),
    margenMes: Math.round(Number(margen.margen)),
    margenPct: margen.neto ? Math.round((Number(margen.margen) / Number(margen.neto)) * 1000) / 10 : 0,
    porCobrar: Number(cuentas.POR_COBRAR?.saldo_pendiente || 0),
    porCobrarVencido: Number(cuentas.POR_COBRAR?.saldo_vencido || 0),
    comprasMes: Number(compras.total),
    porPagar: Number(cuentas.POR_PAGAR?.saldo_pendiente || 0),
    bajoMinimo: Number(stock.bajo || 0),
    sobrestock: Number(stock.sobre || 0),
    rcvConciliados: Number(rcv.conciliados || 0),
    rcvTotal: Number(rcv.total || 0),
    periodoRcv: rcv.periodo,
    ventasSemana
  };
}

module.exports = { getDashboard };
