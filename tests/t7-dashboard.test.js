const test = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { catalogFixture } = require('../test-support/disposable-mysql');
const { fechaChile } = require('../src/utils/fechas');

const mysql = { skip: process.env.T7_MYSQL !== '1' };
test('El panel distingue las operaciones del período, los saldos vigentes y las alertas', mysql, async t => {
  const {query,request,adminA,adminB} = await catalogFixture(t);
  const panel = async (suffix = '', token = adminA) => {
    const r = await request('GET','dashboard'+suffix,undefined,token);
    assert.equal(r.status,200);
    return r.body.data;
  };
  const hoy = fechaChile();
  await query("INSERT INTO bodega(id,empresa_id,nombre) VALUES (8,1,'Local'),(9,2,'Otra')");
  await query("INSERT INTO proveedor(id,empresa_id,rut,razon_social) VALUES (1,1,'6-K','Proveedor'),(2,2,'6-K','Otro')");
  await query(`INSERT INTO producto(id,empresa_id,codigo,nombre,stock_minimo,precio_venta,costo_promedio) VALUES
    (1,1,'A','A',2,126,50),(2,1,'B','B',0,50,20)`);
  await query(`INSERT INTO producto(id,empresa_id,codigo,nombre,controla_vencimiento) VALUES (3,1,'L','Lote',1)`);
  await query(`INSERT INTO parametro_empresa(empresa_id,clave,valor) VALUES
    (1,'bodega_venta_id','8'),(1,'dias_alerta_vencimiento','0')`);
  await query(`INSERT INTO lote(producto_id,bodega_id,codigo_lote,fecha_vencimiento,cantidad_actual)
    VALUES (3,8,'Hoy',?,1),(3,8,'Vencido',DATE_SUB(?,INTERVAL 1 DAY),1),
    (3,8,'Sin saldo',?,0),(3,9,'Ajeno',?,10),(3,8,'Mañana',DATE_ADD(?,INTERVAL 1 DAY),1)`,Array(5).fill(hoy));
  await query(`INSERT INTO cuenta_por_pagar(empresa_id,proveedor_id,fecha_emision,fecha_vencimiento,monto_total,saldo,estado)
    VALUES (1,1,'2020-01-01','2020-01-31',100,42,'PARCIAL'),(1,2,'2020-01-01','2020-01-31',100,18,'PENDIENTE')`);
  await query(`INSERT INTO orden_compra(empresa_id,numero,proveedor_id,usuario_id,fecha,estado,total)
    SELECT 1,42,1,id,?,'RECIBIDA',125 FROM usuario WHERE nombre='adminA'`,[hoy]);
  let i = 0;
  for (const [fecha,forma,estado,total] of [
    ['2024-02-01','CONTADO','CONFIRMADA',110],['2024-02-29 23:59:59','CONTADO','CONFIRMADA',37],
    ['2024-03-01','CONTADO','CONFIRMADA',22],['2024-02-29','CREDITO','CONFIRMADA',60],
    ['2024-02-29','CONTADO','ANULADA',75]
  ]) {
    const {insertId} = await query(`INSERT INTO venta(numero,empresa_id,usuario_id,bodega_id,fecha,forma_pago,estado,total)
      SELECT ?,1,id,8,?,?,?,? FROM usuario WHERE nombre='adminA'`,[++i,fecha,forma,estado,total]);
    if (i !== 2) await query(`INSERT INTO venta_detalle(venta_id,producto_id,cantidad,precio_unitario,costo_unitario)
      VALUES (?,1,1,80,30),(?,2,1,30,10)`,[insertId,insertId]);
  }
  const base = await panel('?periodo=2024-02');
  assert.deepEqual([base.periodo,base.ventasPeriodo,base.margenPeriodo,base.margenPctPeriodo,
    base.comprasPeriodo,base.comprasMes,base.margenMes,base.porPagar,base.bajoMinimo,base.lotesProximos,base.lotesVencidos],
    ['2024-02',147,70,63.6,0,0,0,42,1,1,1]);
  const post = async (path,body,status) => {
    const r = await request('POST',path,body,adminA);
    assert.equal(r.status,status,JSON.stringify(r.body));
    return r.body.data;
  };
  const compra = await post('compras',{confirmacionId:randomUUID(),proveedorId:1,condicionPago:'PENDIENTE',
    lineas:[{productoId:1,cantidad:2,costoUnitario:50},{productoId:2,cantidad:1,costoUnitario:100}]},201);
  const comprado = await panel();
  assert.deepEqual([comprado.periodo,comprado.comprasPeriodo,comprado.comprasMes,comprado.bajoMinimo,comprado.porPagar],
    [hoy.slice(0,7),238,238,0,280]);
  const venta = await post('ventas',{medioPago:'EFECTIVO',recibido:200,lineas:[{productoId:1,cantidad:1}]},201);
  assert.deepEqual([venta.totalComercial,venta.montoCobrado],[126,130]);
  const vendido = await panel();
  assert.deepEqual([vendido.ventasHoy,vendido.ventasSemana.at(-1).total,vendido.ventasPeriodo,
    vendido.margenPeriodo,vendido.bajoMinimo],[126,126,126,76,1]);
  const [control] = await query(`SELECT v.total AS venta, oc.total AS compra,
    (SELECT SUM(d.cantidad*(d.precio_unitario-d.descuento-d.costo_unitario))
       FROM venta_detalle d WHERE d.venta_id=v.id) AS margen
    FROM venta v JOIN orden_compra oc ON oc.empresa_id=v.empresa_id WHERE v.id=? AND oc.id=?`,
  [venta.id,compra.id]);
  assert.deepEqual([vendido.ventasPeriodo,vendido.comprasPeriodo,vendido.margenPeriodo],
    [control.venta,control.compra,control.margen].map(Number));
  const [{id}] = await query('SELECT id FROM cuenta_por_pagar WHERE orden_compra_id=?',[compra.id]);
  await post(`cuentas-por-pagar/${id}/pago`,{medioPago:'TRANSFERENCIA'},200);
  const pasado = await panel('?periodo=2023-12');
  assert.deepEqual([pasado.ventasPeriodo,pasado.comprasPeriodo,pasado.margenPeriodo,pasado.margenPctPeriodo,
    pasado.comprasMes,pasado.margenMes,pasado.porPagar,pasado.ventasHoy],[0,0,0,0,238,76,42,126]);
  assert.deepEqual(await panel('?periodo=2023-12'),pasado);
  const ajeno = await panel('?empresaId=1',adminB);
  assert.deepEqual([ajeno.ventasHoy,ajeno.comprasMes,ajeno.porPagar,ajeno.lotesProximos,ajeno.lotesVencidos],[0,0,0,0,0]);
});

