# Ajustar el stock por conteo físico

Registra la cantidad física de **un producto**. El servidor calcula la diferencia con el saldo consultado; no envíes una diferencia ni una bodega.

1. Consulta `GET /api/conteos/disponibles` con el permiso `inventario:ver`. Cada producto activo incluye `productoId`, `producto`, `cantidadSistema`, `controlaVencimiento` y `version`.
2. Conserva el saldo y la versión del producto seleccionado mientras cuentas. Envía ambos sin cambios a `POST /api/conteos/ajustar` con el permiso `inventario:editar`:

   ```json
   {
     "productoId": 12,
     "cantidadSistema": 17,
     "cantidadContada": 15,
     "version": "<versión recibida>",
     "motivo": "Dos unidades dañadas retiradas del inventario"
   }
   ```

3. Una confirmación `201` devuelve `data` con el identificador del conteo, la `diferencia` firmada (−2 en el ejemplo) y el `saldo` final (15). El movimiento, su motivo y el usuario se consultan en `/api/inventario/kardex`.

Las cantidades son números no negativos de hasta nueve dígitos enteros y tres decimales. El motivo es obligatorio (hasta 200 caracteres). Un conteo sin diferencia se rechaza sin registrar un movimiento.

**Productos con vencimiento:** en un aumento, agrega `"lote": {"codigo": "L-17", "vencimiento": "2030-08-31"}`. En una baja no envíes lote: se descuentan primero los lotes de vencimiento más próximo, incluidos los vencidos.

**Conflicto `409`:** si hubo movimientos o cambió la bodega operativa, vuelve a consultar y a contar antes de confirmar. Un saldo que volvió a su valor inicial no hace válida la versión anterior. Si el stock está distribuido entre bodegas o los lotes no cubren el saldo, no se aplica el ajuste.

`GET /api/conteos/actual` conserva la lectura histórica: el último conteo abierto o cerrado sin ajustar (incluye cantidad contada) o, sin él, el saldo agregado. Para un ajuste nuevo, usa `disponibles`. Un producto con stock distribuido devuelve `ajustable: false` y no puede ajustarse; los demás productos siguen disponibles.
