# Confirmar una compra directa

`POST /api/compras` registra la orden como recibida, ingresa las existencias y genera la cuenta por pagar en una sola transacción. Requiere `compras:crear`. El negocio y el usuario se obtienen de la sesión; no se envía una bodega.

```json
{
  "confirmacionId": "ec433635-a546-4f4c-b9ec-88b167f75299",
  "proveedorId": 1,
  "condicionPago": "PAGADA",
  "lineas": [{ "productoId": 5, "cantidad": 20, "costoUnitario": 100 }]
}
```

El costo unitario es **neto**: en el ejemplo, el neto es 2.000, el IVA es 380 y el total es 2.380. Se redondea cada cantidad × costo al centavo más cercano (medio centavo hacia arriba); sobre la suma se aplica el 19 % y se redondea de la misma forma. La compra no actualiza el precio ni el costo maestro del producto.

| Campo | Regla |
|---|---|
| `confirmacionId` | Generar un UUID por operación y conservarlo al reintentar. El mismo contenido, incluso con líneas reordenadas, devuelve el resumen original sin más movimientos. Cambiar el contenido con la misma clave produce `409`. |
| `lineas` | Al menos un producto activo del negocio, sin repetir. Cantidad positiva con hasta tres decimales; costo no negativo con hasta dos. No se admiten claves adicionales. |
| `lote` | Solo para productos con vencimiento y obligatorio en ese caso. Ejemplo: `{"codigo":"L1","vencimiento":"2099-12-31"}`. No se permiten lotes vencidos. |
| `condicionPago` | `PAGADA`: saldo cero y vencimiento en la fecha de emisión. `PENDIENTE`: saldo total y vencimiento según los días de pago del proveedor. No registra liquidaciones. |

Una confirmación exitosa responde `201` con `data: {id, numero, totalNeto, totalIva, total}`. Para consultar el historial, `GET /api/compras` requiere `compras:ver` y devuelve `data` con las compras directas del negocio, proveedor, fecha, condición de pago, importes y detalle de productos. Las órdenes anteriores sin UUID siguen disponibles en `/api/ordenes-compra`.
