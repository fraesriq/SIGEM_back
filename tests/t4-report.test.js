const test = require('node:test');
const assert = require('node:assert/strict');
const { catalogFixture } = require('../test-support/disposable-mysql');
const { fechaChile } = require('../src/utils/fechas');

const options = { skip: process.env.T3_MYSQL !== '1' };
const ruta = 'reportes/resumen-cobros';
const periodo = '?desde=2024-02-29&hasta=2024-03-01';

test('Resumen de cobros distingue evidencia, fechas, medios de pago y empresas sin duplicar ventas', options, async t => {
  const { query, request, adminA, adminB } = await catalogFixture(t);
  await query("INSERT INTO bodega(id,empresa_id,nombre) VALUES(1,1,'Uno'),(2,2,'Dos')");
  let numero = 1000;
  async function venta(fecha, medio, total, empresa = 1, estado = 'CONFIRMADA') {
    const { insertId } = await query(`INSERT INTO venta
      (numero,empresa_id,usuario_id,bodega_id,fecha,forma_pago,medio_pago,estado,total_neto,total_iva,total)
      SELECT ?,?,id,?,?,?,?,?,?,0,? FROM usuario WHERE nombre=?`,
    [++numero, empresa, empresa, fecha, medio ? 'CONTADO' : 'CREDITO', medio, estado, total, total,
      empresa === 1 ? 'adminA' : 'adminB']);
    return insertId;
  }
  async function auditar(id, detalle, empresa = 1, accion = 'CREAR', entidad = 'venta') {
    await query(`INSERT INTO bitacora_auditoria(empresa_id,usuario_id,accion,entidad,entidad_id,detalle,fecha)
      SELECT ?,id,?,?,?,?,NOW() FROM usuario WHERE nombre=?`,
    [empresa, accion, entidad, id, JSON.stringify(detalle), empresa === 1 ? 'adminA' : 'adminB']);
  }
  const fecha = '2024-02-29';
  const caja = { medioPago: 'EFECTIVO', totalComercial: 126, ajusteRedondeo: 4, montoCobrado: 130 };
  const primera = await venta(fecha, 'EFECTIVO', 126);
  await auditar(primera, caja);
  await auditar(primera, caja);
  // Ajuste registrado antes de la regla vigente: leer los importes, no recalcularlos.
  await auditar(await venta(fecha, 'EFECTIVO', 125), { ...caja, totalComercial: 125, ajusteRedondeo: -2, montoCobrado: 123 });
  for (const medioPago of ['TARJETA', 'TRANSFERENCIA']) {
    await auditar(await venta(fecha, medioPago, 126), { medioPago, totalComercial: 126, ajusteRedondeo: 0, montoCobrado: 126 });
  }
  const legado = await venta(fecha, 'EFECTIVO', 126);
  await auditar(legado, { total: 126 });
  await auditar(legado, { ...caja, montoCobrado: 131 });
  await auditar(legado, { ...caja, ajusteRedondeo: '4' });
  await auditar(legado, { ...caja, medioPago: 'TARJETA' });
  await auditar(legado, caja, 2);
  await auditar(legado, caja, 1, 'EDITAR');
  await auditar(legado, caja, 1, 'orden_compra');
  await venta('2024-03-01 23:59:59', null, 87);
  await venta(fecha, 'EFECTIVO', 99, 1, 'ANULADA');
  await venta('2024-02-28 23:59:59', null, 88);
  await venta('2024-03-02 00:00:00', null, 89);
  await venta(fecha, 'EFECTIVO', 71, 2);
  function fila(fecha, medioPago, evidencia, ventas, totalComercial, ajusteRedondeo, montoCobrado) {
    return { fecha, medioPago, evidencia, ventas, totalComercial, ajusteRedondeo, montoCobrado };
  }
  async function consultar(token, filtro, esperado) {
    const res = await request('GET', ruta + filtro, undefined, token);
    assert.equal(res.status, 200);
    const ordenar = rows => [...rows].sort((a,b) =>
      `${a.fecha}${a.medioPago}${a.evidencia}`.localeCompare(`${b.fecha}${b.medioPago}${b.evidencia}`));
    assert.deepEqual(ordenar(res.body.data), ordenar(esperado));
  }
  await consultar(adminA, periodo, [
    fila(fecha, 'EFECTIVO', 'REGISTRADO', 2, 251, 2, 253),
    fila(fecha, 'TARJETA', 'REGISTRADO', 1, 126, 0, 126),
    fila(fecha, 'TRANSFERENCIA', 'REGISTRADO', 1, 126, 0, 126),
    fila(fecha, 'EFECTIVO', 'HISTORICO', 1, 126, null, null),
    fila('2024-03-01', null, 'HISTORICO', 1, 87, null, null)
  ]);
  await consultar(adminB, periodo, [fila(fecha, 'EFECTIVO', 'HISTORICO', 1, 71, null, null)]);
  const hoy = fechaChile();
  await venta(hoy, 'TARJETA', 90);
  await consultar(adminA, '', [fila(hoy, 'TARJETA', 'HISTORICO', 1, 90, null, null)]);
});

test('Resumen de cobros valida el periodo y exige ambos permisos efectivos', options, async t => {
  const { query, request, sales } = await catalogFixture(t);
  const get = (suffix, token) => request('GET', ruta + suffix, undefined, token);
  assert.equal((await get(periodo)).status, 401);
  for (const suffix of ['?desde=2023-02-29', '?hasta=2024-13-10', '?desde=2024-2-1',
    '?desde=2024-03-01&hasta=2024-02-29']) {
    assert.equal((await get(suffix, sales)).status, 400, suffix);
  }
  assert.equal((await get(periodo, sales)).status, 200);
  await query("INSERT INTO rol(codigo,nombre,descripcion) VALUES('SOLO_VENTAS','Solo ventas','Prueba')");
  await query(`INSERT INTO rol_permiso(rol_id,permiso_id)
    SELECT r.id,p.id FROM rol r JOIN permiso p ON p.modulo='ventas' AND p.accion='ver' WHERE r.codigo='SOLO_VENTAS'`);
  for (const rol of ['BODEGA', 'SOLO_VENTAS']) {
    await query("UPDATE usuario SET rol_id=(SELECT id FROM rol WHERE codigo=?) WHERE nombre='sales'", [rol]);
    assert.equal((await get(periodo, sales)).status, 403, rol);
  }
});
