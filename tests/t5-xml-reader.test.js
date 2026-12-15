const test = require('node:test');
const assert = require('node:assert/strict');

// Aislar el catálogo que exporta el normalizador real, sin configurar ni abrir MySQL.
const db = require.resolve('../src/config/database');
require.cache[db] = { id: db, filename: db, loaded: true, exports: Object.freeze({}) };
const { leerFactura } = require('../src/modules/documentos/factura33');
delete require.cache[db];

const detalle = '<Detalle><NroLinDet>1</NroLinDet><NmbItem>Té &amp; café</NmbItem>' +
  '<QtyItem>1.125</QtyItem><PrcItem>12.50</PrcItem><MontoItem>14.07</MontoItem></Detalle>';
const xml = '\uFEFF<?xml version="1.0" encoding="UTF-8"?>\r\n<DTE version="1.0"><Documento ID="T33F7">' +
  '<Encabezado><IdDoc><TipoDTE>33</TipoDTE><Folio>7</Folio><FchEmis>2024-02-29</FchEmis></IdDoc>' +
  '<Emisor><RUTEmisor>12.345.670-k</RUTEmisor><RznSoc>A</RznSoc></Emisor>' +
  '<Receptor><RUTRecep>1-9</RUTRecep><RznSocRecep>B</RznSocRecep></Receptor>' +
  '<Totales><MntNeto>12.00</MntNeto><TasaIVA>19</TasaIVA><IVA>2.00</IVA><MntTotal>14.01</MntTotal></Totales>' +
  '</Encabezado>' + detalle + '</Documento></DTE>';
const leer = texto => leerFactura(Buffer.from(texto));
const uri = 'http://www.sii.cl/SiiDte';
test('extrae los campos sin recalcular y conserva los bytes con BOM y CRLF', () => {
  const esperado = { folio: '7', rutEmisor: '12345670-K', rutReceptor: '1-9', fecha: '2024-02-29',
    neto: '12.00', exento: '0', iva: '2.00', total: '14.01',
    detalles: [{ linea: 1, descripcion: 'Té & café', cantidad: '1.125', precio: '12.50', monto: '14.07' }] };
  for (const original of [xml, xml.replace('<DTE ', `<DTE xmlns="${uri}" `),
    xml.replace(/<(\/?)([A-Z])/g, '<$1s:$2').replace('<s:DTE ', `<s:DTE xmlns:s="${uri}" `)]) {
    const factura = leer(original);
    assert.deepEqual(factura, { original, ...esperado });
    assert.deepEqual(Buffer.from(factura.original), Buffer.from(original));
  }
});
test('acepta los máximos de almacenamiento y múltiples líneas diferentes', () => {
  const factura = leer(xml.replace('<IVA>', '<MntExe>0.10</MntExe><IVA>')
    .replace('>7<', '>18446744073709551615<').replace(detalle, detalle + detalle
      .replace('>1<', '>65535<').replace('1.125', '999999999.999').replace('12.50', '999999999999.99')));
  assert.equal(factura.folio, '18446744073709551615');
  assert.equal(factura.exento, '0.10');
  assert.deepEqual(factura.detalles[1], { linea: 65535, descripcion: 'Té & café',
    cantidad: '999999999.999', precio: '999999999999.99', monto: '14.07' });
});
const errores = {
  XML_INVALIDO: 'El XML no está bien formado.',
  XML_PERFIL: 'La estructura no corresponde a una factura individual tipo 33.',
  XML_CODIFICACION: 'La factura debe estar codificada en UTF-8.',
  XML_RESTRINGIDO: 'La factura contiene construcciones XML no admitidas.',
  XML_LIMITE: 'La factura supera los límites de lectura.',
  XML_DATOS: 'La factura contiene un campo obligatorio ausente o un valor no válido.'
};
const rechaza = (dato, codigo) => assert.throws(() => leerFactura(typeof dato === 'string' ? Buffer.from(dato) : dato),
  { codigo, message: errores[codigo] });
test('rechaza sintaxis, declaraciones y codificación fuera del perfil', () => {
  rechaza(xml.replace('</IdDoc>', '</Otro>'), 'XML_INVALIDO');
  rechaza(xml.replace('UTF-8', 'ASCII'), 'XML_CODIFICACION');
  rechaza(Buffer.from([0xff]), 'XML_CODIFICACION');
  rechaza(xml.replace('<DTE ', '<!DOCTYPE DTE><DTE '), 'XML_RESTRINGIDO');
  // La declaración es inerte: el identificador no es una ubicación y la entidad no se referencia.
  rechaza(xml.replace('<DTE ', '<!DOCTYPE DTE [<!ENTITY aviso SYSTEM "urn:sigem:prueba-inerte">]><DTE '), 'XML_RESTRINGIDO');
  rechaza(xml.replace('<DTE ', '<?nota local?><DTE '), 'XML_RESTRINGIDO');
});
test('exige rutas únicas sin campos ajenos, envoltorios ni mezcla de espacios de nombres', () => {
  for (const [antes, despues] of [
    ['>33<', '>34<'], ['<Documento ', '<Documento><Documento '], ['<Folio>', '<Folio>8</Folio><Folio>'],
    ['<Emisor>', '<Emisor><Folio>8</Folio>'], ['<Emisor>', '<Emisor xmlns="urn:local">'],
    ['<Emisor>', '<Emisor/><Emisor>'], ['<IdDoc>', '<IdDoc otro="valor">']
  ]) rechaza(xml.replace(antes, despues), 'XML_PERFIL');
});
test('valida presencia, identidad, calendario, escala y rango de cada detalle', () => {
  for (const [antes, despues] of [
    ['1-9', '1-0'], ['12.345.670-k', '12.345.670-1'], ['2024-02-29', '2023-02-29'],
    ['>7<', '>18446744073709551616<'], ['>7<', '>0<'], ['12.00', '1000000000000'],
    ['2.00</IVA>', '2.001</IVA>'], ['14.01', '-1'], ['1.125', '0'], ['1.125', '1.1250'],
    ['12.50', '1e2'], ['14.07', '0.123'], ['Té &amp; café', 'ñ'.repeat(201)],
    ['>1<', '>65536<'], [detalle, ''], [detalle, detalle + detalle], ['<MontoItem>14.07</MontoItem>', ''],
    ['<MntNeto>12.00</MntNeto>', ''], ['<IVA>2.00</IVA>', ''], ['<MntTotal>14.01</MntTotal>', '']
  ]) rechaza(xml.replace(antes, despues), 'XML_DATOS');
});
test('aplica límites antes de entregar datos', () => {
  rechaza(Buffer.alloc(1024 * 1024 + 1, 32), 'XML_LIMITE');
  rechaza(xml.replace('Té &amp; café', 'a'.repeat(4097)), 'XML_LIMITE');
  rechaza(xml.replace(detalle, Array.from({ length: 501 }, (_, i) =>
    detalle.replace('>1<', `>${i + 1}<`)).join('')), 'XML_LIMITE');
});