test('El panel valida el mes y observa las revocaciones del mismo rol sin renovar el token', mysql, async t => {
  const {query,request,sales} = await catalogFixture(t);
  const get = suffix => request('GET','dashboard'+suffix,undefined,sales);
  for (const valor of ['','2024-1','0000-01','2024-13','2024-02-29','2024-01&periodo=2024-02']) {
    const r = await get('?periodo='+valor);
    assert.deepEqual(r,{status:400,body:{success:false,error:{message:'Selecciona un período válido (AAAA-MM).'}}});
  }
  const data = (await get('')).body.data;
  assert.ok('ventasPeriodo' in data && !('comprasPeriodo' in data));
  await query(`DELETE rp FROM rol_permiso rp JOIN rol r ON r.id=rp.rol_id JOIN permiso p ON p.id=rp.permiso_id
    WHERE r.codigo='VENTAS' AND p.modulo='ventas' AND p.accion='ver'`);
  const revocado = (await get('')).body.data;
  assert.ok(!('ventasPeriodo' in revocado) && !('margenMes' in revocado) && 'lotesProximos' in revocado);
  await query(`DELETE rp FROM rol_permiso rp JOIN rol r ON r.id=rp.rol_id WHERE r.codigo='VENTAS'`);
  assert.deepEqual(await get(''), {status:200,body:{success:true,data:{}}});
});
