// PRECIO (centavos) × CANTIDAD (milésimas) conserva cinco decimales hasta la suma final.
function liquidar(detalles, medioPago) {
  let suma = 0n;
  for (const { producto, unidades } of detalles) {
    const [entero, decimal = ''] = String(producto.precioVenta).split('.');
    const centavos = BigInt(entero + decimal.padEnd(2, '0'));
    suma += centavos * BigInt(unidades);
  }
  const comercial = (suma + 50000n) / 100000n;
  const resto = comercial % 10n;
  const ajuste = medioPago !== 'EFECTIVO' ? 0n : resto <= 5n ? -resto : 10n - resto;
  const cobro = comercial + ajuste;
  // El máximo entero representable por DECIMAL(14,2) tiene doce dígitos.
  if (comercial > 999999999999n || cobro > 999999999999n)
    throw Object.assign(new Error('El importe supera el máximo permitido'), { statusCode: 400 });
  return { totalComercial: Number(comercial), ajusteRedondeo: Number(ajuste), montoCobrado: Number(cobro) };
}

module.exports = { liquidar };
