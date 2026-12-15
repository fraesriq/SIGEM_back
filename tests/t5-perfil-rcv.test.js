const test = require('node:test');
const assert = require('node:assert/strict');

// Usar el normalizador real sin cargar configuración de conexión ni abrir MySQL.
const db = require.resolve('../src/config/database');
require.cache[db] = { id: db, filename: db, loaded: true, exports: Object.freeze({}) };
const { leerRcv, plantillaRcv } = require('../src/modules/documentos/perfil-rcv');
delete require.cache[db];

const cabecera = 'Clase Registro;RUT Empresa;Tipo Doc;RUT Proveedor;Folio;Fecha Docto;Razón Social;Monto Neto;Monto Exento;IVA;Monto Total';
const campos = ['INDIVIDUAL', '01-9', '33', '03-5', '8101', '2026-12-10', '', '00010.1', '0', '2', '125.50'];
const registro = (cambios = {}) => Object.assign([...campos], cambios).join(';');
const archivo = (...filas) => [cabecera, ...filas].join('\r\n');
const leer = (texto, libro = 'COMPRA', periodo = '2026-12') =>
  leerRcv(Buffer.from(texto), libro, periodo);
const fila = { linea: 2, clase: 'INDIVIDUAL', rutEmpresa: '1-9', rutContraparte: '3-5', tipo: 33,
  folio: '8101', fecha: '2026-12-10', razonSocial: '', neto: '10.10', exento: '0.00', iva: '2.00', total: '125.50' };

for (const libro of ['COMPRA', 'VENTA']) {
  test(`la plantilla de ${libro} es un detalle sintético importable con y sin BOM`, () => {
    const texto = plantillaRcv(libro);
    assert.equal(texto.split(/\r?\n/)[0], libro === 'COMPRA' ? cabecera : cabecera.replace('Proveedor', 'Receptor'));
    for (const prefijo of ['', '\uFEFF']) {
      const { filas, errores, total } = leer(prefijo + texto, libro);
      assert.deepEqual(errores, []);
      assert.equal(total, 1);
      assert.equal(filas.length, 1);
      assert.deepEqual(filas[0], { ...fila, razonSocial: 'Contraparte sintética', folio: libro === 'COMPRA' ? '8101' : '9101',
        neto: '100.00', iva: '19.00', exento: '6.50' });
    }
  });
}

test('numera registros lógicos, conserva comillas y saltos internos y separa errores', () => {
  const razon = 'Empresa; "A"\r\nB';
  const texto = archivo(registro({ 6: '"Empresa; ""A""\r\nB"' }), registro({ 0: 'AGREGADO' }), 'a;b', registro());
  assert.deepEqual(leer(texto), { total: 4, filas: [{ ...fila, razonSocial: razon }, { ...fila, linea: 5 }],
    errores: [{ linea: 3, codigo: 'NO_COMPARABLE', mensaje: 'El registro agregado no representa un documento individual.' },
      { linea: 4, codigo: 'RCV_COLUMNAS', mensaje: 'La cantidad de columnas no corresponde al perfil.' }] });
});

test('acepta límites exactos de folio, texto, fecha bisiesta e importes sin redondeo', () => {
  const cambios = { 4: '18446744073709551615', 5: '2024-02-29', 6: 'Ñ'.repeat(150), 10: '999999999999.99' };
  assert.deepEqual(leer(archivo(registro(cambios)), 'COMPRA', '2024-02'), { total: 1, errores: [],
    filas: [{ ...fila, folio: cambios[4], fecha: cambios[5], razonSocial: cambios[6], total: cambios[10] }] });
});

test('informa el campo rechazado sin exponer valores ni descartar el registro válido', () => {
  const casos = [
    [0, 'Reservado', 'CLASE'], [1, '1-1', 'RUT'], [2, '34', 'TIPO'], [3, '1-9', 'RUT'], [3, '3-9', 'RUT'],
    [4, '0', 'FOLIO'], [4, '18446744073709551616', 'FOLIO'], [4, '1.5', 'FOLIO'],
    [5, '2026-12-32', 'FECHA'], [5, '2026-11-30', 'FECHA'], [5, '10/12/2026', 'FECHA'],
    [6, 'X'.repeat(151), 'RAZON'], [7, '-1', 'MONTO'], [8, '1,5', 'MONTO'], [9, '1.999', 'MONTO'],
    [10, '1000000000000', 'MONTO'], [10, '1e2', 'MONTO'], [10, '', 'MONTO']
  ];
  const mensajes = { CLASE: 'La clase de registro no es válida.', RUT: 'Los RUT deben ser válidos y distintos.',
    TIPO: 'Solo se admite el tipo documental 33.', FOLIO: 'El folio no es válido.',
    FECHA: 'La fecha no es válida para el período seleccionado.', RAZON: 'La razón social supera el límite.',
    MONTO: 'Un importe no corresponde al formato admitido.' };
  for (const [campo, valor, codigo] of casos) {
    assert.deepEqual(leer(archivo(registro(), registro({ [campo]: valor }))), { filas: [fila], total: 2,
      errores: [{ linea: 3, codigo: `RCV_${codigo}`, mensaje: mensajes[codigo] }] });
  }
});

test('rechaza el archivo completo ante errores de perfil, sintaxis, codificación y límites', () => {
  const mensajes = { RCV_VACIO: 'El archivo no contiene registros.', RCV_CABECERA: 'El encabezado no corresponde al libro.',
    RCV_INVALIDO: 'El CSV no está bien formado.', RCV_UTF8: 'El archivo debe estar codificado en UTF-8.',
    RCV_LIMITE: 'El archivo supera los límites de lectura.', RCV_PERFIL: 'El libro o el período no es válido.' };
  const casos = [
    ['', 'RCV_VACIO'], [cabecera, 'RCV_VACIO'], [archivo(registro()).replace('Folio', 'folio'), 'RCV_CABECERA'],
    [archivo(registro()), 'RCV_CABECERA', 'VENTA'], [archivo(registro(), '"contenido reservado'), 'RCV_INVALIDO'],
    [Buffer.from([0xff]), 'RCV_UTF8'], [Buffer.alloc(1048577), 'RCV_LIMITE'],
    [archivo(...Array(2001).fill(registro())), 'RCV_LIMITE'], [archivo(registro({ 6: 'X'.repeat(1025) })), 'RCV_LIMITE'],
    [archivo(';'.repeat(64)), 'RCV_LIMITE'], [archivo(Array(6).fill('x'.repeat(900)).join(';')), 'RCV_LIMITE'],
    [archivo(registro()), 'RCV_PERFIL', 'OTRO'],
    [archivo(registro()), 'RCV_PERFIL', 'COMPRA', '2026-13']
  ];
  for (const [dato, codigo, libro, periodo] of casos) {
    assert.throws(() => leer(dato, libro, periodo), { codigo, message: mensajes[codigo] });
  }
  assert.equal(leer(archivo(...Array(2000).fill(registro()))).filas.length, 2000);
});

test('el error de sintaxis tras un campo multilínea identifica el registro sin incluir datos', () => {
  assert.throws(() => leer(archivo(registro({ 6: '"A\r\nB"' }), 'valor"reservado')),
    { codigo: 'RCV_INVALIDO', linea: 3, message: 'El CSV no está bien formado.' });
});
