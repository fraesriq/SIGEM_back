const error = (message, statusCode = 409) => Object.assign(new Error(message), { statusCode });
const LIMITE = 999999999999; // DECIMAL(12,3), expresado en milésimas.

function milesimas(valor) {
  const texto = String(valor);
  if (!/^\d{1,9}(\.\d{1,3})?$/.test(texto)) throw error('Cantidad fuera del rango de inventario', 400);
  const [entero, decimal = ''] = texto.split('.');
  return Number(entero) * 1000 + Number(decimal.padEnd(3, '0'));
}

// La fila de empresa es el primer bloqueo en los tres escritores; nunca se usa una bodega global.
async function bloquearBodega(conn, empresaId) {
  const [[empresa]] = await conn.execute('SELECT id FROM empresa WHERE id=? FOR UPDATE', [empresaId]);
  if (!empresa) throw error('Empresa no disponible', 404);
  const [[param]] = await conn.execute("SELECT valor FROM parametro_empresa WHERE empresa_id=? AND clave='bodega_venta_id'", [empresaId]);
  const [bodegas] = await conn.execute('SELECT id FROM bodega WHERE empresa_id=? AND activa=1 ORDER BY id FOR SHARE', [empresaId]);
  const id = param ? bodegas.find(b => String(b.id) === param.valor)?.id : bodegas.length === 1 && bodegas[0].id;
  if (!id) throw error('El negocio no tiene un inventario operativo inequívoco');
  return id;
}

async function cargarProducto(conn, empresaId, bodegaId, productoId, operacion = 'inventario') {
  const [[p]] = await conn.execute(`SELECT id,nombre,precio_venta AS precioVenta,costo_promedio AS costoPromedio,
    controla_vencimiento AS controlaVencimiento FROM producto WHERE empresa_id=? AND id=? AND activo=1 FOR UPDATE`, [empresaId, productoId]);
  if (!p) throw error(operacion === 'venta' ? `El producto ${productoId} no existe o está inactivo` : 'Producto no disponible', 404);
  const [saldos] = await conn.execute(`SELECT s.bodega_id,s.cantidad FROM stock_bodega s JOIN bodega b ON b.id=s.bodega_id
    WHERE s.producto_id=? AND b.empresa_id=? FOR UPDATE`, [productoId, empresaId]);
  if (operacion !== 'venta' && saldos.some(s => s.bodega_id !== bodegaId && Number(s.cantidad) !== 0))
    throw error('El stock del producto está distribuido; no se puede confirmar la operación');
  return { ...p, controlaVencimiento: Boolean(p.controlaVencimiento), stock: Number(saldos.find(s => s.bodega_id === bodegaId)?.cantidad ?? 0) };
}

function validarLote(lote) {
  const codigo = lote?.codigo;
  const v = lote?.vencimiento;
  if (typeof codigo !== 'string' || !codigo.trim() || [...codigo.trim()].length > 40 ||
      typeof v !== 'string' || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(v) ||
      Number.isNaN(Date.parse(v)) || new Date(`${v}T00:00:00Z`).toISOString().slice(0, 10) !== v)
    throw error('Indica código y fecha de vencimiento válidos para el lote', 400);
  return { codigo: codigo.trim(), vencimiento: v };
}

