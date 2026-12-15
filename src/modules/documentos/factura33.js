const { SaxesParser } = require('saxes');
const { normalizarRut } = require('../compras/proveedores.service');

const SII = 'http://www.sii.cl/SiiDte';
const XMLNS = 'http://www.w3.org/2000/xmlns/';
const mensajes = {
  XML_INVALIDO: 'El XML no está bien formado.',
  XML_PERFIL: 'La estructura no corresponde a una factura individual tipo 33.',
  XML_CODIFICACION: 'La factura debe estar codificada en UTF-8.',
  XML_RESTRINGIDO: 'La factura contiene construcciones XML no admitidas.',
  XML_LIMITE: 'La factura supera los límites de lectura.',
  XML_DATOS: 'La factura contiene un campo obligatorio ausente o un valor no válido.'
};
function rechazar(codigo) {
  throw Object.assign(new Error(mensajes[codigo]), { codigo });
}

const hijos = new Map(Object.entries({
  DTE: ['Documento'],
  Documento: ['Encabezado', 'Detalle'],
  Encabezado: ['IdDoc', 'Emisor', 'Receptor', 'Totales'],
  IdDoc: ['TipoDTE', 'Folio', 'FchEmis'],
  Emisor: ['RUTEmisor', 'RznSoc'],
  Receptor: ['RUTRecep', 'RznSocRecep'],
  Totales: ['MntNeto', 'MntExe', 'TasaIVA', 'IVA', 'MntTotal'],
  Detalle: ['NroLinDet', 'NmbItem', 'QtyItem', 'PrcItem', 'MontoItem']
}));

function validarAtributos(tag) {
  for (const a of Object.values(tag.attributes)) {
    if (a.uri === XMLNS && a.value === SII) continue;
    if (!a.uri && tag.local === 'DTE' && a.local === 'version' && a.value === '1.0') continue;
    if (!a.uri && tag.local === 'Documento' && a.local === 'ID' && a.value.length <= 128) continue;
    rechazar('XML_PERFIL');
  }
}

function extraer(original) {
  if (/<!DOCTYPE|<!ENTITY/.test(original)) rechazar('XML_RESTRINGIDO');
  const parser = new SaxesParser({ xmlns: true });
  parser.on('error', () => rechazar('XML_INVALIDO'));
  parser.on('doctype', () => rechazar('XML_RESTRINGIDO'));
  parser.on('processinginstruction', () => rechazar('XML_RESTRINGIDO'));
  parser.on('xmldecl', ({ version, encoding }) => {
    if (version !== '1.0') rechazar('XML_PERFIL');
    if (encoding && encoding.toUpperCase() !== 'UTF-8') rechazar('XML_CODIFICACION');
  });

  const pila = [];
  const cabecera = Object.create(null);
  const detalles = [];
  let uri, nodos = 0;
  parser.on('opentag', tag => {
    if (++nodos > 4096 || pila.length >= 5) rechazar('XML_LIMITE');
    const padre = pila.at(-1);
    const nombre = tag.local;
    if (!padre) {
      uri = tag.uri;
      if (nombre !== 'DTE' || (uri && uri !== SII)) rechazar('XML_PERFIL');
    } else {
      if (tag.uri !== uri || !hijos.get(padre.nombre)?.includes(nombre)) rechazar('XML_PERFIL');
      if (nombre !== 'Detalle' && padre.vistos.has(nombre)) rechazar('XML_PERFIL');
      padre.vistos.add(nombre);
    }
    validarAtributos(tag);
    let campos = padre?.campos ?? cabecera;
    if (nombre === 'Detalle') {
      if (detalles.length >= 500) rechazar('XML_LIMITE');
      campos = Object.create(null);
      detalles.push(campos);
    }
    pila.push({ nombre, campos, vistos: new Set(), texto: '' });
  });
  const texto = valor => {
    const actual = pila.at(-1);
    if (!actual || hijos.has(actual.nombre)) {
      if (!/^[ \t\r\n]*$/.test(valor)) rechazar('XML_PERFIL');
      return;
    }
    if (actual.texto.length + valor.length > 4096) rechazar('XML_LIMITE');
    actual.texto += valor;
  };
  parser.on('text', texto);
  parser.on('cdata', texto);
  parser.on('closetag', () => {
    const actual = pila.pop();
    if (!hijos.has(actual.nombre)) actual.campos[actual.nombre] = actual.texto.trim();
  });
  parser.write(original).close();
  return { cabecera, detalles };
}

function decimal(valor, enteros = 12, escala = 2) {
  if (!valor || !/^\d+(?:\.\d+)?$/.test(valor)) rechazar('XML_DATOS');
  const [entero, fraccion = ''] = valor.split('.');
  if (entero.length > enteros || fraccion.length > escala) rechazar('XML_DATOS');
  return valor;
}

function enteroPositivo(valor, maximo) {
  if (!valor || !/^[1-9]\d*$/.test(valor) || valor.length > maximo.length ||
    (valor.length === maximo.length && valor > maximo)) rechazar('XML_DATOS');
  return valor;
}

function fechaValida(valor) {
  if (!/^[1-9]\d{3}-\d{2}-\d{2}$/.test(valor)) rechazar('XML_DATOS');
  const fecha = new Date(`${valor}T00:00:00Z`);
  if (!Number.isFinite(fecha.getTime()) || fecha.toISOString().slice(0, 10) !== valor) rechazar('XML_DATOS');
  return valor;
}

function rut(valor) {
  try { return normalizarRut(valor); } catch { rechazar('XML_DATOS'); }
}

function leerFactura(bytes) {
  if (!Buffer.isBuffer(bytes) || !bytes.length) rechazar('XML_INVALIDO');
  if (bytes.length > 1024 * 1024) rechazar('XML_LIMITE');
  let original;
  try {
    original = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch { rechazar('XML_CODIFICACION'); }
  const { cabecera: c, detalles } = extraer(original);
  if (c.TipoDTE !== '33') rechazar('XML_PERFIL');
  if (!detalles.length) rechazar('XML_DATOS');
  const lineas = new Set();
  return {
    original, folio: enteroPositivo(c.Folio, '18446744073709551615'),
    rutEmisor: rut(c.RUTEmisor), rutReceptor: rut(c.RUTRecep), fecha: fechaValida(c.FchEmis),
    neto: decimal(c.MntNeto), exento: decimal(c.MntExe ?? '0'), iva: decimal(c.IVA), total: decimal(c.MntTotal),
    detalles: detalles.map(d => {
      const linea = Number(enteroPositivo(d.NroLinDet, '65535'));
      if (lineas.has(linea) || !d.NmbItem || Array.from(d.NmbItem).length > 200) rechazar('XML_DATOS');
      lineas.add(linea);
      const cantidad = decimal(d.QtyItem, 9, 3);
      if (!/[1-9]/.test(cantidad)) rechazar('XML_DATOS');
      return { linea, descripcion: d.NmbItem, cantidad, precio: decimal(d.PrcItem), monto: decimal(d.MontoItem) };
    })
  };
}

module.exports = { leerFactura };
