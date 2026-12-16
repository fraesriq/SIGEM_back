const test = require('node:test');
const assert = require('node:assert/strict');
const { parse } = require('csv-parse/sync');

test('el archivo conserva texto multilínea, escala decimal, negativos y encabezados vacíos', () => {
  const { serializar } = require('../src/utils/salida-csv');
  const columnas = ['Nombre','Cantidad'];
  const leer = filas => {
    const csv=serializar({columnas,numericas:['Cantidad'],filas});
    assert.ok(csv.startsWith('\uFEFF') && csv.endsWith('\r\n'));
    return parse(csv,{bom:true,delimiter:';'});
  };
  assert.deepEqual(leer([]),[columnas]);
  assert.deepEqual(leer([['Té; "hoja"\nverde','-0.125'],['  =2+2',null],['\tNombre','9007199254740993.05']]),
    [columnas,['Té; "hoja"\nverde','-0.125'],["'  =2+2",''],["'\tNombre",'9007199254740993.05']]);
});