async function partesMovimiento(conn, { producto, bodegaId, lote, fecha, tipo }, entrada, unidades) {
  const [lotes] = await conn.execute(`SELECT id,codigo_lote,fecha_vencimiento,cantidad_actual FROM lote
    WHERE producto_id=? AND bodega_id=? AND cantidad_actual>0
    ORDER BY fecha_vencimiento IS NULL, fecha_vencimiento, id FOR UPDATE`, [producto.id, bodegaId]);
  if (!producto.controlaVencimiento) {
    if (lote) throw error('El producto no requiere datos de lote', 400);
    if (lotes.length) throw error('El producto tiene saldo por lote incompatible con su ficha');
    return [{ loteId: null, unidades }];
  }
  if (lotes.reduce((s, l) => s + milesimas(l.cantidad_actual), 0) !== milesimas(producto.stock))
    throw error('El saldo por lote no coincide con el inventario');
  if (entrada) {
    const { codigo, vencimiento } = validarLote(lote);
    const [[actual]] = await conn.execute(`SELECT id,fecha_vencimiento FROM lote WHERE producto_id=? AND bodega_id=? AND codigo_lote=? FOR UPDATE`, [producto.id, bodegaId, codigo]);
    if (actual && actual.fecha_vencimiento !== vencimiento) throw error('El lote ya tiene otra fecha de vencimiento');
    if (actual) return [{ loteId: actual.id, unidades }];
    const [nuevo] = await conn.execute('INSERT INTO lote(producto_id,bodega_id,codigo_lote,fecha_vencimiento) VALUES(?,?,?,?)', [producto.id, bodegaId, codigo, vencimiento]);
    return [{ loteId: nuevo.insertId, unidades }];
  }
  if (lote) throw error('La salida asigna automáticamente los lotes', 400);
  const partes = [];
  for (const l of lotes) {
    // El conteo físico también incluye unidades vencidas; el POS nunca las vende.
    if (tipo === 'SALIDA_VENTA' && l.fecha_vencimiento != null && l.fecha_vencimiento < fecha.slice(0, 10)) continue;
    const toma = Math.min(unidades, milesimas(l.cantidad_actual));
    partes.push({ loteId: l.id, unidades: toma });
    unidades -= toma;
    if (!unidades) break;
  }
  if (unidades) throw error(tipo === 'SALIDA_VENTA'
    ? `No hay lotes vigentes suficientes de ${producto.nombre} (faltan ${unidades / 1000}; puede haber lotes vencidos)`
    : 'Los lotes no cubren la cantidad del ajuste');
  return partes;
}

async function aplicarMovimiento(conn, args) {
  const { empresaId, usuarioId, bodegaId, producto, tipo, cantidad, costoUnitario, referenciaTipo, referenciaId, motivo, fecha } = args;
  const entrada = ['ENTRADA_COMPRA', 'AJUSTE_POSITIVO'].includes(tipo);
  if (!entrada && !['SALIDA_VENTA', 'AJUSTE_NEGATIVO'].includes(tipo)) throw error('Movimiento inválido', 400);
  const unidades = milesimas(cantidad), signo = entrada ? 1 : -1;
  if (!unidades) throw error('El movimiento debe tener una cantidad positiva', 400);
  let saldo = milesimas(producto.stock);
  if (saldo + signo * unidades < 0 || saldo + signo * unidades > LIMITE) throw error('Stock insuficiente o fuera de rango');
  const partes = await partesMovimiento(conn, args, entrada, unidades);
  const resultado = [];
  for (const parte of partes) {
    saldo += signo * parte.unidades;
    const magnitud = parte.unidades / 1000;
    if (parte.loteId) await conn.execute('UPDATE lote SET cantidad_actual=cantidad_actual+? WHERE id=? AND producto_id=? AND bodega_id=?',
      [signo * magnitud, parte.loteId, producto.id, bodegaId]);
    await conn.execute(`INSERT INTO stock_bodega(producto_id,bodega_id,cantidad,actualizado_en) VALUES(?,?,?,?)
      ON DUPLICATE KEY UPDATE cantidad=?,actualizado_en=?`, [producto.id, bodegaId, saldo / 1000, fecha, saldo / 1000, fecha]);
    await conn.execute(`INSERT INTO movimiento_inventario(empresa_id,producto_id,bodega_id,lote_id,tipo,cantidad,costo_unitario,
      saldo_posterior,referencia_tipo,referencia_id,motivo,usuario_id,fecha) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    [empresaId, producto.id, bodegaId, parte.loteId, tipo, magnitud, costoUnitario, saldo / 1000, referenciaTipo, referenciaId, motivo, usuarioId, fecha]);
    resultado.push({ loteId: parte.loteId, cantidad: magnitud, saldo: saldo / 1000 });
  }
  return resultado;
}

module.exports = { bloquearBodega, cargarProducto, aplicarMovimiento, milesimas };
