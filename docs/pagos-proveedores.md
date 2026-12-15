# Liquidar una cuenta por pagar

`GET /api/cuentas-por-pagar` (`compras:ver`) devuelve las obligaciones de la empresa. Para consultar un proveedor, use `?proveedorId=12`. Cada fila conserva el documento, vencimiento, saldo y estado originales del listado; `ordenCompraId` identifica la compra relacionada cuando existe.

Para liquidar una cuenta `PENDIENTE`, envíe `POST /api/cuentas-por-pagar/:id/pago` con permiso `compras:editar`:

```json
{"medioPago":"TRANSFERENCIA"}
```

El medio puede ser `EFECTIVO`, `TRANSFERENCIA`, `CHEQUE`, `TARJETA` u `OTRO`. No envíe un monto: el servidor toma el saldo íntegro. La respuesta contiene `data: {"estado":"PAGADA","saldo":0}`. Repetir la confirmación no genera otro pago ni otra auditoría.

| Caso | Qué muestra o permite |
|---|---|
| Compra directa pagada al registrarse | `pagadaEnOrigen: true`, sin deuda ni liquidación posterior. `fechaPago` y `responsable` son nulos. |
| Obligación liquidada posteriormente | Saldo cero; `fechaPago` indica el día en Chile y `responsable` identifica a quien registró el pago. |
| Compra gratuita registrada como pendiente | Si **el total y el saldo** son cero, «Cerrar sin pago» confirma con `{}` sin exigir medio de pago. Queda `PAGADA` como estado terminal, sin fila en `pago_proveedor`. `cierreSinImporte` muestra fecha y responsable de la auditoría; no es una compra pagada en origen. |
| Historial con varios pagos | Una sola fila por obligación; se muestra el último pago por fecha y, en caso de empate, por identificador. |
| Parcial, anulada, saldo no íntegro o pendiente con pago previo | La confirmación devuelve `409`. No admite abonos ni reaperturas. |

Para una obligación de total cero, enviar un medio de pago válido explícito devuelve `409`, incluso si ya se cerró. No se modifica la cuenta ni se registra un evento. Reenviar `{}` sigue siendo seguro.

Una obligación inexistente o de otra empresa devuelve el mismo `404`. El pago, el saldo y la auditoría se guardan en una transacción; no se modifica la compra, la recepción ni el inventario.
