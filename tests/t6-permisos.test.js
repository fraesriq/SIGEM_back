const test = require('node:test');
const assert = require('node:assert/strict');
const { catalogFixture } = require('../test-support/disposable-mysql');

test('RF-03: los cambios de permisos de T6 se aplican en la siguiente petición de la misma sesión',
  {skip:process.env.T6_MYSQL!=='1'}, async t => {
    const {request,query,adminA} = await catalogFixture(t);
    for (const [metodo,ruta,body,permiso,inicial] of [
      ['GET','alertas',undefined,'inventario:ver',200],
      ['GET','cuentas-por-pagar',undefined,'compras:ver',200],
      ['POST','cuentas-por-pagar/9999/pago',{medioPago:'EFECTIVO'},'compras:editar',404],
    ]) {
      assert.equal((await request(metodo,ruta,body,adminA)).status,inicial,ruta);
      await query(`DELETE rp FROM rol_permiso rp JOIN rol r ON r.id=rp.rol_id JOIN permiso p ON p.id=rp.permiso_id
        WHERE r.codigo='ADMIN' AND CONCAT(p.modulo,':',p.accion)=?`,[permiso]);
      assert.equal((await request(metodo,ruta,body,adminA)).status,403,ruta);
    }
  });
