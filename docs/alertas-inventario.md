# Consultar alertas vigentes de inventario

`GET /api/alertas` calcula los avisos al consultar. Requiere una cuenta vigente y el permiso `inventario:ver`. Después de una compra, venta o cambio del plazo de aviso, el cliente debe volver a consultar la lista.

| `tipo` | Cuándo aparece |
|---|---|
| `STOCK_MINIMO` | El stock total de un producto activo en bodegas de su empresa es **menor** que su mínimo. Sin existencias se compara cero; igualar el mínimo no genera aviso. |
| `VENCIMIENTO` | El lote tiene saldo positivo en una bodega de la empresa y su vencimiento no supera el último día del plazo. El mensaje identifica el lote y distingue los ya vencidos de los que vencen hoy o más adelante. |

El plazo usa la fecha de Chile y días calendario. El parámetro empresarial `dias_alerta_vencimiento` admite enteros de 0 a 365; si no existe se usan 7. Con 0 aparecen los lotes vencidos y los que vencen hoy.

Cada elemento de `data` incluye `id`, `tipo`, `mensaje` y `leida: false`. Solo los avisos de lote incluyen `fechaLimite` (`AAAA-MM-DD`). Los identificadores `stock:<productoId>` y `lote:<loteId>` son estables para renderizar la lista, **no** para marcar avisos como leídos.

`PATCH /api/alertas/:id/leida` conserva el marcado de registros históricos de stock mínimo y vencimiento por ID numérico, con el mismo permiso y aislamiento empresarial. No modifica las condiciones vigentes ni las alertas tributarias. Los registros históricos no se mezclan con la lista calculada.
