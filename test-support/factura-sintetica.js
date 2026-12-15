// Documento sintético del perfil de prueba; no procede del SII ni lleva firma.
function factura({ folio = '8101', emisor = '3-5', receptor = '1-9', total = '125.50' } = {}) {
  return Buffer.from('\uFEFF' + [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<DTE version="1.0"><Documento ID="F${folio}"><Encabezado>`,
    `<IdDoc><TipoDTE>33</TipoDTE><Folio>${folio}</Folio><FchEmis>2026-12-10</FchEmis></IdDoc>`,
    `<Emisor><RUTEmisor>${emisor}</RUTEmisor><RznSoc>Proveedor sintético</RznSoc></Emisor>`,
    `<Receptor><RUTRecep>${receptor}</RUTRecep><RznSocRecep>Local sintético</RznSocRecep></Receptor>`,
    `<Totales><MntNeto>100</MntNeto><MntExe>6.50</MntExe><IVA>19</IVA><MntTotal>${total}</MntTotal></Totales></Encabezado>`,
    '<Detalle><NroLinDet>1</NroLinDet><NmbItem>Té &amp; café</NmbItem><QtyItem>1.250</QtyItem><PrcItem>80</PrcItem><MontoItem>100</MontoItem></Detalle>',
    '<Detalle><NroLinDet>2</NroLinDet><NmbItem>Exento</NmbItem><QtyItem>1</QtyItem><PrcItem>6.50</PrcItem><MontoItem>6.50</MontoItem></Detalle>',
    '</Documento></DTE>', ''
  ].join('\r\n'));
}

async function prepararDocumentos(query) {
  await query("UPDATE empresa SET rut=CASE id WHEN 1 THEN '1-9' ELSE '2-7' END WHERE id IN (1,2)");
  await query("INSERT INTO tipo_documento(codigo,nombre,afecto_iva) VALUES (33,'Factura electrónica',1)");
  await query("UPDATE usuario SET rol_id=(SELECT id FROM rol WHERE codigo='CONTADOR') WHERE nombre='adminA'");
  await query("INSERT INTO bodega(id,empresa_id,nombre) VALUES(8,1,'Interna')");
  await query("INSERT INTO producto(id,empresa_id,codigo,nombre,precio_venta) VALUES(1,1,'T5-X','Existencia testigo',251)");
  await query('INSERT INTO stock_bodega(producto_id,bodega_id,cantidad) VALUES(1,8,7.250)');
  await query("INSERT INTO lote(id,producto_id,bodega_id,codigo_lote,fecha_vencimiento,cantidad_actual) VALUES(1,1,8,'T5','2039-01-01',7.250)");
}
module.exports = { factura, prepararDocumentos };
