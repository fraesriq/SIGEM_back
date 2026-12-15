# Catálogo empresarial de productos

`GET /api/productos` entrega el mismo catálogo al inventario y al POS. Incluye `categoriaId` (número o `null`) y `controlaVencimiento` (booleano). El stock suma las existencias de la empresa; el vencimiento indica la primera fecha de un lote con saldo, aunque se desactive el control en el maestro.

| Operación | Permiso | Resultado en `data` |
|---|---|---|
| `GET /api/productos` | `inventario:ver` | Productos de la empresa |
| `GET /api/categorias` | `inventario:ver` | Lista de `{id,nombre}` de la empresa |
| `POST /api/productos` | `inventario:crear` | `201`, `{id}` |
| `PATCH /api/productos/:id` | `inventario:editar` | `200`, `{ok:true}` |

El alta requiere todos los campos del ejemplo. Para editar, envíe solo los campos que cambian. Use `categoriaId: null` para quitar la categoría.

```json
{"codigo":"AR-1","nombre":"Arroz","categoriaId":null,"unidad":"kg","costoPromedio":840.25,"precioVenta":1100,"stockMinimo":2.125,"controlaVencimiento":true}
```

Código, nombre y unidad admiten hasta 40, 150 y 15 caracteres. Costo y precio admiten hasta 12 enteros y 2 decimales; stock mínimo, hasta 9 enteros y 3 decimales. Los tres deben ser números no negativos. Los campos desconocidos, categorías ajenas y valores fuera de rango devuelven `400`. Un código repetido en la misma empresa devuelve `409`.

Cada escritura se confirma con su auditoría. No crea ni ajusta saldos, movimientos, lotes ni listas de precios.
