# Consultar el panel de gestión

`GET /api/dashboard?periodo=2024-02` devuelve los indicadores dentro de `data`.
Sin `periodo`, selecciona el mes actual de `America/Santiago`. Usa `AAAA-MM`
(un único valor); un mes inválido devuelve HTTP 400. El mes abarca desde el
primer día hasta el último, ambos inclusive, en la fecha comercial de Chile.

| Permiso vigente | Indicadores del período seleccionado | Indicadores que no cambian al seleccionar otro período |
|---|---|---|
| `ventas:ver` | `ventasPeriodo`, `margenPeriodo`, `margenPctPeriodo` | `ventasHoy`, `ventasAyer`, `ventasSemana` (siete días hasta hoy), `margenMes`, `margenPct` (mes actual), `porCobrar`, `porCobrarVencido` (saldos actuales) |
| `compras:ver` | `comprasPeriodo` | `comprasMes` (mes actual), `porPagar` (saldo actual) |
| `inventario:ver` | — | `bajoMinimo`, `sobrestock` (productos), `lotesProximos`, `lotesVencidos` (lotes) |
| `documentos:ver` | — | `rcvConciliados`, `rcvTotal`, `periodoRcv` (último período RCV disponible) |

`periodo` identifica el mes consultado; `periodoRcv` se omite si no hay RCV.
Los indicadores de un dominio sin permiso **se omiten**, no se sustituyen por
cero. Sin ningún dominio autorizado, la respuesta es `{ "success": true, "data": {} }`.
La empresa y el rol se obtienen de la sesión revalidada, no de parámetros.

## Interpretar los importes

- **Ventas:** total comercial registrado de ventas confirmadas al contado,
  contado una vez por venta. No incluye cotizaciones ni ventas a crédito.
  No es el efectivo recibido ni el monto cobrado. El panel no informa ajustes
  de redondeo ni cobros y no reconstruye ese desglose para ventas históricas.
- **Margen registrado:** suma de márgenes de líneas de `v_margen_venta`, con
  los costos registrados al vender. El importe se redondea al peso; el
  porcentaje usa el margen sin redondear sobre la venta neta de esas líneas
  y se expresa con un decimal. Una venta sin líneas no aporta margen.
  No es utilidad contable ni ventas menos compras.
- **Compras:** total de cabeceras de compra directa confirmada y recibida.
  Ni sus líneas, ni las recepciones ni los pagos vuelven a sumar el importe.
- **Saldos:** suma del saldo vigente de cuentas pendientes o parciales,
  incluso históricas, con referencias de la misma empresa. Un pago reduce
  `porPagar` sin modificar las compras. `porCobrarVencido` considera
  vencimientos anteriores a hoy.

Sin movimientos, los importes y porcentajes del período son cero. Las alertas
siguen las reglas vigentes de T6: stock estrictamente inferior al mínimo por
producto activo; lote con saldo positivo vencido antes de hoy o próximo desde
hoy hasta el límite configurado, inclusive. No se suman unidades de productos
distintos.
