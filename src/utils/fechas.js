const ZONA = 'America/Santiago';

/** Fecha AAAA-MM-DD en hora de Chile, desplazada `dias` días. */
function fechaChile(dias = 0) {
  const d = new Date(Date.now() + dias * 86400000);
  return new Intl.DateTimeFormat('en-CA', { timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}

const DIAS_SEMANA = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
function nombreDia(fechaIso) {
  return DIAS_SEMANA[new Date(`${fechaIso}T12:00:00Z`).getUTCDay()];
}

module.exports = { fechaChile, nombreDia };

/** Fecha y hora actual de Chile como 'AAAA-MM-DD HH:MM:SS' (la BD guarda hora local, no UTC). */
function ahoraChile() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
  }).formatToParts(new Date()).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}:${p.second}`;
}

/** Primer día del mes de `fecha` y primer día del mes siguiente (AAAA-MM-DD). */
function rangoMes(fecha) {
  const [y, m] = fecha.split('-').map(Number);
  const pad = (n) => String(n).padStart(2, '0');
  const sig = m === 12 ? `${y + 1}-01-01` : `${y}-${pad(m + 1)}-01`;
  return [`${y}-${pad(m)}-01`, sig];
}

module.exports.ahoraChile = ahoraChile;
module.exports.rangoMes = rangoMes;
