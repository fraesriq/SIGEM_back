const test = require('node:test');
const assert = require('node:assert/strict');
const db = require.resolve('../src/config/database');
require.cache[db] = {id:db,filename:db,loaded:true,exports:{}};
const {leerFactura} = require('../src/modules/documentos/factura33');
delete require.cache[db];
const {factura} = require('../test-support/factura-sintetica');
const xml = factura({folio:'421',total:'0.01'}).toString();
const parse = s => leerFactura(Buffer.from(s));
test('S2/S3/S5: conserva el original y no recalcula el total', () => {
  const f = parse(xml);
  assert.deepEqual(Buffer.from(f.original),Buffer.from(xml));
  assert.deepEqual([f.total,f.detalles.length,f.folio],['0.01',2,'421']);
});
for (const [label,input,code] of [
  ['vacío','','XML_INVALIDO'],['truncado',xml.slice(0,-8),'XML_INVALIDO'],
  ['tipo',xml.replace('33</TipoDTE>','34</TipoDTE>'),'XML_PERFIL'],
  ['folio cero',xml.replace('421</Folio>','0</Folio>'),'XML_DATOS'],
  ['otra línea repetida',xml.replace('2</NroLinDet>','1</NroLinDet>'),'XML_DATOS'],
  ['fecha inexistente',xml.replace('2026-12-10','2026-02-29'),'XML_DATOS'],
  ['sin receptor',xml.replace('<RUTRecep>1-9</RUTRecep>',''),'XML_DATOS'],
  ['cantidad cero',xml.replace('1.250</QtyItem>','0.000</QtyItem>'),'XML_DATOS'],
  ['límite',Buffer.alloc(1048577,32),'XML_LIMITE'],
  ['instrucción inerte',xml.replace('<Encabezado>','<?marca?><Encabezado>'),'XML_RESTRINGIDO']
]) test(`S2/S5/S6: ${label}`,()=>assert.throws(()=>parse(input),{codigo:code}));
