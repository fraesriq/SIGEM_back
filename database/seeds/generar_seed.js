// Generador del seed de sigem_pyme: node generar_seed.js 001_seed_sigem_pyme.sql
// Produce SQL determinista y consistente (stock_bodega = kardex, lotes FIFO, IVA 19%).
const crypto = require('crypto');
const fs = require('fs');

// ---------- utilidades ----------
let seed = 20261202;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const rint = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = (a) => a[Math.floor(rnd() * a.length)];
const q = (v) => v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : "'" + String(v).replace(/\\/g, '\\\\').replace(/'/g, "''") + "'";
const addDays = (d, n) => { const t = new Date(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const iva = (n) => Math.round(n * 0.19);
const pad = (n, w) => String(n).padStart(w, '0');
const rutDv = (n) => { let s = 0, m = 2; for (const d of String(n).split('').reverse()) { s += d * m; m = m === 7 ? 2 : m + 1; } const r = 11 - (s % 11); return r === 11 ? '0' : r === 10 ? 'K' : String(r); };
const rut = (n) => `${n}-${rutDv(n)}`;
const ean13 = (base12) => { let s = 0; base12.split('').forEach((d, i) => { s += +d * (i % 2 ? 3 : 1); }); return base12 + ((10 - (s % 10)) % 10); };
const out = [];
const emit = (s) => out.push(s);
function insert(table, cols, rows, chunk = 40) {
  if (!rows.length) return;
  for (let i = 0; i < rows.length; i += chunk) {
    const part = rows.slice(i, i + chunk).map((r) => '  (' + r.map(q).join(', ') + ')').join(',\n');
    emit(`INSERT INTO ${table} (${cols.join(', ')}) VALUES\n${part};\n`);
  }
}

// ---------- datos maestros ----------
const EMP = { id: 1, rut: rut(76812345), razon: 'Minimarket Don Lucho SpA', fantasia: 'Minimarket Don Lucho' };
const HASH = '$2a$12$4TjlLwDejGzanKKHkdzgTuNXR5uFyRZC4PbN9AitP9QRHmtxzeKoG'; // demo1234
const ROLES = [
  ['ADMIN', 'Administrador', 'Acceso total al sistema', { usuarios: 'T', compras: 'T', inventario: 'T', ventas: 'T', documentos: 'T', reportes: 'T', parametros: 'T' }],
  ['ADMINISTRATIVO', 'Administrativo', 'Compras y documentos tributarios', { compras: 'M', documentos: 'M', ventas: 'V', inventario: 'V', reportes: 'V' }],
  ['BODEGA', 'Bodega', 'Recepción, conteos y control de inventario', { inventario: 'M', compras: 'V', reportes: 'V' }],
  ['VENTAS', 'Ventas', 'Punto de venta, cotizaciones y cobranza', { ventas: 'M', inventario: 'V', reportes: 'V' }],
  ['CONTADOR', 'Contador', 'Documentos, RCV y reportes contables', { documentos: 'M', reportes: 'M', ventas: 'V', inventario: 'V', compras: 'V' }],
];
const MODS = ['usuarios', 'compras', 'inventario', 'ventas', 'documentos', 'reportes', 'parametros'];
const ACC = ['ver', 'crear', 'editar', 'eliminar'];
const USERS = [
  [1, 'ADMIN', 'Camila Rojas', 'admin@minimarket.cl', 1, 0, null, '2026-12-02 08:47:12'],
  [2, 'ADMINISTRATIVO', 'Pedro Soto', 'administrativo@minimarket.cl', 1, 0, null, '2026-12-02 09:05:40'],
  [3, 'BODEGA', 'Luis Araya', 'bodega@minimarket.cl', 1, 0, null, '2026-12-02 07:58:03'],
  [4, 'VENTAS', 'Ana Muñoz', 'ventas@minimarket.cl', 1, 0, null, '2026-12-02 08:55:21'],
  [5, 'CONTADOR', 'Marta Vera', 'contador@minimarket.cl', 1, 0, null, '2026-12-01 18:10:44'],
  [6, 'VENTAS', 'Jorge Fuentes', 'jorge.fuentes@minimarket.cl', 1, 3, '2026-12-31 23:59:59', '2026-11-29 19:02:10'],
  [7, 'BODEGA', 'Rosa Pizarro', 'rosa.pizarro@minimarket.cl', 0, 0, null, '2026-10-30 17:45:00'],
];
const UNAME = Object.fromEntries(USERS.map((u) => [u[0], u[2]]));
const BODEGAS = [[1, 'Sala de ventas', 'Local, Av. Los Pajaritos 2450, Maipú'], [2, 'Bodega trasera', 'Patio posterior del local']];
const CATS = ['Lácteos', 'Abarrotes', 'Bebidas', 'Panadería', 'Limpieza', 'Conservas', 'Snacks', 'Legumbres', 'Huevos', 'Bebidas alcohólicas'];
// id, cat, nombre, costo, precio, min, max, perecible, targetSala, targetBodega, activo
const PRODS = [
  [1, 1, 'Leche entera 1L', 780, 1090, 30, 120, 1],
  [2, 2, 'Arroz grado 1 1kg', 1050, 1490, 25, 200, 0, 18, 0],
  [3, 2, 'Aceite maravilla 900ml', 1900, 2590, 20, 100, 0, 40, 24],
  [4, 3, 'Bebida cola 2L', 1600, 2290, 40, 150, 0, 90, 120],
  [5, 4, 'Pan de molde blanco 600g', 1500, 2190, 12, 50, 1],
  [6, 1, 'Yogurt batido frutilla 150g', 320, 490, 20, 80, 1],
  [7, 2, 'Fideos espagueti 400g', 600, 890, 30, 150, 0, 47, 30],
  [8, 5, 'Detergente líquido 3L', 4800, 6990, 10, 60, 0, 14, 12],
  [9, 2, 'Azúcar granulada 1kg', 900, 1290, 30, 150, 0, 45, 50],
  [10, 2, 'Harina sin polvos de hornear 1kg', 750, 1090, 20, 100, 0, 22, 18],
  [11, 2, 'Té negro 100 bolsitas', 1700, 2490, 10, 60, 0, 22, 0],
  [12, 2, 'Café instantáneo 170g', 3900, 5490, 8, 40, 0, 14, 0],
  [13, 1, 'Mantequilla con sal 250g', 1800, 2590, 15, 60, 1],
  [14, 1, 'Queso gauda laminado 250g', 2600, 3690, 10, 40, 1],
  [15, 9, 'Huevos color 12 unidades', 2900, 3990, 20, 80, 1],
  [16, 3, 'Agua mineral sin gas 1,6L', 550, 890, 30, 150, 0, 60, 60],
  [17, 3, 'Néctar durazno 1,5L', 900, 1390, 20, 100, 0, 24, 24],
  [18, 5, 'Papel higiénico doble hoja 4 rollos', 1900, 2790, 15, 80, 0, 21, 12],
  [19, 5, 'Lavalozas concentrado 750ml', 1200, 1890, 10, 60, 0, 6, 0],
  [20, 6, 'Atún lomitos en agua 160g', 1300, 1890, 20, 100, 0, 30, 24],
  [21, 8, 'Porotos negros 1kg', 1600, 2390, 10, 50, 0, 12, 0],
  [22, 8, 'Lentejas 6mm 1kg', 1500, 2190, 10, 50, 0, 19, 0],
  [23, 7, 'Galletas de vino 150g', 450, 690, 30, 120, 0, 48, 40],
  [24, 7, 'Papas fritas corte americano 230g', 1500, 2290, 20, 80, 0, 27, 0],
  [25, 10, 'Cerveza lager lata 470ml', 750, 1190, 48, 240, 0, 0, 0],
  [26, 3, 'Jugo en polvo naranja 35g (descontinuado)', 150, 250, 0, null, 0, 0, 0, 0],
];
const P = Object.fromEntries(PRODS.map((p) => [p[0], { id: p[0], cat: p[1], nombre: p[2], costo: p[3], precio: p[4], min: p[5], max: p[6], per: p[7], tS: p[8] ?? 0, tB: p[9] ?? 0, activo: p[10] ?? 1 }]));
const CLIENTES = [
  [1, 76123456, 'Almacén Don Pepe Ltda.', 'compras@almacendonpepe.cl', '+56 9 8123 4567', 'Calle Esquina Blanca 455, Maipú'],
  [2, 77555222, 'Panadería Sol Ltda.', 'pedidos@panaderiasol.cl', '+56 2 2557 1120', 'Av. 5 de Abril 3120, Estación Central'],
  [3, 65100200, 'Corporación Educacional Los Aromos (Casino)', 'casino@colegiolosaromos.cl', '+56 2 2744 9010', 'Av. Lo Errázuriz 1800, Cerrillos'],
  [4, 76345678, 'Restaurante El Fogón SpA', 'administracion@elfogon.cl', '+56 9 7654 3210', 'Av. Pajaritos 1987, Maipú'],
  [5, 76234567, 'Jardín Infantil Pequeños Pasos SpA', 'direccion@pequenospasos.cl', '+56 2 2531 7788', 'Pasaje Los Talaveras 233, Maipú'],
  [6, 77012345, 'Botillería La Esquina Ltda.', 'botilleria.laesquina@gmail.com', '+56 9 6611 2233', 'Av. Américo Vespucio 1450, Pudahuel'],
  [7, 76458901, 'Comercial Santa Rosa Ltda.', 'contacto@comsantarosa.cl', '+56 2 2638 4400', 'Santa Rosa 2201, Santiago'],
  [8, 15876432, 'María José González Tapia', 'mjgonzalez.t@gmail.com', '+56 9 9345 1276', 'Los Aromos 1180, Maipú'],
];
const CLI = Object.fromEntries(CLIENTES.map((c) => [c[0], { id: c[0], rut: rut(c[1]), nombre: c[2] }]));
const PROVS = [
  [1, 76555123, 'Lácteos del Sur S.A.', 'Rodrigo Henríquez', 'ventas@lacteosdelsur.cl', '+56 64 223 4410', 'Ruta U-55 km 3, Osorno', 30],
  [2, 77123456, 'Distribuidora Andina Ltda.', 'Paola Cárdenas', 'pcardenas@distandina.cl', '+56 2 2948 1200', 'Av. Presidente Eduardo Frei Montalva 9950, Quilicura', 45],
  [3, 78111222, 'Bebidas Pacífico S.A.', 'Mauricio Lagos', 'mlagos@bebidaspacifico.cl', '+56 2 2641 7000', 'Camino Lo Boza 120, Pudahuel', 30],
  [4, 76987654, 'Panificadora Trigal SpA', 'Hernán Olivares', 'pedidos@trigal.cl', '+56 2 2859 3344', 'Av. Portales 655, San Bernardo', 15],
  [5, 77890123, 'Comercial Limpiomax Ltda.', 'Carolina Ríos', 'ventas@limpiomax.cl', '+56 2 2738 5520', 'Camino a Noviciado 4300, Lampa', 30],
  [6, 77654321, 'Importadora del Mar SpA', 'Felipe Navarro', 'fnavarro@importadoradelmar.cl', '+56 35 221 8890', 'Av. Barros Luco 1890, San Antonio', 60],
];
const PRV = Object.fromEntries(PROVS.map((p) => [p[0], { id: p[0], rut: rut(p[1]), nombre: p[2], dias: p[7] }]));

// ---------- órdenes de compra y recepciones ----------
// lines: [prod, cant, costo, recibida, venceLote]
const OCS = [
  { id: 1, num: 42, prov: 1, user: 2, fecha: '2026-10-20', estado: 'RECIBIDA', lines: [[1, 96, 780, 96, '2026-12-20'], [6, 60, 320, 60, '2026-11-25'], [13, 24, 1800, 24, '2027-01-15'], [14, 24, 2600, 24, '2026-12-28']], rec: { id: 1, fecha: '2026-10-22 09:30:00', bod: 1, user: 3, folio: 20118 } },
  { id: 2, num: 43, prov: 5, user: 2, fecha: '2026-10-24', estado: 'RECIBIDA', lines: [[8, 24, 4800, 24], [18, 36, 1900, 36], [19, 24, 1200, 24]], rec: { id: 2, fecha: '2026-10-27 10:15:00', bod: 2, user: 3, folio: 5521 } },
  { id: 3, num: 44, prov: 3, user: 2, fecha: '2026-11-02', estado: 'RECIBIDA', lines: [[4, 120, 1600, 120], [16, 60, 550, 60], [17, 48, 900, 48]], rec: { id: 3, fecha: '2026-11-04 08:40:00', bod: 2, user: 3, folio: 1290 } },
  { id: 4, num: 45, prov: 2, user: 2, fecha: '2026-11-06', estado: 'RECIBIDA_PARCIAL', lines: [[2, 60, 1050, 20], [3, 24, 1900, 0], [7, 40, 600, 40], [9, 50, 900, 50]], rec: { id: 4, fecha: '2026-11-10 11:20:00', bod: 2, user: 3, folio: 8841 }, obs: 'Proveedor despachó arroz parcial; aceite queda pendiente' },
  { id: 5, num: 46, prov: 4, user: 2, fecha: '2026-11-08', estado: 'RECIBIDA', lines: [[5, 30, 1500, 30, '2026-11-20'], [15, 30, 2900, 30, '2026-12-05']], rec: { id: 5, fecha: '2026-11-10 07:50:00', bod: 1, user: 3, folio: 3307 } },
  { id: 6, num: 47, prov: 1, user: 2, fecha: '2026-11-22', estado: 'RECIBIDA', lines: [[1, 48, 780, 48, '2027-01-05'], [6, 48, 320, 48, '2026-12-12']], rec: { id: 6, fecha: '2026-11-24 09:10:00', bod: 1, user: 3, folio: 20342 } },
  { id: 7, num: 48, prov: 2, user: 2, fecha: '2026-11-24', estado: 'RECIBIDA', lines: [[21, 12, 1600, 12], [22, 20, 1500, 20], [12, 12, 3900, 12], [11, 12, 1700, 12], [10, 30, 750, 30]], rec: { id: 7, fecha: '2026-11-26 10:05:00', bod: 2, user: 3, folio: 8902 } },
  { id: 8, num: 49, prov: 4, user: 2, fecha: '2026-11-26', estado: 'RECIBIDA', lines: [[5, 15, 1500, 15, '2026-12-08'], [15, 30, 2900, 30, '2026-12-18']], rec: { id: 8, fecha: '2026-11-28 07:45:00', bod: 1, user: 3, folio: 3398 } },
  { id: 9, num: 50, prov: 3, user: 2, fecha: '2026-11-28', estado: 'ANULADA', lines: [[25, 96, 750, 0]], obs: 'Anulada: el proveedor informó quiebre de stock' },
  { id: 10, num: 51, prov: 1, user: 2, fecha: '2026-12-01', estado: 'EMITIDA', lines: [[1, 150, 780, 0], [6, 100, 320, 0], [13, 24, 1800, 0]] },
  { id: 11, num: 52, prov: 6, user: 1, fecha: '2026-12-02', estado: 'BORRADOR', lines: [[20, 48, 1300, 0], [24, 24, 1500, 0], [23, 60, 450, 0]], obs: 'Revisar precios antes de emitir' },
];

// ---------- ventas ----------
// ventas a crédito (con factura) y una anulada
const CREDIT = [
  { key: 'CV1', fecha: '2026-10-27 11:15:00', cli: 1, user: 4, lines: [[1, 20], [2, 10], [3, 6]], plazo: 14, folio: 1501 },
  { key: 'CV2', fecha: '2026-11-05 10:30:00', cli: 2, user: 4, lines: [[9, 20], [10, 20], [13, 6]], plazo: 15, folio: 1502 },
  { key: 'CV3', fecha: '2026-11-10 12:00:00', cli: 4, user: 4, lines: [[3, 10], [2, 10], [4, 12]], plazo: 15, folio: 1503 },
  { key: 'CV4', fecha: '2026-11-18 16:00:00', cli: 6, user: 4, lines: [[4, 12], [17, 12]], plazo: 30, folio: 1504, anulada: '2026-11-18 17:30:00' },
  { key: 'CV5', fecha: '2026-11-20 09:45:00', cli: 3, user: 4, lines: [[3, 20], [7, 30], [2, 15], [20, 24]], plazo: 15, folio: 1505 },
  { key: 'CV6', fecha: '2026-11-28 11:00:00', cli: 7, user: 4, lines: [[8, 6], [18, 12], [19, 6]], plazo: 30, folio: 1506 },
  { key: 'CV7', fecha: '2026-12-01 15:20:00', cli: 1, user: 4, lines: [[7, 20], [11, 6], [12, 4]], plazo: 30, folio: 1507 },
];
// ventas contado aleatorias (boletas emitidas en el POS externo)
const SALEABLE = PRODS.filter((p) => p[0] !== 26).map((p) => p[0]);
const CASH = [];
for (let d = '2026-11-01'; d <= '2026-12-02'; d = addDays(d, 1)) {
  const dow = new Date(d + 'T12:00:00Z').getUTCDay();
  const n = dow === 6 || dow === 0 ? rint(4, 5) : rint(2, 4);
  const times = Array.from({ length: n }, () => `${pad(rint(9, 20), 2)}:${pad(rint(0, 59), 2)}:${pad(rint(0, 59), 2)}`).sort();
  for (const t of times) {
    const nl = rint(1, 4);
    const used = new Set(); const lines = [];
    for (let i = 0; i < nl; i++) { const p = pick(SALEABLE); if (used.has(p)) continue; used.add(p); lines.push([p, rint(1, 3)]); }
    const r = rnd();
    CASH.push({ fecha: `${d} ${t}`, cli: rnd() < 0.08 ? 8 : null, user: d <= '2026-11-29' && rnd() < 0.3 ? 6 : 4, medio: r < 0.45 ? 'EFECTIVO' : r < 0.9 ? 'TARJETA' : 'TRANSFERENCIA', lines });
  }
}

// ---------- otros eventos de inventario ----------
const TRASPASOS = [
  ['2026-10-28 08:30:00', 8, 12], ['2026-10-28 08:30:00', 18, 24], ['2026-10-28 08:30:00', 19, 24],
  ['2026-11-05 08:15:00', 4, 48], ['2026-11-05 08:15:00', 16, 30], ['2026-11-05 08:15:00', 17, 24],
  ['2026-11-11 08:20:00', 2, 20], ['2026-11-11 08:20:00', 7, 20], ['2026-11-11 08:20:00', 9, 25],
  ['2026-11-15 08:10:00', 3, 12], ['2026-11-20 08:05:00', 4, 36],
  ['2026-11-27 08:30:00', 21, 12], ['2026-11-27 08:30:00', 22, 20], ['2026-11-27 08:30:00', 12, 12], ['2026-11-27 08:30:00', 11, 12], ['2026-11-27 08:30:00', 10, 12],
];
const CONTEOS = [
  { id: 1, fecha: '2026-11-14 18:05:00', bod: 1, user: 3, estado: 'AJUSTADO', obs: 'Conteo semanal sala de ventas (merma)', lines: [[5, -3], [6, -2], [1, 0], [2, 0], [3, 1], [7, 0]] },
  { id: 2, fecha: '2026-12-01 19:00:00', bod: 2, user: 3, estado: 'CERRADO', obs: 'Conteo mensual bodega trasera, pendiente de ajuste', lines: [[4, 0], [16, 0], [23, -2], [20, 0], [9, -1]] },
];
const MERMAS = [['2026-11-21 08:00:00', 5, 1], ['2026-11-26 08:00:00', 6, 1], ['2026-12-06 08:00:00', 15, 1]]; // fecha, prod, bodega (vencidos antes de fecha)
const DEVCOMPRA = [['2026-11-05 09:00:00', 4, 2, 6, 'Botellas dañadas en el despacho (NC 441)']];

// ---------- simulación ----------
function buildEvents() {
  const ev = [];
  for (const oc of OCS) if (oc.rec) ev.push({ t: oc.rec.fecha, k: 'REC', oc });
  for (const v of CREDIT) { ev.push({ t: v.fecha, k: 'VENTA', v }); if (v.anulada) ev.push({ t: v.anulada, k: 'ANULA', v }); }
  for (const v of CASH) ev.push({ t: v.fecha, k: 'VENTA', v });
  for (const x of TRASPASOS) ev.push({ t: x[0], k: 'TRAS', p: x[1], qty: x[2] });
  for (const c of CONTEOS) ev.push({ t: c.fecha, k: 'CONTEO', c });
  for (const m of MERMAS) if (m[0] <= '2026-12-02 23:59:59') ev.push({ t: m[0], k: 'MERMA', p: m[1], b: m[2] });
  for (const x of DEVCOMPRA) ev.push({ t: x[0], k: 'DEVC', p: x[1], b: x[2], qty: x[3], motivo: x[4] });
  return ev.sort((a, b) => (a.t < b.t ? -1 : a.t > b.t ? 1 : 0));
}

function simulate(initial) {
  const bal = {}; const minp = {}; const lots = []; const movs = []; const recDet = []; const ventas = []; const vdet = []; const conteoDet = [];
  const key = (p, b) => `${p}_${b}`;
  const B = (p, b) => bal[key(p, b)] || 0;
  const mv = (fecha, p, b, tipo, qty, costo, refT, refId, motivo, user, lote) => {
    const sign = ['ENTRADA_COMPRA', 'AJUSTE_POSITIVO', 'TRASPASO_ENTRADA', 'DEVOLUCION_VENTA'].includes(tipo) ? 1 : -1;
    bal[key(p, b)] = B(p, b) + sign * qty;
    minp[key(p, b)] = Math.min(minp[key(p, b)] ?? 0, bal[key(p, b)]);
    movs.push({ fecha, p, b, tipo, qty, costo, refT, refId, motivo, user, lote, saldo: bal[key(p, b)] });
  };
  const consume = (p, b, qty, date) => { // FIFO por vencimiento, solo lotes no vencidos
    const res = []; let need = qty;
    for (const l of lots.filter((l) => l.p === p && l.b === b && l.cant > 0 && l.vence >= date.slice(0, 10)).sort((a, c) => (a.vence < c.vence ? -1 : 1))) {
      if (!need) break; const take = Math.min(need, l.cant); l.cant -= take; need -= take; res.push([l, take]);
    }
    return res;
  };
  // inventario inicial (solo no perecibles)
  for (const [k, qty] of Object.entries(initial)) if (qty > 0) { const [p, b] = k.split('_').map(Number); mv('2026-10-01 08:00:00', p, b, 'AJUSTE_POSITIVO', qty, P[p].costo, 'MANUAL', null, 'Inventario inicial al poner en marcha SIGEM', 1, null); }
  let ventaSeq = 0; let boleta = 52001; let lotSeq = 0;
  for (const e of buildEvents()) {
    if (e.k === 'REC') {
      const { oc } = e; const r = oc.rec;
      for (const [p, , costo, recib, vence] of oc.lines) {
        if (!recib) continue;
        let lote = null;
        if (vence) { lote = { id: ++lotSeq, p, b: r.bod, codigo: `L${r.fecha.slice(2, 4)}${r.fecha.slice(5, 7)}${r.fecha.slice(8, 10)}-${pad(p, 3)}`, vence, cant: recib }; lots.push(lote); }
        recDet.push({ rec: r.id, p, cant: recib, costo, lote: lote && lote.id });
        mv(r.fecha, p, r.bod, 'ENTRADA_COMPRA', recib, costo, 'RECEPCION', r.id, `Recepción OC-${pad(oc.num, 4)}`, r.user, lote && lote.id);
      }
    } else if (e.k === 'VENTA') {
      const v = e.v; const lines = [];
      for (const [p, cant] of v.lines) {
        if (P[p].per) {
          const parts = consume(p, 1, cant, v.fecha);
          for (const [l, take] of parts) lines.push({ p, cant: take, lote: l.id });
        } else lines.push({ p, cant, lote: null });
      }
      if (!lines.length) continue;
      const id = ++ventaSeq; v.id = id;
      let total = 0;
      for (const ln of lines) {
        total += ln.cant * P[ln.p].precio;
        vdet.push({ venta: id, p: ln.p, cant: ln.cant, precio: P[ln.p].precio, costo: P[ln.p].costo, lote: ln.lote });
        mv(v.fecha, ln.p, 1, 'SALIDA_VENTA', ln.cant, P[ln.p].costo, 'VENTA', id, `Venta V-${1000 + id}`, v.user, ln.lote);
      }
      const neto = Math.round(total / 1.19);
      ventas.push({ id, num: 1000 + id, v, total, neto, iva: total - neto, credito: !!v.key, folioExt: v.key ? null : `B-${boleta++}`, lines: vdet.filter((d) => d.venta === id) });
    } else if (e.k === 'ANULA') {
      const vt = ventas.find((x) => x.v === e.v);
      for (const d of vt.lines) {
        if (d.lote) lots.find((l) => l.id === d.lote).cant += d.cant;
        mv(e.t, d.p, 1, 'DEVOLUCION_VENTA', d.cant, d.costo, 'VENTA', vt.id, `Anulación venta V-${vt.num}`, 4, d.lote);
      }
    } else if (e.k === 'TRAS') {
      mv(e.t, e.p, 2, 'TRASPASO_SALIDA', e.qty, P[e.p].costo, 'TRASPASO', null, 'Traspaso Bodega trasera → Sala de ventas', 3, null);
      mv(e.t, e.p, 1, 'TRASPASO_ENTRADA', e.qty, P[e.p].costo, 'TRASPASO', null, 'Traspaso Bodega trasera → Sala de ventas', 3, null);
    } else if (e.k === 'CONTEO') {
      const c = e.c;
      for (const [p, diff] of c.lines) {
        const sis = B(p, c.bod);
        conteoDet.push({ conteo: c.id, p, sis, cont: sis + diff, diff });
        if (c.estado !== 'AJUSTADO' || !diff) continue;
        if (diff < 0 && P[p].per) {
          for (const [l, take] of consume(p, c.bod, -diff, c.fecha)) mv(c.fecha, p, c.bod, 'AJUSTE_NEGATIVO', take, P[p].costo, 'CONTEO', c.id, `Conteo #${c.id} (merma)`, c.user, l.id);
        } else mv(c.fecha, p, c.bod, diff > 0 ? 'AJUSTE_POSITIVO' : 'AJUSTE_NEGATIVO', Math.abs(diff), P[p].costo, 'CONTEO', c.id, `Conteo #${c.id}`, c.user, null);
      }
    } else if (e.k === 'MERMA') {
      for (const l of lots.filter((l) => l.p === e.p && l.b === e.b && l.cant > 0 && l.vence < e.t.slice(0, 10))) {
        mv(e.t, e.p, e.b, 'AJUSTE_NEGATIVO', l.cant, P[e.p].costo, 'MANUAL', null, `Merma por vencimiento lote ${l.codigo}`, 3, l.id); l.cant = 0;
      }
    } else if (e.k === 'DEVC') {
      mv(e.t, e.p, e.b, 'DEVOLUCION_COMPRA', e.qty, P[e.p].costo, 'MANUAL', null, e.motivo, 3, null);
    }
  }
  return { bal, minp, lots, movs, recDet, ventas, vdet, conteoDet };
}

// pasada 1: calcular inventario inicial para llegar a los stocks objetivo
const s1 = simulate({});
const initial = {};
for (const p of Object.values(P)) {
  if (p.per) continue;
  for (const [b, target] of [[1, p.tS], [2, p.tB]]) {
    const k = `${p.id}_${b}`; const net = s1.bal[k] || 0; const minp = s1.minp[k] || 0;
    initial[k] = Math.max(target - net, -minp, 0);
  }
}
const S = simulate(initial);
// chequeos
const warn = [];
for (const [k, v] of Object.entries(S.bal)) if (v < 0) warn.push(`saldo negativo ${k}=${v}`);
for (const m of S.movs) if (m.saldo < 0) warn.push(`saldo negativo en movimiento ${m.p}/${m.b} ${m.fecha}`);
for (const l of S.lots) { const st = S.bal[`${l.p}_${l.b}`]; if (l.cant > st) warn.push(`lote ${l.codigo} > stock`); }
for (const p of Object.values(P)) { if (p.per) continue; const f1 = S.bal[`${p.id}_1`] || 0, f2 = S.bal[`${p.id}_2`] || 0; if (f1 !== p.tS || f2 !== p.tB) warn.push(`objetivo no alcanzado ${p.nombre}: ${f1}/${f2} vs ${p.tS}/${p.tB}`); }
for (const p of Object.values(P)) if (p.per) { const lsum = S.lots.filter((l) => l.p === p.id).reduce((a, l) => a + l.cant, 0); if (lsum !== (S.bal[`${p.id}_1`] || 0)) warn.push(`lotes != stock ${p.nombre}`); }

// ---------- documentos tributarios ----------
const docs = []; const docDet = [];
const today = '2026-12-02';
const xmlFor = (d, lines) => `<?xml version="1.0" encoding="UTF-8"?>\n<DTE version="1.0"><Documento ID="T${d.tipo}F${d.folio}"><Encabezado><IdDoc><TipoDTE>${d.tipo}</TipoDTE><Folio>${d.folio}</Folio><FchEmis>${d.fecha}</FchEmis></IdDoc><Emisor><RUTEmisor>${d.rutE}</RUTEmisor><RznSoc>${d.nomE}</RznSoc></Emisor><Receptor><RUTRecep>${d.rutR}</RUTRecep><RznSocRecep>${d.nomR}</RznSocRecep></Receptor><Totales><MntNeto>${d.neto}</MntNeto><TasaIVA>19</TasaIVA><IVA>${d.iva}</IVA><MntTotal>${d.total}</MntTotal></Totales></Encabezado>${lines.map((l, i) => `<Detalle><NroLinDet>${i + 1}</NroLinDet><NmbItem>${l.desc}</NmbItem><QtyItem>${l.cant}</QtyItem><PrcItem>${l.precio}</PrcItem><MontoItem>${l.cant * l.precio}</MontoItem></Detalle>`).join('')}</Documento></DTE>`;
function addDoc(o) {
  const d = { id: docs.length + 1, ...o };
  d.iva = o.iva ?? iva(d.neto); d.total = o.total ?? d.neto + d.iva;
  docs.push(d);
  (o.lines || []).forEach((l, i) => docDet.push({ doc: d.id, linea: i + 1, p: l.p, desc: l.desc, cant: l.cant, precio: l.precio }));
  d.xml = o.lines ? xmlFor(d, o.lines) : null;
  return d;
}
const IMP = { XML_OCT: 1, XML_NOV: 2, RCVC_OCT: 3, RCVC_NOV: 4, RCVV_NOV: 5, XML_VTA: 6, RCVV_OCT: 7 };
// compras: una factura por recepción
const docByOc = {};
for (const oc of OCS) {
  if (!oc.rec) continue;
  const lines = oc.lines.filter((l) => l[3]).map(([p, , costo, recib]) => ({ p, desc: P[p].nombre, cant: recib, precio: costo }));
  const neto = lines.reduce((a, l) => a + l.cant * l.precio, 0);
  const pr = PRV[oc.prov];
  docByOc[oc.id] = addDoc({ origen: 'COMPRA', tipo: 33, folio: oc.rec.folio, rutE: pr.rut, nomE: pr.nombre, rutR: EMP.rut, nomR: EMP.razon, prov: oc.prov, cli: null, fecha: oc.rec.fecha.slice(0, 10), neto, estado: 'VINCULADO', imp: oc.rec.fecha < '2026-11-01' ? IMP.XML_OCT : IMP.XML_NOV, lines, oc: oc.id });
}
const nc441 = addDoc({ origen: 'COMPRA', tipo: 61, folio: 441, rutE: PRV[3].rut, nomE: PRV[3].nombre, rutR: EMP.rut, nomR: EMP.razon, prov: 3, cli: null, fecha: '2026-11-06', neto: 6 * 1600, estado: 'VINCULADO', imp: IMP.XML_NOV, lines: [{ p: 4, desc: 'Bebida cola 2L (devolución por daño)', cant: 6, precio: 1600 }] });
const guia = addDoc({ origen: 'COMPRA', tipo: 52, folio: 20331, rutE: PRV[1].rut, nomE: PRV[1].nombre, rutR: EMP.rut, nomR: EMP.razon, prov: 1, cli: null, fecha: '2026-11-24', neto: 48 * 780 + 48 * 320, estado: 'IMPORTADO', imp: IMP.XML_NOV, lines: [{ p: 1, desc: 'Leche entera 1L', cant: 48, precio: 780 }, { p: 6, desc: 'Yogurt batido frutilla 150g', cant: 48, precio: 320 }] });
const anulada = addDoc({ origen: 'COMPRA', tipo: 33, folio: 5530, rutE: PRV[5].rut, nomE: PRV[5].nombre, rutR: EMP.rut, nomR: EMP.razon, prov: 5, cli: null, fecha: '2026-10-28', neto: 12 * 4800, estado: 'ANULADO', imp: IMP.XML_OCT, lines: [{ p: 8, desc: 'Detergente líquido 3L', cant: 12, precio: 4800 }] });
// ventas a crédito: factura emitida por la empresa
const docByVenta = {};
for (const vt of S.ventas.filter((x) => x.credito)) {
  const c = CLI[vt.v.cli];
  const lines = vt.lines.map((l) => ({ p: l.p, desc: P[l.p].nombre, cant: l.cant, precio: Math.round(l.precio / 1.19) }));
  const d = addDoc({ origen: 'VENTA', tipo: 33, folio: vt.v.folio, rutE: EMP.rut, nomE: EMP.razon, rutR: c.rut, nomR: c.nombre, prov: null, cli: c.id, fecha: vt.v.fecha.slice(0, 10), neto: vt.neto, iva: vt.iva, total: vt.total, estado: vt.v.anulada ? 'ANULADO' : 'VINCULADO', imp: IMP.XML_VTA, lines });
  docByVenta[vt.id] = d;
}

// ---------- SQL ----------
emit(`-- =====================================================================
-- SIGEM PyME · Datos de prueba para la base sigem_pyme (MySQL 8)
-- Generado el ${today}. Empresa demo: ${EMP.razon} (RUT ${EMP.rut}), Maipú.
--
-- QUÉ TRAE
--   * 1 empresa, 2 bodegas, 10 categorías, 26 productos (6 perecibles con lotes).
--   * 7 usuarios (5 roles). Contraseña de todos: demo1234 (bcrypt cost 12).
--     Jorge Fuentes está BLOQUEADO (3 intentos) y Rosa Pizarro INACTIVA.
--   * 8 clientes y 6 proveedores con RUT válidos (módulo 11, formato SII sin puntos).
--   * 11 órdenes de compra en todos los estados, 8 recepciones, ${S.ventas.length} ventas
--     (${S.ventas.filter((v) => v.credito).length} a crédito con factura, 1 anulada), 5 cotizaciones,
--     cuentas por cobrar/pagar con cobros y pagos parciales, 2 conteos físicos.
--   * Kardex completo (${S.movs.length} movimientos) que cuadra con stock_bodega y lotes.
--   * Documentos tributarios (facturas, NC, guía), importaciones, RCV oct/nov 2026
--     con casos CONCILIADO / DIFERENCIA_MONTO / SIN_DOCUMENTO / PENDIENTE.
--   * Alertas, bitácora y parámetros.
--
-- CASOS DE PRUEBA QUE QUEDAN ARMADOS (al ${today})
--   * Bajo mínimo: ${Object.values(P).filter((p) => p.activo && p.min && ((S.bal[p.id + '_1'] || 0) + (S.bal[p.id + '_2'] || 0)) < p.min).map((p) => `${p.nombre} (${(S.bal[p.id + '_1'] || 0) + (S.bal[p.id + '_2'] || 0)}/${p.min})`).join(', ')}.
--   * Sobrestock: Bebida cola 2L (210 vs máx 150).
--   * Por vencer: Pan de molde (08-12), Yogurt (12-12), Huevos (05-12 y 18-12).
--   * OC-0045 RECIBIDA_PARCIAL → es la "recepción pendiente".
--   * CxC vencidas: Almacén Don Pepe y Panadería Sol. CxP vencida: Limpiomax.
--
-- CÓMO CORRERLO
--   Pensado para tablas VACÍAS (usa ids explícitos). Revisa primero con:
--     SELECT COUNT(*) FROM empresa; SELECT COUNT(*) FROM producto; SELECT COUNT(*) FROM venta;
--   Los catálogos (rol, permiso, rol_permiso, tipo_documento) usan INSERT IGNORE,
--   así que no chocan si ya estaban cargados.
--   En DBeaver: Alt+X (ejecutar script). Todo va en una transacción.
--
-- CONVENCIONES
--   * Montos en CLP sin decimales. precio_venta y venta.total incluyen IVA;
--     costos y OC son netos (IVA 19% aparte).
--   * Stock de venta en bodega 1 (Sala de ventas); bodega 2 es la bodega trasera.
-- =====================================================================

SET NAMES utf8mb4;
START TRANSACTION;
`);

emit('-- 1. Empresa');
insert('empresa', ['id', 'rut', 'razon_social', 'nombre_fantasia', 'giro', 'direccion', 'comuna', 'telefono', 'email', 'activa'],
  [[1, EMP.rut, EMP.razon, EMP.fantasia, 'Venta al por menor en comercios de alimentos (minimarket)', 'Av. Los Pajaritos 2450', 'Maipú', '+56 2 2531 4870', 'contacto@minimarket.cl', 1]]);

emit('-- 2. Catálogos: roles, permisos y tipos de documento SII');
emit('INSERT IGNORE INTO rol (codigo, nombre, descripcion) VALUES\n' + ROLES.map((r) => `  (${q(r[0])}, ${q(r[1])}, ${q(r[2])})`).join(',\n') + ';\n');
emit('INSERT IGNORE INTO permiso (id, modulo, accion) VALUES\n' + MODS.flatMap((m, i) => ACC.map((a, j) => `  (${i * 4 + j + 1}, ${q(m)}, ${q(a)})`)).join(',\n') + ';\n');
const rp = [];
for (const [cod, , , m] of ROLES) for (const mod of MODS) { const n = m[mod]; if (!n) continue; const acc = n === 'T' ? ACC : n === 'M' ? ACC.slice(0, 3) : ACC.slice(0, 1); for (const a of acc) rp.push(`(r.codigo = ${q(cod)} AND p.modulo = ${q(mod)} AND p.accion = ${q(a)})`); }
emit(`INSERT IGNORE INTO rol_permiso (rol_id, permiso_id)\nSELECT r.id, p.id FROM rol r JOIN permiso p\nWHERE ${rp.join('\n   OR ')};\n`);
emit(`INSERT IGNORE INTO tipo_documento (codigo, nombre, afecto_iva) VALUES
  (33, 'Factura electrónica', 1),
  (34, 'Factura no afecta o exenta electrónica', 0),
  (39, 'Boleta electrónica', 1),
  (41, 'Boleta exenta electrónica', 0),
  (46, 'Factura de compra electrónica', 1),
  (52, 'Guía de despacho electrónica', 1),
  (56, 'Nota de débito electrónica', 1),
  (61, 'Nota de crédito electrónica', 1);
`);

emit('-- 3. Usuarios (contraseña demo1234)');
emit('INSERT INTO usuario (id, empresa_id, rol_id, nombre, email, password_hash, activo, intentos_fallidos, bloqueado_hasta, ultimo_login, creado_en) VALUES\n' +
  USERS.map((u) => `  (${u[0]}, 1, (SELECT id FROM rol WHERE codigo = ${q(u[1])}), ${q(u[2])}, ${q(u[3])}, ${q(HASH)}, ${u[4]}, ${u[5]}, ${q(u[6])}, ${q(u[7])}, '2026-09-28 10:00:00')`).join(',\n') + ';\n');

emit('-- 4. Bodegas, categorías y parámetros');
insert('bodega', ['id', 'empresa_id', 'nombre', 'ubicacion', 'activa'], BODEGAS.map((b) => [b[0], 1, b[1], b[2], 1]));
insert('categoria', ['id', 'empresa_id', 'nombre'], CATS.map((c, i) => [i + 1, 1, c]));
insert('parametro_empresa', ['id', 'empresa_id', 'clave', 'valor', 'descripcion'], [
  [1, 1, 'dias_alerta_vencimiento', '7', 'Días de anticipación para avisar productos por vencer'],
  [2, 1, 'umbral_sobrestock_pct', '120', 'Porcentaje sobre el stock máximo para alertar sobrestock'],
  [3, 1, 'nombre_fantasia', EMP.fantasia, 'Nombre comercial que se muestra en reportes'],
  [4, 1, 'tasa_iva_pct', '19', 'Tasa de IVA vigente'],
  [5, 1, 'max_intentos_login', '3', 'Intentos fallidos antes de bloquear la cuenta'],
  [6, 1, 'minutos_bloqueo', '15', 'Minutos que dura el bloqueo por intentos fallidos'],
  [7, 1, 'dias_vigencia_cotizacion', '15', 'Vigencia por defecto de una cotización'],
  [8, 1, 'bodega_venta_id', '1', 'Bodega desde la que descuenta stock el punto de venta'],
]);

emit('-- 5. Productos');
insert('producto', ['id', 'empresa_id', 'categoria_id', 'codigo', 'codigo_barras', 'nombre', 'descripcion', 'unidad_medida', 'costo_promedio', 'precio_venta', 'afecto_iva', 'stock_minimo', 'stock_maximo', 'controla_vencimiento', 'activo', 'creado_en'],
  Object.values(P).map((p) => [p.id, 1, p.cat, `P${pad(p.id, 4)}`, ean13('7801234' + pad(p.id, 5)), p.nombre, null, 'UN', p.costo, p.precio, 1, p.min, p.max, p.per, p.activo, '2026-09-30 15:00:00']));

emit('-- 6. Clientes y proveedores');
insert('cliente', ['id', 'empresa_id', 'rut', 'razon_social', 'email', 'telefono', 'direccion', 'activo', 'creado_en'],
  CLIENTES.map((c) => [c[0], 1, rut(c[1]), c[2], c[3], c[4], c[5], 1, '2026-10-01 10:00:00']));
insert('proveedor', ['id', 'empresa_id', 'rut', 'razon_social', 'contacto_nombre', 'email', 'telefono', 'direccion', 'dias_pago', 'activo', 'creado_en'],
  PROVS.map((p) => [p[0], 1, rut(p[1]), p[2], p[3], p[4], p[5], p[6], p[7], 1, '2026-10-01 10:00:00']));

emit('-- 7. Importaciones de archivos (XML DTE y RCV)');
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const imps = [
  [IMP.XML_OCT, 2, 'XML_DTE', 'dte_compras_2026-10.zip', '2026-10', 3, 3, 0, '2026-11-03 10:12:00'],
  [IMP.XML_NOV, 2, 'XML_DTE', 'dte_compras_2026-11.zip', '2026-11', 9, 8, 1, '2026-12-01 16:40:00'],
  [IMP.RCVC_OCT, 5, 'RCV_COMPRAS', 'rcv_compras_2026-10.csv', '2026-10', 2, 2, 0, '2026-11-05 09:30:00'],
  [IMP.RCVC_NOV, 5, 'RCV_COMPRAS', 'rcv_compras_2026-11.csv', '2026-11', 11, 9, 2, '2026-12-02 10:05:00'],
  [IMP.RCVV_NOV, 5, 'RCV_VENTAS', 'rcv_ventas_2026-11.csv', '2026-11', 5, 5, 0, '2026-12-02 10:07:00'],
  [IMP.XML_VTA, 2, 'XML_DTE', 'dte_ventas_emitidas_2026-10_2026-12.zip', null, 7, 7, 0, '2026-12-01 17:00:00'],
  [IMP.RCVV_OCT, 5, 'RCV_VENTAS', 'rcv_ventas_2026-10.csv', '2026-10', 1, 1, 0, '2026-11-05 09:35:00'],
];
insert('importacion_archivo', ['id', 'empresa_id', 'usuario_id', 'tipo', 'nombre_archivo', 'hash_sha256', 'periodo', 'registros_total', 'registros_ok', 'registros_error', 'fecha'],
  imps.map((i) => [i[0], 1, i[1], i[2], i[3], sha(i[3]), i[4], i[5], i[6], i[7], i[8]]));
insert('importacion_error', ['id', 'importacion_id', 'linea', 'codigo_error', 'mensaje'], [
  [1, IMP.XML_NOV, null, 'FOLIO_DUPLICADO', 'El folio 8841 (tipo 33) de 77123456-9 ya fue importado'],
  [2, IMP.RCVC_NOV, 7, 'RUT_INVALIDO', 'El RUT 76123450-K no cumple el dígito verificador'],
  [3, IMP.RCVC_NOV, 11, 'FORMATO', 'Falta el monto neto'],
]);

emit('-- 8. Documentos tributarios');
insert('documento_tributario', ['id', 'empresa_id', 'origen', 'tipo_documento', 'folio', 'rut_emisor', 'rut_receptor', 'proveedor_id', 'cliente_id', 'fecha_emision', 'monto_neto', 'monto_exento', 'monto_iva', 'monto_total', 'xml_contenido', 'estado', 'importacion_id', 'creado_en'],
  docs.map((d) => [d.id, 1, d.origen, d.tipo, d.folio, d.rutE, d.rutR, d.prov, d.cli, d.fecha, d.neto, 0, d.iva, d.total, d.xml, d.estado, d.imp, imps.find((i) => i[0] === d.imp)[8]]), 10);
insert('documento_tributario_detalle', ['id', 'documento_id', 'linea', 'producto_id', 'descripcion', 'cantidad', 'precio_unitario', 'monto_linea'],
  docDet.map((l, i) => [i + 1, l.doc, l.linea, l.p, l.desc, l.cant, l.precio, l.cant * l.precio]));

emit('-- 9. Órdenes de compra');
insert('orden_compra', ['id', 'empresa_id', 'numero', 'proveedor_id', 'usuario_id', 'fecha', 'estado', 'total_neto', 'total_iva', 'total', 'observacion', 'creado_en'],
  OCS.map((o) => { const n = o.lines.reduce((a, l) => a + l[1] * l[2], 0); return [o.id, 1, o.num, o.prov, o.user, o.fecha, o.estado, n, iva(n), n + iva(n), o.obs || null, `${o.fecha} 10:00:00`]; }));
let ocd = 0;
insert('orden_compra_detalle', ['id', 'orden_compra_id', 'producto_id', 'cantidad', 'cantidad_recibida', 'costo_unitario'],
  OCS.flatMap((o) => o.lines.map((l) => [++ocd, o.id, l[0], l[1], l[3], l[2]])));

emit('-- 10. Lotes (productos perecibles)');
insert('lote', ['id', 'producto_id', 'bodega_id', 'codigo_lote', 'fecha_vencimiento', 'cantidad_actual'], S.lots.map((l) => [l.id, l.p, l.b, l.codigo, l.vence, l.cant]));

emit('-- 11. Recepciones de mercadería');
insert('recepcion_mercaderia', ['id', 'empresa_id', 'orden_compra_id', 'bodega_id', 'usuario_id', 'documento_id', 'fecha', 'observacion'],
  OCS.filter((o) => o.rec).map((o) => [o.rec.id, 1, o.id, o.rec.bod, o.rec.user, docByOc[o.id].id, o.rec.fecha, o.estado === 'RECIBIDA_PARCIAL' ? 'Recepción parcial: faltó aceite y parte del arroz' : null]));
insert('recepcion_detalle', ['id', 'recepcion_id', 'producto_id', 'cantidad', 'costo_unitario', 'lote_id'], S.recDet.map((r, i) => [i + 1, r.rec, r.p, r.cant, r.costo, r.lote]));

emit('-- 12. Ventas');
insert('venta', ['id', 'empresa_id', 'numero', 'cliente_id', 'usuario_id', 'bodega_id', 'documento_id', 'folio_externo', 'fecha', 'forma_pago', 'medio_pago', 'estado', 'total_neto', 'total_iva', 'total'],
  S.ventas.map((v) => [v.id, 1, v.num, v.v.cli, v.v.user, 1, docByVenta[v.id]?.id ?? null, v.credito ? `F-${v.v.folio}` : v.folioExt, v.v.fecha, v.credito ? 'CREDITO' : 'CONTADO', v.credito ? null : v.v.medio, v.v.anulada ? 'ANULADA' : 'CONFIRMADA', v.neto, v.iva, v.total]));
insert('venta_detalle', ['id', 'venta_id', 'producto_id', 'cantidad', 'precio_unitario', 'descuento', 'costo_unitario', 'lote_id'], S.vdet.map((d, i) => [i + 1, d.venta, d.p, d.cant, d.precio, 0, d.costo, d.lote]));

emit('-- 13. Cotizaciones');
const cv = (k) => CREDIT.find((c) => c.key === k);
const COTS = [
  [1, 29, 2, '2026-10-20', '2026-11-01', 'VENCIDA', null, [[10, 50, 1090, 0], [9, 50, 1290, 0]]],
  [2, 30, 3, '2026-11-15', '2026-11-30', 'CONVERTIDA', cv('CV5').id, cv('CV5').lines.map(([p, c]) => [p, c, P[p].precio, 0])],
  [3, 31, 1, '2026-11-28', '2026-12-12', 'PENDIENTE', null, [[1, 100, 1090, 5000], [2, 50, 1490, 0]]],
  [4, 32, 4, '2026-11-30', '2026-12-14', 'ACEPTADA', null, [[3, 24, 2590, 0], [4, 24, 2290, 2000]]],
  [5, 33, 5, '2026-11-25', '2026-11-30', 'RECHAZADA', null, [[6, 120, 490, 0], [1, 60, 1090, 0]]],
];
insert('cotizacion', ['id', 'empresa_id', 'numero', 'cliente_id', 'usuario_id', 'fecha', 'vigencia_hasta', 'estado', 'venta_id', 'total'],
  COTS.map((c) => [c[0], 1, c[1], c[2], 4, c[3], c[4], c[5], c[6], c[7].reduce((a, l) => a + l[1] * l[2] - l[3], 0)]));
let cdi = 0;
insert('cotizacion_detalle', ['id', 'cotizacion_id', 'producto_id', 'cantidad', 'precio_unitario', 'descuento'], COTS.flatMap((c) => c[7].map((l) => [++cdi, c[0], l[0], l[1], l[2], l[3]])));

emit('-- 14. Cuentas por cobrar y cobros');
const cxc = []; const cobros = [];
const cobroPlan = { CV2: [['2026-11-18', 30000, 'TRANSFERENCIA', 'Transf. Banco Estado 99812']], CV3: [['2026-11-24', null, 'TRANSFERENCIA', 'Transf. Santander 55120']] };
for (const vt of S.ventas.filter((x) => x.credito)) {
  const c = vt.v; const id = cxc.length + 1; let saldo = vt.total; let estado = 'PENDIENTE';
  if (c.anulada) { saldo = 0; estado = 'ANULADA'; }
  for (const [f, m, medio, ref] of cobroPlan[c.key] || []) { const monto = m ?? saldo; cobros.push([cobros.length + 1, id, 4, f, monto, medio, ref]); saldo -= monto; estado = saldo ? 'PARCIAL' : 'COBRADA'; }
  cxc.push([id, 1, c.cli, vt.id, c.fecha.slice(0, 10), addDays(c.fecha.slice(0, 10), c.plazo), vt.total, saldo, estado]);
}
insert('cuenta_por_cobrar', ['id', 'empresa_id', 'cliente_id', 'venta_id', 'fecha_emision', 'fecha_vencimiento', 'monto_total', 'saldo', 'estado'], cxc);
insert('cobro', ['id', 'cuenta_por_cobrar_id', 'usuario_id', 'fecha', 'monto', 'medio_pago', 'referencia'], cobros);

emit('-- 15. Cuentas por pagar y pagos a proveedores');
const cxp = []; const pagos = [];
const pagoPlan = { 42: [['2026-11-20', null, 'TRANSFERENCIA', 'Transf. BCI 300145']], 43: [['2026-11-15', 100000, 'TRANSFERENCIA', 'Transf. BCI 300098']], 46: [['2026-11-24', null, 'TRANSFERENCIA', 'Transf. BCI 300177']], 49: [['2026-12-01', 50000, 'CHEQUE', 'Cheque N° 004512']] };
for (const oc of OCS.filter((o) => o.rec)) {
  const d = docByOc[oc.id]; const id = cxp.length + 1;
  let total = d.total; if (oc.num === 44) total -= nc441.total;
  let saldo = total; let estado = 'PENDIENTE';
  for (const [f, m, medio, ref] of pagoPlan[oc.num] || []) { const monto = m ?? saldo; pagos.push([pagos.length + 1, id, 2, f, monto, medio, ref]); saldo -= monto; estado = saldo ? 'PARCIAL' : 'PAGADA'; }
  cxp.push([id, 1, oc.prov, d.id, oc.id, d.fecha, addDays(d.fecha, PRV[oc.prov].dias), total, saldo, estado]);
}
insert('cuenta_por_pagar', ['id', 'empresa_id', 'proveedor_id', 'documento_id', 'orden_compra_id', 'fecha_emision', 'fecha_vencimiento', 'monto_total', 'saldo', 'estado'], cxp);
insert('pago_proveedor', ['id', 'cuenta_por_pagar_id', 'usuario_id', 'fecha', 'monto', 'medio_pago', 'referencia'], pagos);

emit('-- 16. Conteos físicos');
insert('conteo_fisico', ['id', 'empresa_id', 'bodega_id', 'usuario_id', 'fecha', 'estado', 'observacion'], CONTEOS.map((c) => [c.id, 1, c.bod, c.user, c.fecha, c.estado, c.obs]));
insert('conteo_fisico_detalle', ['id', 'conteo_id', 'producto_id', 'cantidad_sistema', 'cantidad_contada', 'diferencia'], S.conteoDet.map((c, i) => [i + 1, c.conteo, c.p, c.sis, c.cont, c.diff]));

emit('-- 17. Movimientos de inventario (kardex)');
const rid = (m) => m.refT === 'RECEPCION' || m.refT === 'VENTA' || m.refT === 'CONTEO' ? m.refId : null;
insert('movimiento_inventario', ['id', 'empresa_id', 'producto_id', 'bodega_id', 'lote_id', 'tipo', 'cantidad', 'costo_unitario', 'saldo_posterior', 'referencia_tipo', 'referencia_id', 'motivo', 'usuario_id', 'fecha'],
  S.movs.map((m, i) => [i + 1, 1, m.p, m.b, m.lote, m.tipo, m.qty, m.costo, m.saldo, m.refT, rid(m), m.motivo, m.user, m.fecha]), 50);

emit('-- 18. Stock por bodega (cuadra con el saldo final del kardex)');
insert('stock_bodega', ['producto_id', 'bodega_id', 'cantidad', 'actualizado_en'],
  Object.values(P).flatMap((p) => [1, 2].map((b) => { const last = [...S.movs].reverse().find((m) => m.p === p.id && m.b === b); return [p.id, b, S.bal[`${p.id}_${b}`] || 0, last ? last.fecha : '2026-10-01 08:00:00']; })), 60);

emit('-- 19. Registro de Compras y Ventas (RCV) importado');
const rcv = [];
const addRcv = (imp, libro, periodo, tipo, folio, rutC, razon, fecha, neto, total, docId, estado) => rcv.push([rcv.length + 1, 1, imp, libro, periodo, tipo, folio, rutC, razon, fecha, neto, 0, total - neto, total, docId, estado]);
for (const d of docs.filter((d) => d.origen === 'COMPRA' && d.tipo !== 52 && d.estado !== 'ANULADO')) {
  const per = d.fecha.slice(0, 7);
  if (d.folio === 8902) addRcv(IMP.RCVC_NOV, 'COMPRA', per, 33, d.folio, d.rutE, d.nomE, d.fecha, d.neto, d.total + 300, d.id, 'DIFERENCIA_MONTO');
  else addRcv(per === '2026-10' ? IMP.RCVC_OCT : IMP.RCVC_NOV, 'COMPRA', per, d.tipo, d.folio, d.rutE, d.nomE, d.fecha, d.neto, d.total, d.id, 'CONCILIADO');
}
addRcv(IMP.RCVC_NOV, 'COMPRA', '2026-11', 33, 3411, PRV[4].rut, PRV[4].nombre, '2026-11-30', 27000, 27000 + iva(27000), null, 'PENDIENTE');
addRcv(IMP.RCVC_NOV, 'COMPRA', '2026-11', 33, 9120, PRV[2].rut, PRV[2].nombre, '2026-11-29', 84000, 84000 + iva(84000), null, 'SIN_DOCUMENTO');
for (const d of docs.filter((d) => d.origen === 'VENTA' && d.estado !== 'ANULADO' && d.fecha < '2026-12-01')) addRcv(d.fecha < '2026-11-01' ? IMP.RCVV_OCT : IMP.RCVV_NOV, 'VENTA', d.fecha.slice(0, 7), 33, d.folio, d.rutR, d.nomR, d.fecha, d.neto, d.total, d.id, 'CONCILIADO');
addRcv(IMP.RCVV_NOV, 'VENTA', '2026-11', 33, 1499, CLI[7].rut, CLI[7].nombre, '2026-11-30', 50420, 50420 + iva(50420), null, 'PENDIENTE');
for (const i of imps) { const n = i[2] === 'XML_DTE' ? docs.filter((d) => d.imp === i[0]).length : rcv.filter((r) => r[2] === i[0]).length; if (n !== i[6]) warn.push(`importación ${i[3]}: ${n} registros vs ok=${i[6]}`); }
insert('rcv_registro', ['id', 'empresa_id', 'importacion_id', 'libro', 'periodo', 'tipo_documento', 'folio', 'rut_contraparte', 'razon_social', 'fecha_documento', 'monto_neto', 'monto_exento', 'monto_iva', 'monto_total', 'documento_id', 'estado_conciliacion'], rcv);

emit('-- 20. Alertas');
const lotOf = (p, vence) => S.lots.find((l) => l.p === p && l.vence === vence);
const fmt = (d) => d.split('-').reverse().join('-');
const al = [];
const addAl = (tipo, p, lote, msg, lim, leida, creada) => al.push([al.length + 1, 1, tipo, p, lote, msg, lim, leida, creada]);
for (const p of Object.values(P)) { if (!p.activo || !p.min) continue; const tot = (S.bal[p.id + '_1'] || 0) + (S.bal[p.id + '_2'] || 0); if (tot < p.min) addAl('STOCK_MINIMO', p.id, null, tot ? `${p.nombre} bajo el mínimo (${tot} de ${p.min})` : `${p.nombre} sin stock (0 de ${p.min})`, null, 0, '2026-12-01 20:00:00'); }
addAl('SOBRESTOCK', 4, null, 'Bebida cola 2L sobre el máximo (210 de 150)', null, 0, '2026-12-01 20:00:00');
for (const [p, v] of [[5, '2026-12-08'], [6, '2026-12-12'], [15, '2026-12-05']]) { const l = lotOf(p, v); if (l && l.cant > 0) addAl('VENCIMIENTO', p, l.id, `${P[p].nombre} (lote ${l.codigo}, ${l.cant} un.) vence el ${fmt(v)}`, v, 0, addDays(v, -7) + ' 07:00:00'); }
addAl('VENCIMIENTO', 5, lotOf(5, '2026-11-20').id, `Pan de molde blanco 600g (lote ${lotOf(5, '2026-11-20').codigo}) vence el 20-11-2026`, '2026-11-20', 1, '2026-11-13 07:00:00');
addAl('PLAZO_TRIBUTARIO', null, null, 'Declaración y pago F29 del período 2026-11 vence el 20-12-2026', '2026-12-20', 0, '2026-12-01 07:00:00');
addAl('DOCUMENTO_PENDIENTE', null, null, 'Factura 9120 de Distribuidora Andina está en el RCV de 2026-11 pero no en el sistema', null, 0, '2026-12-02 10:05:00');
addAl('CUENTA_VENCIDA', null, null, 'Cuenta por cobrar de Almacén Don Pepe Ltda. (V-' + (1000 + cv('CV1').id) + ') vencida el 10-11-2026', '2026-11-10', 0, '2026-11-11 07:00:00');
addAl('CUENTA_VENCIDA', null, null, 'Cuenta por cobrar de Panadería Sol Ltda. (V-' + (1000 + cv('CV2').id) + ') vencida el 20-11-2026', '2026-11-20', 0, '2026-11-21 07:00:00');
addAl('CUENTA_VENCIDA', null, null, 'Factura 5521 de Comercial Limpiomax Ltda. por pagar, vencida el 26-11-2026', '2026-11-26', 0, '2026-11-27 07:00:00');
insert('alerta', ['id', 'empresa_id', 'tipo', 'producto_id', 'lote_id', 'mensaje', 'fecha_limite', 'leida', 'creada_en'], al);

emit('-- 21. Bitácora de auditoría');
const bit = [];
const addB = (f, u, acc, ent, entId, det, ip) => bit.push([f, u, acc, ent, entId, det ? JSON.stringify(det) : null, ip]);
const IPS = { 1: '190.20.14.5', 2: '190.20.14.6', 3: '190.20.14.9', 4: '190.20.14.8', 5: '181.43.120.17', 6: '190.20.14.8', 7: '190.20.14.9' };
for (const u of USERS) addB(u[7], u[0], 'LOGIN', 'usuario', u[0], { resultado: 'OK' }, IPS[u[0]]);
for (const oc of OCS) addB(`${oc.fecha} 10:00:00`, oc.user, 'CREAR', 'orden_compra', oc.id, { numero: `OC-${pad(oc.num, 4)}`, estado: oc.estado }, IPS[oc.user]);
for (const oc of OCS.filter((o) => o.rec)) addB(oc.rec.fecha, oc.rec.user, 'RECEPCIONAR', 'recepcion_mercaderia', oc.rec.id, { ordenCompra: `OC-${pad(oc.num, 4)}`, documento: `F-${oc.rec.folio}` }, IPS[3]);
for (const v of S.ventas) addB(v.v.fecha, v.v.user, 'CREAR', 'venta', v.id, { numero: `V-${v.num}`, total: v.total, formaPago: v.credito ? 'CREDITO' : 'CONTADO' }, IPS[v.v.user]);
addB(cv('CV4').anulada, 1, 'ANULAR', 'venta', cv('CV4').id, { motivo: 'Cliente desistió de la compra' }, IPS[1]);
addB('2026-11-14 18:05:00', 3, 'AJUSTAR_STOCK', 'conteo_fisico', 1, { motivo: 'Merma semanal', productos: 3 }, IPS[3]);
for (const i of imps) addB(i[8], i[1], 'IMPORTAR', 'importacion_archivo', i[0], { archivo: i[3], ok: i[6], error: i[7] }, IPS[i[1]]);
for (const s of ['19:00:31', '19:01:02', '19:01:40']) addB(`2026-11-29 ${s}`, 6, 'LOGIN_FALLIDO', 'usuario', 6, { motivo: 'Contraseña incorrecta' }, '186.10.77.31');
addB('2026-11-29 19:01:40', 6, 'BLOQUEAR', 'usuario', 6, { motivo: '3 intentos fallidos' }, '186.10.77.31');
addB('2026-11-14 08:01:00', null, 'LOGIN_FALLIDO', 'usuario', null, { email: 'gerencia@minimarket.cl', motivo: 'Usuario inexistente' }, '181.43.2.7');
addB('2026-10-31 18:00:00', 1, 'DESACTIVAR', 'usuario', 7, { nombre: 'Rosa Pizarro', motivo: 'Término de contrato' }, IPS[1]);
addB('2026-11-02 09:15:00', 1, 'ACTUALIZAR', 'parametro_empresa', 1, { clave: 'dias_alerta_vencimiento', antes: '5', despues: '7' }, IPS[1]);
bit.sort((a, b) => (a[0] < b[0] ? -1 : 1));
insert('bitacora_auditoria', ['id', 'empresa_id', 'usuario_id', 'accion', 'entidad', 'entidad_id', 'detalle', 'ip', 'fecha'], bit.map((b, i) => [i + 1, 1, b[1], b[2], b[3], b[4], b[5], b[6], b[0]]), 50);

emit(`COMMIT;

-- =====================================================================
-- Verificación rápida (correr después del COMMIT)
-- =====================================================================
SELECT 'producto' t, COUNT(*) n FROM producto UNION ALL
SELECT 'venta', COUNT(*) FROM venta UNION ALL
SELECT 'movimiento_inventario', COUNT(*) FROM movimiento_inventario UNION ALL
SELECT 'documento_tributario', COUNT(*) FROM documento_tributario;

-- stock_bodega debe coincidir con el último saldo del kardex (0 filas = OK)
SELECT s.producto_id, s.bodega_id, s.cantidad, m.saldo_posterior
FROM stock_bodega s
JOIN movimiento_inventario m ON m.id = (SELECT MAX(id) FROM movimiento_inventario x WHERE x.producto_id = s.producto_id AND x.bodega_id = s.bodega_id)
WHERE s.cantidad <> m.saldo_posterior;

SELECT * FROM v_stock_total ORDER BY situacion, nombre;
`);

fs.writeFileSync(process.argv[2], out.join('\n'), 'utf8');
console.log('ventas', S.ventas.length, 'movs', S.movs.length, 'lotes', S.lots.length, 'docs', docs.length, 'bitacora', bit.length);
console.log('perecibles:', Object.values(P).filter((p) => p.per).map((p) => `${p.nombre}=${S.bal[p.id + '_1'] || 0}`).join(', '));
console.log('lotes:', S.lots.map((l) => `${l.codigo}:${l.cant}(${l.vence})`).join(' '));
console.log('inicial:', JSON.stringify(initial));
const lens = []; for (const a of al) if (a[5].length > 250) lens.push(a[5]); if (lens.length) warn.push('mensajes largos');
console.log(warn.length ? 'WARN\n' + warn.join('\n') : 'sin advertencias');
