# Consultar el resumen diario de cobros

`GET /api/reportes/resumen-cobros` devuelve las ventas confirmadas de la empresa autenticada, agrupadas por fecha, medio de pago y evidencia del cobro. La sesión debe tener **ambos** permisos: `reportes:ver` y `ventas:ver`.

```http
GET /api/reportes/resumen-cobros?desde=2024-02-29&hasta=2024-02-29
```

Los dos extremos son inclusivos. Cada fecha omitida toma el día actual en Chile (`America/Santiago`). Una fecha inexistente, un formato distinto de `YYYY-MM-DD` o un periodo invertido devuelve `400`. Sin autenticación se devuelve `401`; sin ambos permisos, `403`.

```json
{
  "success": true,
  "data": [
    {"fecha":"2024-02-29","medioPago":"EFECTIVO","evidencia":"HISTORICO","ventas":1,"totalComercial":125,"ajusteRedondeo":null,"montoCobrado":null},
    {"fecha":"2024-02-29","medioPago":"EFECTIVO","evidencia":"REGISTRADO","ventas":1,"totalComercial":126,"ajusteRedondeo":4,"montoCobrado":130}
  ]
}
```

`ventas` cuenta operaciones, no líneas. `totalComercial` suma los totales de venta en pesos. En `REGISTRADO`, `ajusteRedondeo` suma los ajustes con signo y `montoCobrado` suma lo cobrado según la auditoría de creación. Una venta se cuenta una sola vez.

En `HISTORICO` no hay un desglose verificable: `null` significa **desconocido**, no cero. No se aplica retroactivamente la regla vigente de efectivo. Si la venta no tiene medio de pago, `medioPago` también es `null`. Un periodo sin ventas confirmadas devuelve `data: []`.
