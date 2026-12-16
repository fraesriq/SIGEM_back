const pool = require('../../config/database');
const { fechaChile, nombreDia } = require('../../utils/fechas');
const alertas = require('../alertas/alertas.service');

async function one(sql, params) {
  const [rows] = await pool.execute(sql, params);
  return rows[0] || {};
}

const numero = valor => Number(valor || 0);
const contado = "estado = 'CONFIRMADA' AND forma_pago = 'CONTADO'";
const mes = "BETWEEN ? AND CONCAT(LAST_DAY(?), ' 23:59:59.999999')";
const limites = periodo => [`${periodo}-01`, `${periodo}-01`];

async function ambosMeses(consultar, periodo, hoy) {
  const actual = hoy.slice(0, 7);
  const actualP = consultar(actual);
  return Promise.all([actualP, periodo === actual ? actualP : consultar(periodo)]);
}

async function ventas(empresa, periodo, hoy) {
  // Restar fechas de calendario, no bloques de 24 horas sobre el instante local.
  const dias = Array.from({length:7}, (_, i) => {
    const fecha = new Date(`${hoy}T00:00:00Z`);
    fecha.setUTCDate(fecha.getUTCDate() - 6 + i);
    return fecha.toISOString().slice(0,10);
  });
  const margen = async p => {
    const fila = await one(`SELECT SUM(m.margen) AS margen, SUM(m.venta_neta) AS neto
      FROM v_margen_venta m JOIN venta v ON v.id=m.venta_id AND v.empresa_id=m.empresa_id
      WHERE m.empresa_id = ? AND v.forma_pago='CONTADO' AND m.dia ${mes}`, [empresa,...limites(p)]);
    const valor = numero(fila.margen), neto = numero(fila.neto);
    return { valor: Math.round(valor), pct: neto ? Math.round(valor / neto * 1000) / 10 : 0 };
  };
  const [[filas], total, [actual, elegido], cobro] = await Promise.all([
    pool.execute(`SELECT DATE_FORMAT(fecha,'%Y-%m-%d') AS dia, SUM(total) AS total FROM venta
      WHERE empresa_id = ? AND ${contado} AND fecha >= ? AND fecha < DATE_ADD(?, INTERVAL 1 DAY)
      GROUP BY dia`, [empresa, dias[0], hoy]),
    one(`SELECT SUM(total) AS total FROM venta WHERE empresa_id = ? AND ${contado} AND fecha ${mes}`,
      [empresa,...limites(periodo)]),
    ambosMeses(margen, periodo, hoy),
    one(`SELECT SUM(cc.saldo) AS saldo, SUM(IF(cc.fecha_vencimiento < ?, cc.saldo, 0)) AS vencido
      FROM cuenta_por_cobrar cc JOIN cliente c ON c.id=cc.cliente_id AND c.empresa_id=cc.empresa_id
      JOIN venta v ON v.id=cc.venta_id AND v.empresa_id=cc.empresa_id
      WHERE cc.empresa_id = ? AND cc.estado IN ('PENDIENTE','PARCIAL')`, [hoy,empresa])
  ]);
  const porDia = new Map(filas.map(r => [r.dia,numero(r.total)]));
  const ventasSemana = dias.map(d => ({dia:nombreDia(d),total:porDia.get(d) || 0}));
  return { ventasSemana, ventasHoy:ventasSemana[6].total, ventasAyer:ventasSemana[5].total,
    ventasPeriodo:numero(total.total), margenMes:actual.valor, margenPct:actual.pct,
    margenPeriodo:elegido.valor, margenPctPeriodo:elegido.pct,
    porCobrar:numero(cobro.saldo), porCobrarVencido:numero(cobro.vencido) };
}

async function compras(empresa, periodo, hoy) {
  const total = p => one(`SELECT SUM(total) AS total FROM orden_compra
    WHERE empresa_id = ? AND estado='RECIBIDA' AND confirmacion_uuid IS NOT NULL AND fecha ${mes}`,
  [empresa,...limites(p)]);
  const [[actual, elegido], cuenta] = await Promise.all([
    ambosMeses(total, periodo, hoy),
    one(`SELECT SUM(cp.saldo) AS saldo FROM cuenta_por_pagar cp
      JOIN proveedor pr ON pr.id=cp.proveedor_id AND pr.empresa_id=cp.empresa_id
      LEFT JOIN documento_tributario dt ON dt.id=cp.documento_id AND dt.empresa_id=cp.empresa_id
      LEFT JOIN orden_compra oc ON oc.id=cp.orden_compra_id AND oc.empresa_id=cp.empresa_id
      WHERE cp.empresa_id = ? AND cp.estado IN ('PENDIENTE','PARCIAL')
        AND (cp.documento_id IS NULL OR dt.id IS NOT NULL)
        AND (cp.orden_compra_id IS NULL OR oc.id IS NOT NULL)`, [empresa])
  ]);
  return { comprasMes:numero(actual.total), comprasPeriodo:numero(elegido.total), porPagar:numero(cuenta.saldo) };
}

async function inventario(empresa, periodo, hoy) {
  const [avisos, stock] = await Promise.all([
    alertas.vigentes(empresa),
    one(`SELECT COUNT(*) AS sobre FROM producto p WHERE p.empresa_id = ? AND p.activo=1
      AND p.stock_maximo IS NOT NULL AND p.stock_maximo < COALESCE((
        SELECT SUM(s.cantidad) FROM stock_bodega s JOIN bodega b ON b.id=s.bodega_id AND b.empresa_id=p.empresa_id
        WHERE s.producto_id=p.id),0)`, [empresa])
  ]);
  const lotes = avisos.filter(a => a.tipo === 'VENCIMIENTO');
  const vencidos = lotes.filter(a => a.fechaLimite < hoy).length;
  return { bajoMinimo:avisos.filter(a => a.tipo === 'STOCK_MINIMO').length, sobrestock:numero(stock.sobre),
    lotesProximos:lotes.length-vencidos, lotesVencidos:vencidos };
}

async function documentos(empresa) {
  const r = await one(`SELECT periodo, SUM(estado_conciliacion = 'CONCILIADO') AS conciliados, COUNT(*) AS total
    FROM rcv_registro WHERE empresa_id = ? GROUP BY periodo ORDER BY periodo DESC LIMIT 1`, [empresa]);
  return { rcvConciliados:numero(r.conciliados), rcvTotal:numero(r.total), periodoRcv:r.periodo };
}

const grupos = { 'ventas:ver':ventas, 'compras:ver':compras, 'inventario:ver':inventario, 'documentos:ver':documentos };
async function getDashboard(empresa, seleccionado, permisos) {
  const hoy = fechaChile(), periodo = seleccionado ?? hoy.slice(0,7);
  const permitidos = Object.entries(grupos).filter(([permiso]) => permisos.includes(permiso));
  if (!permitidos.length) return {};
  const datos = await Promise.all(permitidos.map(([, consultar]) => consultar(empresa, periodo, hoy)));
  return Object.assign({ periodo }, ...datos);
}

module.exports = { getDashboard };
