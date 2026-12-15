const test = require('node:test');
const assert = require('node:assert/strict');
const { catalogFixture } = require('../test-support/disposable-mysql');

const mysql = { skip: process.env.T6_MYSQL !== '1' };
const ruta = 'configuracion-negocio';
const inicial = { razonSocial: 'Alpha', nombreFantasia: '', direccion: '', diasAlertaVencimiento: 7 };
const editada = { razonSocial: 'A'.repeat(150), nombreFantasia: 'B'.repeat(150),
  direccion: 'C'.repeat(200), diasAlertaVencimiento: 365 };
const ok = data => ({ status: 200, body: { success: true, data } });
const fallo = (status, message) => ({ status, body: { success: false, error: { message } } });

async function preparar(t) {
  const f = await catalogFixture(t);
  const get = async (path = ruta, token = f.adminA) => {
    const r = await f.request('GET', path, undefined, token);
    assert.equal(r.status, 200);
    return r.body.data;
  };
  const put = (body, token = f.adminA) => f.request('PUT', ruta, body, token);
  const estado = () => Promise.all([get(), get('parametros'), get('bitacora')]);
  return { ...f, get, put, estado };
}

test('RF29: ficha por empresa, plazo vigente y contrato histórico de parámetros', mysql, async t => {
  const { query, get, put, request, adminA, adminB } = await preparar(t);
  await query("INSERT INTO parametro_empresa(empresa_id,clave,valor,descripcion) VALUES (1,'otra','12','Privada')");
  const otra = { clave: 'otra', valor: '12', descripcion: 'Privada' };
  const beta = { ...inicial, razonSocial: 'Beta' };
  assert.deepEqual(await get(), inicial);
  assert.deepEqual(await get('parametros'), [otra]);
  assert.deepEqual(await put(editada), ok(editada));
  assert.deepEqual(await get(), editada);
  const minimo = { ...inicial, diasAlertaVencimiento: 0 };
  assert.deepEqual(await put({ razonSocial: ' Alpha ', diasAlertaVencimiento: 0 }), ok(minimo));
  assert.deepEqual(await get(), minimo);
  const [previo, plazo, ...extras] = await get('parametros');
  assert.deepEqual(previo, otra);
  assert.deepEqual([plazo.clave, plazo.valor, typeof plazo.descripcion, extras.length],
    ['dias_alerta_vencimiento', '0', 'string', 0]);
  assert.deepEqual(await request('PUT', 'parametros', editada, adminA),
    fallo(404, 'Ruta no encontrada: PUT /api/parametros'));
  assert.deepEqual(await get(`${ruta}?empresaId=2`), minimo);
  assert.deepEqual(await get(ruta, adminB), beta);
  assert.deepEqual(await get('parametros', adminB), []);
  const eventos = (await get('bitacora')).filter(e => e.accion === 'MODIFICAR_CONFIGURACION');
  assert.equal(eventos.length, 2);
  const [evento] = eventos;
  assert.equal(evento.usuario, 'adminA');
  assert.match(evento.fecha, /^\d{4}-\d\d-\d\d \d\d:\d\d$/);
  const detalle = Object.fromEntries([...evento.detalle.matchAll(/(antes|despues): (\{[^}]+\})/g)]
    .map(([, clave, json]) => [clave, JSON.parse(json)]));
  assert.deepEqual(detalle, { antes: editada, despues: minimo });
  assert.equal((await get('bitacora', adminB)).some(e => e.accion === evento.accion), false);
});

test('RF29: rechaza campos no autorizados y valores fuera de rango sin cambios', mysql, async t => {
  const { put, estado } = await preparar(t);
  const antes = await estado();
  for (const body of [[], {}, { razonSocial: 'A' }, ...[
    { razonSocial: ' ' }, { razonSocial: 'a'.repeat(151) }, { nombreFantasia: 'a'.repeat(151) },
    { direccion: 'a'.repeat(201) }, { nombreFantasia: null }, { direccion: 7 },
    ...[-1, 366, 0.5, '7', null].map(diasAlertaVencimiento => ({ diasAlertaVencimiento })),
    ...['rut', 'rol', 'activa', 'impuesto', 'clave', 'empresaId'].map(k => ({ [k]: 2 }))
  ].map(parcial => ({ ...inicial, ...parcial }))]) {
    assert.deepEqual(await put(body), fallo(400, 'Los datos enviados no son válidos'));
  }
  assert.deepEqual(await estado(), antes);
});

test('RF29: rol administrador, cuenta y permisos vigentes incluso con la misma sesión', mysql, async t => {
  const { query, request, get, put, sales, adminA } = await preparar(t);
  assert.deepEqual(await put(inicial), ok(inicial));
  const eventos = await get('bitacora');
  const denegado = fallo(403, 'No tienes permiso para esta acción');
  await query(`INSERT INTO rol_permiso(rol_id,permiso_id)
    SELECT r.id,p.id FROM rol r JOIN permiso p ON p.modulo='parametros'
    WHERE r.codigo='VENTAS' AND p.accion IN ('ver','editar')`);
  assert.deepEqual(await put(editada, sales), denegado);
  assert.deepEqual(await request('GET', ruta, undefined, sales), denegado);
  await query(`DELETE rp FROM rol_permiso rp JOIN permiso p ON p.id=rp.permiso_id
    JOIN rol r ON r.id=rp.rol_id WHERE r.codigo='ADMIN' AND p.modulo='parametros' AND p.accion='editar'`);
  assert.deepEqual(await put(editada), denegado);
  assert.deepEqual(await get(), inicial);
  assert.deepEqual(await get('bitacora'), eventos);
  await query(`DELETE rp FROM rol_permiso rp JOIN permiso p ON p.id=rp.permiso_id
    JOIN rol r ON r.id=rp.rol_id WHERE r.codigo='ADMIN' AND p.modulo='parametros' AND p.accion='ver'`);
  assert.deepEqual(await request('GET', ruta, undefined, adminA), denegado);
  await query("UPDATE usuario SET activo=0 WHERE nombre='adminA'");
  assert.deepEqual(await put(editada), fallo(401, 'La sesión no es válida; vuelve a iniciar sesión'));
});

test('RF29: fallo de auditoría revierte ficha y plazo sin registrar el intento', mysql, async t => {
  const { db, estado, put } = await preparar(t);
  const antes = await estado();
  await db.query(`CREATE TRIGGER fallo_config BEFORE INSERT ON bitacora_auditoria
    FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='fallo sintético'`);
  assert.deepEqual(await put(editada), fallo(500, 'No se pudo guardar la configuración'));
  assert.deepEqual(await estado(), antes);
});
