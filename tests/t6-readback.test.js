const test = require('node:test');
const assert = require('node:assert/strict');

// Probes unitarios independientes: calendario fijo, sin reloj local ni base de datos.
function sustituir(modulo, exports) {
  const id = require.resolve(modulo);
  require.cache[id] = { id, filename:id, loaded:true, exports };
}
let dias = 0, parametros;
sustituir('../src/config/database', { async execute(sql, valores) {
  if (sql.includes('SELECT e.razon_social')) return [[{diasAlertaVencimiento:String(dias)}]];
  parametros=valores;
  return [['2028-02-29','2028-03-01'].map((fechaLimite,i)=>({
    id:i+1,tipo:'VENCIMIENTO',nombre:'Café',codigoLote:`L${i}`,fechaLimite
  }))];
}});
sustituir('../src/utils/fechas',{fechaChile:()=>'2028-03-01'});
const configuracion = require('../src/modules/admin/configuracion-negocio.service');
const alertas = require('../src/modules/alertas/alertas.service');

test('el 1 de marzo el lote del 29 de febrero está vencido y el de hoy aún no', async () => {
  for (dias of [0,365]) {
    const filas=await alertas.vigentes(17);
    assert.deepEqual(parametros,[17,17,'2028-03-01',dias]);
    assert.deepEqual(filas.map(x=>x.mensaje),[
      'Café: lote L0 vencido el 2028-02-29.','Café: lote L1 vence el 2028-03-01.'
    ]);
    assert.deepEqual(filas.map(x=>x.id),['lote:1','lote:2']);
  }
});
test('la ficha inválida se rechaza antes de iniciar su transacción', async () => {
  for (const extra of [{razonSocial:'  '},{diasAlertaVencimiento:365.5},{rut:'6-K'}]) {
    await assert.rejects(()=>configuracion.guardar({id:1,empresaId:17},{
      razonSocial:'Café',diasAlertaVencimiento:0,...extra
    }),{statusCode:400,message:'Los datos enviados no son válidos'});
  }
});
