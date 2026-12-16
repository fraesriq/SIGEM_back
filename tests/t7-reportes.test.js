const test = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { catalogFixture } = require('../test-support/disposable-mysql');
const { fechaChile } = require('../src/utils/fechas');

const mysql = { skip: process.env.T7_MYSQL !== '1' };
const columnas = {
  ventas: ['Fecha', 'Folio', 'Medio de pago', 'Total comercial', 'Ajuste de efectivo', 'Monto cobrado', 'Evidencia', 'Operador'],
  compras: ['Fecha', 'Referencia', 'Proveedor', 'Importe', 'Condición en origen', 'Estado de pago', 'Saldo pendiente'],
  inventario: ['ID de producto', 'Código', 'Nombre', 'Unidad', 'Stock vigente', 'Stock mínimo', 'Stock bajo']
};

// Estos casos no incluyen saltos de línea en las celdas. Se admiten celdas entrecomilladas.
function leerCsv(texto) {
  return texto.replace(/^\uFEFF/, '').trimEnd().split(/\r?\n/).map(linea =>
    [...(`${linea};`).matchAll(/(?:"((?:[^"]|"")*)"|([^;"]*));/g)]
      .map(([, citado, simple]) => citado === undefined ? simple : citado.replace(/""/g, '"')));
}

async function verificar(f, nombre, filtro, filas, token = f.adminA) {
  const ruta = `reportes/${nombre}${filtro}`;
  const r = await f.request('GET', ruta, undefined, token);
  assert.equal(r.status, 200, ruta);
  assert.deepEqual(r.body.data, { columnas: columnas[nombre], filas });
  const csv = await f.requestRaw('GET', `${ruta}${filtro ? '&' : '?'}formato=csv`, undefined, token);
  assert.equal(csv.status, 200);
  assert.match(csv.headers.get('content-type'), /^text\/csv/);
  assert.deepEqual(leerCsv(await csv.text()), [columnas[nombre], ...filas.map(fila => fila.map(v => v ?? ''))]);
}

test('ventas: evidencia sin duplicados, extremos inclusivos e histórico sin importes inventados', mysql, async t => {
  const f = await catalogFixture(t);
  await f.query("INSERT INTO bodega(id,empresa_id,nombre) VALUES(1,1,'Local'),(2,2,'Otra')");
  const dia = '2024-02-29', filtro = `?desde=${dia}&hasta=${dia}`;
  let numero = 0;
  async function venta(fecha, medio, ajuste, empresa = 1) {
    const { insertId } = await f.query(`INSERT INTO venta
      (numero,empresa_id,usuario_id,bodega_id,fecha,forma_pago,medio_pago,estado,total_neto,total_iva,total)
      SELECT ?,?,id,?,?,?,?, 'CONFIRMADA',126,0,126 FROM usuario WHERE nombre=?`,
    [++numero, empresa, empresa, fecha, medio ? 'CONTADO' : 'CREDITO', medio, empresa === 1 ? 'adminA' : 'adminB']);
    if (ajuste !== null) for (let i=0; i<2; i++)
      await f.query(`INSERT INTO bitacora_auditoria(empresa_id,usuario_id,accion,entidad,entidad_id,detalle,fecha)
        SELECT 1,id,'CREAR','venta',?,?,NOW() FROM usuario WHERE nombre='adminA'`,
      [insertId, JSON.stringify({ medioPago: medio, totalComercial: 126, ajusteRedondeo: ajuste, montoCobrado: 126+ajuste })]);
  }
  const filas = [];
  for (const [medio, ajuste] of [['EFECTIVO',-2], ['TARJETA',0], ['TRANSFERENCIA',0], ['EFECTIVO',null]]) {
    await venta(`${dia} ${ajuste === null ? '23:59:59' : '00:00:00'}`, medio, ajuste);
    filas.push([dia, String(numero), medio, '126.00', ajuste === null ? null : String(ajuste),
      ajuste === null ? null : String(126+ajuste), ajuste === null ? 'HISTORICO' : 'REGISTRADO', 'adminA']);
  }
  await venta(dia, null, null);
  await venta('2024-03-01', 'TARJETA', null);
  await venta(dia, 'TARJETA', null, 2);
  await verificar(f, 'ventas', filtro, filas);
  await verificar(f, 'ventas', filtro, [[dia,String(numero),'TARJETA','126.00',null,null,'HISTORICO','adminB']], f.adminB);
  await verificar(f, 'ventas', '', []);
  const anterior = await f.request('GET', `reportes/resumen-cobros${filtro}`, undefined, f.adminA);
  assert.equal(anterior.status, 200);
  assert.deepEqual(anterior.body.data.find(r => r.medioPago === null), {
    fecha:dia, medioPago:null, evidencia:'HISTORICO', ventas:1, totalComercial:126, ajusteRedondeo:null, montoCobrado:null
  });
});

