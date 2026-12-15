const { parse } = require('csv-parse/sync');
const { normalizarRut } = require('../compras/proveedores.service');

const mensajes = {
  RCV_PERFIL: 'El libro o el período no es válido.',
  RCV_CABECERA: 'El encabezado no corresponde al libro.',
  RCV_VACIO: 'El archivo no contiene registros.',
  RCV_INVALIDO: 'El CSV no está bien formado.',
  RCV_UTF8: 'El archivo debe estar codificado en UTF-8.',
  RCV_LIMITE: 'El archivo supera los límites de lectura.',
  RCV_COLUMNAS: 'La cantidad de columnas no corresponde al perfil.',
  RCV_CLASE: 'La clase de registro no es válida.',
  NO_COMPARABLE: 'El registro agregado no representa un documento individual.',
  RCV_RUT: 'Los RUT deben ser válidos y distintos.',
  EMPRESA_NO_CORRESPONDE: 'La fila no corresponde a la empresa de la sesión.',
  RCV_TIPO: 'Solo se admite el tipo documental 33.',
  RCV_FOLIO: 'El folio no es válido.',
  RCV_FECHA: 'La fecha no es válida para el período seleccionado.',
  RCV_RAZON: 'La razón social supera el límite.',
  RCV_MONTO: 'Un importe no corresponde al formato admitido.'
};

function rechazar(codigo, linea) {
  throw Object.assign(new Error(mensajes[codigo]), { codigo }, linea ? { linea } : {});
}

function cabecera(libro) {
  if (libro !== 'COMPRA' && libro !== 'VENTA') rechazar('RCV_PERFIL');
  return ['Clase Registro', 'RUT Empresa', 'Tipo Doc', libro === 'COMPRA' ? 'RUT Proveedor' : 'RUT Receptor',
    'Folio', 'Fecha Docto', 'Razón Social', 'Monto Neto', 'Monto Exento', 'IVA', 'Monto Total'];
}

function plantillaRcv(libro) {
  const campos = cabecera(libro);
  const folio = libro === 'COMPRA' ? '8101' : '9101';
  return `${campos.join(';')}\r\nINDIVIDUAL;1-9;33;3-5;${folio};2026-12-10;Contraparte sintética;100.00;6.50;19.00;125.50\r\n`;
}

function rut(valor) {
  try { return normalizarRut(valor); } catch { rechazar('RCV_RUT'); }
}

function decimal(valor) {
  if (!/^\d{1,12}(?:\.\d{1,2})?$/.test(valor)) rechazar('RCV_MONTO');
  const [entero, fraccion = ''] = valor.split('.');
  return `${entero.replace(/^0+(?=\d)/, '')}.${fraccion.padEnd(2, '0')}`;
}

function individual(campos, linea, periodo, empresaAutorizada) {
  const [clase, empresa, tipo, contraparte, folio, fecha, razonSocial, neto, exento, iva, total] = campos;
  const rutEmpresa = rut(empresa);
  if (empresaAutorizada !== undefined && rutEmpresa !== empresaAutorizada) rechazar('EMPRESA_NO_CORRESPONDE');
  if (clase === 'AGREGADO') rechazar('NO_COMPARABLE');
  if (clase !== 'INDIVIDUAL') rechazar('RCV_CLASE');
  if (tipo !== '33') rechazar('RCV_TIPO');
  const rutContraparte = rut(contraparte);
  if (rutEmpresa === rutContraparte) rechazar('RCV_RUT');
  if (!/^[1-9]\d{0,19}$/.test(folio) || (folio.length === 20 && folio > '18446744073709551615')) rechazar('RCV_FOLIO');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || fecha.slice(0, 7) !== periodo) rechazar('RCV_FECHA');
  const dia = new Date(`${fecha}T00:00:00Z`);
  if (!Number.isFinite(dia.getTime()) || dia.toISOString().slice(0, 10) !== fecha) rechazar('RCV_FECHA');
  if (Array.from(razonSocial).length > 150) rechazar('RCV_RAZON');
  return { linea, clase, rutEmpresa, rutContraparte, tipo: 33, folio, fecha, razonSocial,
    neto: decimal(neto), exento: decimal(exento), iva: decimal(iva), total: decimal(total) };
}

function leerRcv(bytes, libro, periodo, empresaAutorizada) {
  const esperado = cabecera(libro);
  if (typeof periodo !== 'string' || !/^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(periodo)) rechazar('RCV_PERFIL');
  if (!(bytes instanceof Uint8Array)) rechazar('RCV_INVALIDO');
  if (bytes.length > 1024 * 1024) rechazar('RCV_LIMITE');
  let texto;
  try { texto = new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch { rechazar('RCV_UTF8'); }
  const filas = [], errores = [];
  let registros = 0;
  try {
    parse(texto, {
      delimiter: ';', relax_column_count: true, max_record_size: 4096,
      cast(valor, contexto) {
        if (contexto.index >= 64 || valor.length > 1024) rechazar('RCV_LIMITE', registros + 1);
        return valor;
      },
      on_record(campos) {
        const linea = ++registros;
        if (linea === 1) {
          if (campos.length !== esperado.length || campos.some((v, i) => v !== esperado[i])) rechazar('RCV_CABECERA', linea);
        } else {
          if (linea > 2001) rechazar('RCV_LIMITE', linea);
          try {
            if (campos.length !== esperado.length) rechazar('RCV_COLUMNAS');
            filas.push(individual(campos, linea, periodo, empresaAutorizada));
          } catch (error) {
            if (!Object.hasOwn(mensajes, error.codigo)) throw error;
            errores.push({ linea, codigo: error.codigo, mensaje: mensajes[error.codigo] });
          }
        }
        return null; // No acumular una segunda copia de los registros en el lector CSV.
      }
    });
  } catch (error) {
    if (Object.hasOwn(mensajes, error.codigo)) throw error;
    rechazar(error.code === 'CSV_MAX_RECORD_SIZE' ? 'RCV_LIMITE' : 'RCV_INVALIDO', registros + 1);
  }
  if (registros < 2) rechazar('RCV_VACIO');
  return { filas, errores, total: registros - 1 };
}

module.exports = { leerRcv, plantillaRcv };
