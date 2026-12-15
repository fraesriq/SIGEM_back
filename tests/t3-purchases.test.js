const test = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { catalogFixture } = require('../test-support/disposable-mysql');

test('compra directa: confirmación, recepción y obligación atómicas', { skip: process.env.T3_MYSQL !== '1' }, async t => {
  const { request, query, db, adminA, adminB, sales } = await catalogFixture(t);
  const get = async (path, token = adminA) => {
    const r = await request('GET', path, undefined, token);
    assert.equal(r.status, 200, path);
    return r.body.data;
  };
  const post = (body, token = adminA) => request('POST', 'compras', body, token);
  const alta = async (path, body, token = adminA) => {
    const r = await request('POST', path, body, token);
    assert.equal(r.status, 201, path);
    return r.body.data.id;
  };
  assert.deepEqual(await get('compras'), []);
  for (const empresa of [1, 2]) {
    const { insertId } = await query('INSERT INTO bodega(empresa_id,nombre) VALUES (?,?)', [empresa, 'Prueba']);
    await query("INSERT INTO parametro_empresa(empresa_id,clave,valor) VALUES (?,'bodega_venta_id',?) ON DUPLICATE KEY UPDATE valor=?", [empresa, String(insertId), String(insertId)]);
  }
  const proveedor = { rut: '6-K', razonSocial: 'Suministros' };
  const proveedorId = await alta('proveedores', proveedor);
  const otroProveedor = await alta('proveedores', proveedor, adminB);
  await query('UPDATE proveedor SET dias_pago=7 WHERE id=?', [proveedorId]);
  const producto = { codigo: 'P', nombre: 'Papel', categoriaId: null, unidad: 'UN', costoPromedio: 12,
    precioVenta: 30, stockMinimo: 0, controlaVencimiento: false };
  const productoId = await alta('productos', producto);
  const otroProducto = await alta('productos', producto, adminB);
  const venceId = await alta('productos', { ...producto, codigo: 'L', nombre: 'Leche', controlaVencimiento: true });
  const linea = { productoId, cantidad: 20, costoUnitario: 100 };
  const lote = { codigo: 'L1', vencimiento: '2099-12-31' };
  const body = { confirmacionId: randomUUID(), proveedorId, condicionPago: 'PAGADA', lineas: [linea] };
  const snapshot = () => Promise.all(['compras', 'ordenes-compra', 'cuentas-por-pagar', 'inventario/kardex', 'productos', 'bitacora'].map(p => get(p)));
  const antes = await snapshot();
  assert.equal((await request('POST', 'compras', body)).status, 401);
  assert.equal((await post(body, sales)).status, 403);
  assert.equal((await request('GET', 'compras', undefined, sales)).status, 403);
  for (const cambio of [{ bodegaId: 1 }, { confirmacionId: 'x' }, { lineas: [] }, { condicionPago: 'OTRO' },
    { lineas: [linea, linea] }, ...[{ cantidad: 0 }, { cantidad: 1.0001 }, { costoUnitario: -1 },
      { costoUnitario: 1.001 }, { extra: 0 }, { costoUnitario: 999999999999.99 },
      { productoId: venceId }, { productoId: venceId, lote: { ...lote, extra: 1 } },
      { productoId: venceId, lote: { ...lote, vencimiento: '2000-01-01' } }
    ].map(delta => ({ lineas: [{ ...linea, ...delta }] }))]) {
    assert.equal((await post({ ...body, ...cambio })).status, 400, JSON.stringify(cambio));
  }
  for (const cambio of [{ proveedorId: otroProveedor }, { lineas: [{ ...linea, productoId: otroProducto }] }])
    assert.equal((await post({ ...body, ...cambio })).status, 404);
  assert.deepEqual(await snapshot(), antes);

  const [a, b] = await Promise.all([post(body), post(body)]);
  assert.equal(a.status, 201);
  assert.equal(b.status, 201);
  assert.deepEqual(a.body, b.body);
  const { id, numero } = a.body.data;
  assert.deepEqual(a.body.data, { id, numero, totalNeto: 2000, totalIva: 380, total: 2380 });
  const compras = await get('compras');
  const fecha = compras[0].fecha;
  assert.deepEqual(compras, [{ ...a.body.data, proveedor: 'Suministros', fecha, condicionPago: 'PAGADA',
    lineas: [{ ...linea, producto: 'Papel' }] }]);
  assert.deepEqual(await get('compras', adminB), []);
  const [oc] = await get('ordenes-compra');
  assert.equal(oc.estado, 'RECIBIDA');
  assert.equal(oc.numero, numero);
  assert.equal(await get('ordenes-compra/pendiente-recepcion'), null);
  const [cxp] = await get('cuentas-por-pagar');
  assert.deepEqual([cxp.estado, cxp.vence, cxp.saldo, cxp.documento], ['PAGADA', fecha, 0, numero]);
  const [mov] = await get('inventario/kardex');
  assert.deepEqual([mov.tipo, mov.usuario, mov.cantidad, mov.saldoPosterior], ['ENTRADA_COMPRA', 'adminA', 20, 20]);
  assert.match(mov.origen, /^Recepción #\d+$/);
  const p = (await get('productos')).find(x => x.id === productoId);
  assert.deepEqual([p.stock, p.costoPromedio, p.precioVenta], [20, 12, 30]);
  assert.equal((await get('bitacora')).length, antes[5].length + 2);
  const guardado = await snapshot();
  assert.equal((await post({ ...body, proveedorId: otroProveedor })).status, 409);
  assert.deepEqual(await snapshot(), guardado);

  const varias = { ...body, confirmacionId: randomUUID(), condicionPago: 'PENDIENTE',
    lineas: [productoId, venceId].map(pid => ({ productoId: pid, cantidad: 0.5, costoUnitario: 1.01,
      ...(pid === venceId && { lote }) })) };
  const pendiente = await post(varias);
  assert.equal(pendiente.status, 201);
  assert.deepEqual([pendiente.body.data.totalNeto, pendiente.body.data.totalIva, pendiente.body.data.total], [1.02, 0.19, 1.21]);
  assert.deepEqual((await post({ ...varias, lineas: [...varias.lineas].reverse() })).body, pendiente.body);
  const [deuda] = await get('cuentas-por-pagar');
  const vence = new Date(`${(await get('compras'))[0].fecha}T12:00:00Z`);
  vence.setUTCDate(vence.getUTCDate() + 7);
  assert.deepEqual([deuda.estado, deuda.saldo, deuda.vence], ['PENDIENTE', 1.21, vence.toISOString().slice(0, 10)]);
  assert.equal((await get('productos')).find(x => x.id === venceId).vencimiento, lote.vencimiento);

  const estable = await snapshot();
  await db.query(`CREATE TRIGGER impedir_ingreso BEFORE INSERT ON bitacora_auditoria FOR EACH ROW
    BEGIN IF NEW.entidad='recepcion_mercaderia' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='fixture'; END IF; END`);
  assert.equal((await post({ ...varias, confirmacionId: randomUUID() })).status, 500);
  assert.deepEqual(await snapshot(), estable);
});
