# Ventas inmediatas a consumidor final

El POS registra ventas sin identificar al comprador. Ambos endpoints requieren sesión y permiso `ventas:crear`. No consultan clientes, procesan pagos bancarios ni emiten documentos tributarios.

1. **Calcular:** `POST /api/ventas/calculo` con `{"medioPago":"EFECTIVO","lineas":[{"productoId":1,"cantidad":0.5}]}`. Devuelve `data` con `totalComercial`, `ajusteRedondeo` y `montoCobrado`. No reserva inventario ni requiere efectivo recibido.
2. **Confirmar:** `POST /api/ventas` con los mismos campos. En efectivo se exige `recibido` en pesos enteros, suficiente para cubrir `montoCobrado`. En tarjeta o transferencia no se admite `recibido`. Puede incluirse `formaPago: "CONTADO"` y un `folioExterno` de hasta 30 caracteres.
3. **Evitar cobros obsoletos:** el POS envía `totalComercialEsperado` y `montoCobroEsperado` con los importes mostrados. Si alguno difiere del definitivo bajo bloqueo, la API devuelve `409` sin registrar la venta, incluso si un nuevo precio termina en la misma decena de efectivo. Recalcular antes de confirmar.

Solo se admiten `EFECTIVO`, `TARJETA` y `TRANSFERENCIA`. Los identificadores y cantidades deben ser números JSON; la cantidad admite hasta tres decimales. Los campos no declarados se rechazan.

| Ejemplo: 0,5 unidades a $251 | Total comercial | Ajuste | Cobro | Recibido | Vuelto |
|---|---:|---:|---:|---:|---:|
| Efectivo | 126 | +4 | 130 | 200 | 70 |
| Tarjeta o transferencia | 126 | 0 | 126 | `null` | `null` |

La suma exacta se redondea una sola vez al peso (medio peso hacia arriba). Solo en efectivo, terminaciones 1–5 bajan a la decena anterior y 6–9 suben. El ajuste no modifica `venta.total` ni la base del desglose neto/IVA.

La confirmación devuelve `201` con `data: {id, numero, total, totalComercial, ajusteRedondeo, montoCobrado, medioPago, recibido, vuelto}`. `total` sigue siendo el total comercial. La venta, los detalles, el stock, los lotes, el kardex y el desglose de cobro en la auditoría `CREAR`/`venta` se confirman juntos. No se genera cuenta por cobrar.
