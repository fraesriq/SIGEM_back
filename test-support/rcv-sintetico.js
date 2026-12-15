// Datos del perfil académico SIGEM; no son exportaciones del SII.
const { factura, prepararDocumentos } = require('./factura-sintetica');
const cabecera = libro => `Clase Registro;RUT Empresa;Tipo Doc;RUT ${libro === 'COMPRA' ? 'Proveedor' : 'Receptor'};Folio;Fecha Docto;Razón Social;Monto Neto;Monto Exento;IVA;Monto Total`;
const fila = ({folio='8101',rut='3-5',empresa='1-9',total='125.50',clase='INDIVIDUAL',nombre='"Café; ""Sur"""',fecha='2026-12-10'}={}) =>
  [clase,empresa,'33',rut,folio,fecha,nombre,'100.00','6.50','19.00',total].join(';');
const csv = (libro,filas,bom=false) => Buffer.from((bom?'\uFEFF':'')+[cabecera(libro),...filas].join('\r\n')+'\r\n');
const compra = () => csv('COMPRA',[fila(),fila({folio:'8102',total:'126.00'}),fila({folio:'8103'}),
  fila({folio:'9991',rut:'3-0'}),fila({clase:'AGREGADO',folio:''})],true);
const venta = () => csv('VENTA',[fila({folio:'9101'}),fila({folio:'9102',rut:'4-3'})]);
const xmls = () => [
  factura(),factura({folio:'8102'}),factura({folio:'8104'}),factura({folio:'9101',emisor:'1-9',receptor:'3-5'}),
];
module.exports={cabecera,fila,csv,compra,venta,xmls,prepararDocumentos};