test('compras: conserva referencia, condición en origen, saldo actual y compras gratuitas', mysql, async t => {
  const f = await catalogFixture(t);
  await f.query("INSERT INTO bodega(id,empresa_id,nombre) VALUES (1,1,'Local')");
  await f.query("INSERT INTO producto(id,empresa_id,codigo,nombre) VALUES (1,1,'P','Papel')");
  await f.query("INSERT INTO proveedor(id,empresa_id,rut,razon_social) VALUES (1,1,'6-K','Proveedor')");
  const hoy = fechaChile(), filas = [];
  for (const [origen, costo, liquidar] of [['PAGADA',10.23,false], ['PENDIENTE',10.23,false],
    ['PENDIENTE',10.23,true], ['PENDIENTE',0,true]]) {
    const r = await f.request('POST', 'compras', { proveedorId:1, confirmacionId:randomUUID(), condicionPago:origen,
      lineas:[{ productoId:1, cantidad:1, costoUnitario:costo }] }, f.adminA);
    assert.equal(r.status, 201);
    if (liquidar) {
      const cuentas = await f.request('GET', 'cuentas-por-pagar', undefined, f.adminA);
      const id = cuentas.body.data.find(c => c.ordenCompraId === r.body.data.id).id;
      assert.equal((await f.request('POST', `cuentas-por-pagar/${id}/pago`,
        costo ? { medioPago:'TARJETA' } : {}, f.adminA)).status, 200);
    }
    const estado = liquidar ? 'PAGADA' : origen;
    filas.push([hoy,r.body.data.numero,'Proveedor',costo ? '12.17' : '0.00',origen,estado,estado === 'PAGADA' ? '0.00':'12.17']);
  }
  async function operaciones() {
    return Promise.all(['compras','cuentas-por-pagar','productos','inventario/kardex'].map(p =>
      f.request('GET',p,undefined,f.adminA)));
  }
  // El identificador de confirmación, por sí solo, no convierte una OC anulada en compra vigente.
  await f.query(`INSERT INTO orden_compra(empresa_id,numero,proveedor_id,usuario_id,fecha,estado,total,confirmacion_uuid)
    SELECT 1,9999,1,id,?,'ANULADA',100,? FROM usuario WHERE nombre='adminA'`,[hoy,randomUUID()]);
  const antes = await operaciones();
  await verificar(f, 'compras', '', filas);
  await verificar(f, 'compras', `?desde=${hoy}&hasta=${hoy}`, filas);
  await verificar(f, 'compras', '?desde=2000-01-01&hasta=2000-01-01', []);
  await verificar(f, 'compras', '', [], f.adminB);
  assert.deepEqual(await operaciones(), antes);
});

test('inventario: cantidades exactas por producto y unidad, bodegas propias y umbral estricto', mysql, async t => {
  const f = await catalogFixture(t);
  await f.query("INSERT INTO bodega(id,empresa_id,nombre) VALUES(1,1,'Una'),(2,2,'Otra'),(3,1,'Dos')");
  await f.query(`INSERT INTO producto(id,empresa_id,codigo,nombre,unidad_medida,stock_minimo)
    VALUES(1,1,'A','Arroz','kg',1.235),(2,1,'P','Pan','UN',1),(3,2,'X','Ajeno','UN',0)`);
  await f.query("INSERT INTO stock_bodega(producto_id,bodega_id,cantidad) VALUES (1,1,1.111),(1,2,88),(1,3,0.124)");
  await verificar(f, 'inventario', '', [
    ['1','A','Arroz','kg','1.235','1.235','No'], ['2','P','Pan','UN','0.000','1.000','Sí']
  ]);
  await verificar(f, 'inventario', '', [['3','X','Ajeno','UN','0.000','0.000','No']], f.adminB);
});

test('valida fechas y exige ambos permisos vigentes antes de exportar', mysql, async t => {
  const f = await catalogFixture(t);
  const get = (ruta, token) => f.request('GET', `reportes/${ruta}`, undefined, token);
  for (const nombre of ['ventas','compras','inventario']) {
    assert.equal((await get(nombre)).status, 401);
    for (const q of nombre === 'inventario' ? ['desde=2024-02-29','hasta=2024-02-29'] :
      ['desde=2023-02-29','hasta=2024-3-1','desde=2024-03-01&hasta=2024-02-29'])
      assert.equal((await get(`${nombre}?${q}`, f.adminA)).status, 400);
    assert.equal((await get(nombre, f.adminA)).status, 200);
  }
  const permisos = await f.query(`SELECT rp.rol_id,rp.permiso_id,p.modulo FROM rol_permiso rp
    JOIN permiso p ON rp.permiso_id=p.id JOIN usuario u ON u.rol_id=rp.rol_id
    WHERE u.nombre='adminA' AND p.accion='ver' AND p.modulo IN ('ventas','compras','inventario','reportes')`);
  assert.equal(permisos.length, 4);
  for (const p of permisos) {
    const ids = [p.rol_id,p.permiso_id];
    await f.query('DELETE FROM rol_permiso WHERE rol_id=? AND permiso_id=?', ids);
    for (const nombre of (p.modulo === 'reportes' ? ['ventas','compras','inventario'] : [p.modulo]))
      assert.equal((await get(`${nombre}?formato=csv`, f.adminA)).status, 403);
    await f.query('INSERT INTO rol_permiso(rol_id,permiso_id) VALUES (?,?)', ids);
  }
});
