# SIGEM-Pyme v2.0 — T3
Local only: backend `develop` at `ef4b7df`, frontend `Develop` at `0647838`. No T3 commits or publication. Three-hour limit; ask-on-risk if publication is later requested.
Forecast: 1,000–1,600 authored lines. Node HTTP/MySQL tests, Vitest, typecheck, build, Chrome + API + MySQL and independent verification.

## Specs
- S1 — “Prioriza conservar el modelo existente.” Reuse order/receipt/count/warehouse/lot/movement/payable/audit; local DDL and migrations only.
- S2 — “Registro directo de compras.” Multi-line, calculated net costs and VAT, supplier, immediate confirmation and history. “sin implementar todavía la gestión de liquidación de obligaciones.”
- S3 — “Todas las escrituras deben pertenecer a una misma transacción.” “Garantizar que un reenvío de la misma confirmación no incremente dos veces el inventario.”
- S4 — “Stock único por negocio.” “Reutilizar la lógica de consumo de lotes utilizada por el POS.” No warehouse selection or stock administration.
- S5 — “Entradas por compras.” “Salidas por ventas.” “Ajustes positivos.” “Ajustes negativos.” Existing kardex with origin, actor and balance.
- S6 — “Detectar modificaciones concurrentes del stock para no sobrescribir ventas o compras realizadas después de la consulta inicial.” Physical count, reason, snapshot, nonnegative balance and lot consistency.
- S7 — “Revalidación de cuenta.” “Autorización efectiva.” “Aislamiento por empresa.” “Auditoría transaccional.” No foreign identifiers or writes on audit failure.
- S8 — “Entrada: +20.” “Venta: -3.” “Ajuste: -2.” “Saldo final: 15.” Local Chrome, persistence, separate expiry case, tests listed in L1 and full regression suites.
- S9 — “No realizar commits de T3 sin autorización.” “No iniciar T4.” No remote services, deployment, `.env` edits, QA/main changes or provider settlement.

## Tasks
- A — S1/S3/S4/S5/S7, inline: POS tenant warehouse and fractional FEFO RED 409 vs 201 → GREEN. Simultaneous POS/purchase and table-level rollback verified. No commit.
- B — S1/S2/S3/S4/S7, delegated: purchase endpoints, 004, HTTP tests and docs. RED before routes; GREEN with 004 applied to a fresh fixture. No commit.
- C — S4/S5/S6/S7, delegated: current counts, adjustment writer, tests/docs. RED missing version → GREEN 3/3. No commit.
- D — S2/S4/S5/S6/S8, inline frontend integration, Chrome/SQL and final independent recheck complete. No commit.

## Log
L1 — Original request:

# SIGEM-Pyme v2.0 — Cierre T2 e implementación T3

## T2 — Cierre técnico

Acepto los resultados funcionales y técnicos de T2.

Autorizo realizar los commits locales de T2 en ambos repositorios, sin push.

Antes de realizar los commits:

- Verifica que el candidato coincida con el código validado.
- Incluye exclusivamente los archivos correspondientes a T2.
- Excluye configuraciones locales, credenciales, DDL original y artefactos temporales.
- Respeta las convenciones de commits de cada repositorio.
- Registra la validación técnica satisfactoria y la ausencia de receipt nativo.
- Preserva los commits locales de T1.

No publiques ni ejecutes despliegues.

# T3 — Compras directas e inventario

## Objetivo

Completar el ingreso de mercadería y los ajustes de inventario, cerrando el ciclo comercial básico de SIGEM-Pyme.

RF asociados:

- RF-06: Registro directo de compras.
- RF-07: Actualización automática de existencias.
- RF-11: Kardex.
- RF-12: Ajuste simple de inventario.

Preparar los datos de compra pagada o pendiente requeridos por RF-08, sin implementar todavía la gestión de liquidación de obligaciones.

## Repositorios

Backend:
/Applications/MAMP/htdocs/aiep/SIGEM_back
Rama develop.

Frontend:
/Applications/MAMP/htdocs/aiep/SIGEM_front
Rama Develop.

## Fuentes

- SIGEM-Pyme_Alcance_V2_Evaluacion_y_Plan.md.
- SIGEM-Pyme_schema.sql.
- Informes ODD de T1 y T2.
- Código existente.
- Migraciones 001–003.

Utiliza el DDL empresarial recuperado previamente.

No vuelvas a consultar Railway.

## T3.1 — Análisis del modelo existente

Revisa las estructuras:

- orden_compra
- orden_compra_detalle
- recepcion_mercaderia
- recepcion_detalle
- producto
- proveedor
- bodega
- stock_bodega
- lote
- movimiento_inventario
- cuenta_por_pagar
- conteo_fisico
- conteo_fisico_detalle
- bitacora_auditoria
- v_stock_total

Identifica restricciones, relaciones, estados y servicios reutilizables.

Prioriza conservar el modelo existente.

Si es posible representar una compra directa utilizando internamente las estructuras de orden y recepción, hazlo dentro de una misma operación transaccional, sin exponer ese proceso al usuario.

No crees tablas redundantes ni rediseñes el esquema sin necesidad acreditada.

## T3.2 — RF-06: Compra directa

Implementa un recorrido sencillo para registrar mercadería recibida.

El usuario debe poder:

1. Seleccionar un proveedor existente.
2. Agregar productos del catálogo empresarial.
3. Indicar cantidades y costos de adquisición.
4. Visualizar el total calculado.
5. Indicar si la compra está pagada o pendiente.
6. Confirmar el registro.
7. Consultar posteriormente la compra.

El cálculo definitivo debe realizarse en el backend utilizando la precisión decimal correspondiente al esquema.

No confiar exclusivamente en los totales enviados por el frontend.

No implementar:

- Órdenes de compra previas obligatorias.
- Flujos de aprobación.
- Recepciones parciales.
- Cotizaciones de proveedores.
- Selección de bodegas.
- Gestión logística avanzada.

## T3.3 — RF-07: Entrada automática de stock

Al confirmar una compra recibida:

- Persistir la compra y sus detalles.
- Registrar el ingreso de mercadería.
- Incrementar las existencias correspondientes.
- Registrar los movimientos de entrada en kardex.
- Registrar la auditoría.
- Persistir la condición de pago utilizando las estructuras existentes.

Todas las escrituras deben pertenecer a una misma transacción.

Si alguna operación falla, revertir la totalidad.

Garantizar que un reenvío de la misma confirmación no incremente dos veces el inventario.

No confiar únicamente en deshabilitar el botón de confirmación del frontend.

Verificar concurrencia, bloqueos y restricciones de unicidad según el modelo real.

## T3.4 — Stock único y vencimientos

Mantener el concepto de stock único por negocio.

Si el modelo necesita una bodega lógica, utilizar una ubicación interna predeterminada, aislada por empresa.

No exponer al usuario la selección ni administración de bodegas.

Si un producto requiere control de vencimiento, registrar los datos mínimos del lote durante el ingreso de mercadería, respetando las restricciones existentes.

Reutilizar la lógica de consumo de lotes utilizada por el POS.

No exigir gestión manual de lotes para productos que no lo requieran.

No implementar coordenadas, pasillos, estanterías ni traspasos.

## T3.5 — RF-11: Kardex

Reutilizar el mecanismo existente de movimiento_inventario.

Acreditar que se registran:

- Entradas por compras.
- Salidas por ventas.
- Ajustes positivos.
- Ajustes negativos.

Cada movimiento debe conservar la información exigida por el modelo y permitir identificar su origen.

Mantener coherencia entre existencias, lotes y movimientos.

No construir un segundo sistema de kardex.

Preservar el servicio transaccional de ventas existente.

## T3.6 — RF-12: Ajuste simple de inventario

Implementar el siguiente recorrido:

1. Seleccionar un producto.
2. Consultar el stock actual.
3. Ingresar la cantidad física observada.
4. Calcular la diferencia.
5. Indicar el motivo.
6. Confirmar el ajuste.
7. Actualizar existencias y registrar el movimiento.

Reglas:

- Rechazar cantidades inválidas.
- No permitir existencias negativas.
- Registrar actor, fecha y motivo.
- Garantizar consistencia transaccional.
- Evitar ajustes duplicados.
- Detectar modificaciones concurrentes del stock para no sobrescribir ventas o compras realizadas después de la consulta inicial.
- Mantener consistencia de lotes cuando corresponda.

No implementar campañas de inventario, reconteos, aprobaciones ni cierres por bodega.

## T3.7 — Seguridad y auditoría

Reutiliza los mecanismos de T1 y T2:

- Revalidación de cuenta.
- Autorización efectiva.
- Aislamiento por empresa.
- Auditoría transaccional.
- Validación de datos.

No aceptar identificadores de proveedores, productos, bodegas o lotes pertenecientes a otras empresas.

Auditar compras, ingresos y ajustes.

Si falla la auditoría, revertir las escrituras correspondientes.

## T3.8 — Pruebas obligatorias

Utiliza MySQL local desechable con el DDL empresarial y las migraciones vigentes.

Acredita como mínimo:

1. Registro persistente de compra directa.
2. Compra con múltiples productos.
3. Cálculo correcto de cantidades, costos y totales.
4. Incremento efectivo de existencias.
5. Registro de movimientos de entrada.
6. Registro de lotes y vencimientos cuando corresponda.
7. Reenvío de compra sin duplicar existencias.
8. Reversión completa ante fallo de una escritura o auditoría.
9. Ajuste positivo de inventario.
10. Ajuste negativo de inventario.
11. Rechazo de cantidades inválidas.
12. Control de modificaciones concurrentes.
13. Aislamiento entre empresas.
14. Rechazo de operaciones no autorizadas.
15. Compatibilidad con el POS existente.
16. Ausencia de regresiones de T1 y T2.

## Prueba integral de negocio

Ejecuta un recorrido real mediante Chrome, API y MySQL local.

Utiliza datos sintéticos y acredita la siguiente secuencia:

- Crear o seleccionar un proveedor.
- Crear un producto con stock inicial cero.
- Registrar una compra de 20 unidades.
- Verificar stock de 20.
- Registrar una venta de 3 unidades.
- Verificar stock de 17.
- Realizar un ajuste físico a 15 unidades.
- Verificar stock final de 15.
- Comprobar los movimientos de kardex.
- Comprobar la auditoría.
- Recargar las pantallas y verificar la persistencia.

Para este producto deben existir movimientos equivalentes a:

- Entrada: +20.
- Venta: -3.
- Ajuste: -2.
- Saldo final: 15.

Realiza además una prueba separada con un producto sujeto a vencimiento.

Ejecuta la suite completa de backend, typecheck, pruebas frontend y build.

No declares pruebas aprobadas si no fueron ejecutadas.

## Metodología

Utiliza Gentle-AI con ODD vigente.

No utilices SDD.

Mantén los cambios acotados y evita exploraciones redundantes.

Prioriza la reutilización de servicios existentes.

No fabriques receipts ni dictámenes.

Si el mecanismo nativo de revisión no está disponible, informa la limitación y conserva la evidencia técnica.

## Restricciones

- No consultar Railway.
- No modificar .env.
- No ejecutar migraciones remotas.
- No realizar despliegues.
- No modificar QA ni main.
- No realizar push.
- No eliminar estructuras existentes.
- No implementar funcionalidades excluidas.
- No desarrollar todavía la liquidación de pagos a proveedores.
- No iniciar T4.
- No realizar commits de T3 sin autorización.

Si necesitas una migración adicional, justifica su necesidad y valídala exclusivamente en MySQL local desechable.

## Entregable final

Informa:

1. Hashes de los commits locales de T2.
2. Resultado por RF.
3. Archivos modificados.
4. Endpoints incorporados.
5. Estructuras reutilizadas.
6. Migraciones adicionales, si corresponde.
7. Evidencia de integridad transaccional.
8. Resultados de concurrencia e idempotencia.
9. Pruebas backend y frontend.
10. Evidencia del recorrido integral en Chrome.
11. Estado de auditoría.
12. Brechas pendientes.
13. Dictamen ODD y receipt, si corresponde.
14. Aptitud para commit local.

Finaliza T3 y espera autorización.

L2 — User selections: “Hasta 3 horas (Recommended)” and “$2.380, costo neto (Recommended)”. T2 local commits checked against frozen trees, no receipt. No T3 commits.

L3 — Model: received `orden_compra` with its details plus one `recepcion_mercaderia` and receipt details, reference to the same order in `cuenta_por_pagar`. The DDL has no persisted confirmation identity: 004 adds nullable UUID/hash and a unique company/UUID index; historical rows need no backfill. All writers lock the authenticated company first, then products in ID order. Internal warehouse: configured active tenant-owned ID, otherwise its sole active warehouse; missing or ambiguous setup returns 409. Physical counts use locked current stock plus last movement identity, including net-zero intervening movements. New orders add net line cents rounded half-up, then 19% VAT rounded to cents. Supplier `dias_pago` supplies the pending due date. No settlement or cost-master updates.

L4 — Real local MySQL: original DDL with four local view definers, migrations 001–004, synthetic tenants. Full backend 44/44, no skips; frontend 12/12, typecheck/build exit 0. Purchase replay under concurrency generated one receipt; changed content under the same UUID rejected. Two legitimate purchases with different keys both received. Two counts with the same version yield 201/409; net-zero movements invalidate a count. Concurrent opposite-order two-product purchase/POS both succeeded. Induced purchase and count audit failure left all eleven observed tables byte-for-value unchanged, including lot, balances, movements and payables. Fractional FEFO, invalid lot/date, isolation/permission cases and T1/T2 suites passed.

L5 — Chrome (fresh profile) on local production build, API and disposable MySQL: selected a synthetic supplier, created product with stock 0, received 20 at 100 net (pending 2380), sold 3 for cash, counted 15 from 17 with reason. Reloaded stock, purchase history and kardex. SQL confirmed movement magnitude/type and running balances 20/17/15, matching receipt/sale/count IDs, actor, time, reason and audit; no separate stock system. Independent expiry journey received 4 paid units in lot B-2039 (2039-10-25), sold 1 via POS, aggregate/lot both 3. Global RDD off; native risk assessment high in both repositories; no receipt.

L6 — Compared nine existing GET responses against the frozen T2 backend on the same local synthetic data: `productos`, `proveedores`, `categorias`, `ordenes-compra`, `ordenes-compra/pendiente-recepcion`, `cuentas-por-pagar`, `inventario/kardex`, `users/me` and the denied legacy `products` (403). All status codes and complete JSON bodies matched. `conteos/actual` deliberately changes from historical counts to a current, versioned physical-count snapshot. Only T2 commits exist; frontend build warns about the 860.70 kB bundle size and the external verification output directory.

### Candidate file inventory
| Repository | Files |
|---|---|
| Backend — business | `database/migrations/004_compra_directa.sql`, `src/modules/compras/compras.routes.js`, `src/modules/compras/compra-directa.service.js`, `src/modules/inventario/inventario.routes.js`, `src/modules/inventario/ajustes.service.js`, `src/modules/inventario/stock.service.js`, `src/modules/ventas/ventas.service.js` |
| Backend — evidence | `test-support/disposable-mysql.js`, `tests/t3-stock.test.js`, `tests/t3-purchases.test.js`, `tests/t3-adjustments.test.js`, `tests/t3-legacy-contracts.test.js`, `docs/compra-directa.md`, `docs/ajuste-inventario.md`, `odd/tasks/sigem-v2-t3.md` |
| Frontend — purchases | `src/modules/purchases/components/DirectPurchases.tsx`, `src/modules/purchases/components/PayablesTable.tsx`, `src/modules/purchases/pages/PurchasesPage.tsx`, `src/modules/purchases/services/purchases.service.ts`, `src/modules/purchases/types/purchases.types.ts`, `src/modules/purchases/totales.ts` |
| Frontend — inventory, sale, tests | `src/modules/inventory/components/StockCount.tsx`, `src/modules/inventory/pages/InventoryPage.tsx`, `src/modules/inventory/services/inventory.service.ts`, `src/modules/inventory/types/inventory.types.ts`, `src/modules/sales/components/PosForm.tsx`, `tests/operations.test.ts` |

L7 — One independent verification correction supersedes the count contract in L6: keep `GET /conteos/actual` compatible and add `GET /conteos/disponibles` for versioned adjustment snapshots. Only the distributed product is unselectable, not the whole business. Confirmed healthy 97→96, distributed 40+24 unchanged; historical `CERRADO` 95/94 remains distinct from current 96. Restored both POS error messages and undated-last compatibility; actual schema rejects undated lots (`ER_BAD_NULL_ERROR`). Targeted verifier: contracts 6/6, ordering/legacy 3/3, count 2/2 selected. No remaining blockers from that recheck.

L8 — Final compiled UI in Chrome on a fresh MySQL schema, with the distributed-stock product present and disabled: repeated **0→20→17→15**, and **4→3** on the dated lot. SQL readback confirmed the three movement references, timestamps, actor, adjustment reason, corresponding audit IDs and both payables (pending 2,380; paid 476, zero outstanding). Ten existing GET endpoints, now including the legacy count, matched T2 exactly. Backend **46/46** (0 skipped); frontend **12/12**, typecheck and build OK (860.79 kB bundle warning). Independent findings closed. Technical verdict: S1–S9 met locally; ready for local commit subject to user authorization. Risk: items 1/2/3/4 (storage, permissions, contracts and concurrency). No native receipt; RDD disabled, no deployment or T4.

Final candidate fingerprints excluding this changing logbook and local-only files: backend 14 files `aef12d9ac6910b55bd18e2c63dd02cbf63c0efc9d0379a0869106cee81b17b8e`; frontend 12 files `30b40064bbd6bffc4fdc8f2c95d4f3474f612f1f6cbbff3919bd6a75bbf9de3d`. SHA-256 over each inventory file in sorted relative-path order: UTF-8 path, NUL, decimal numeric permission bits (mode & 0777), NUL, raw 32-byte SHA-256 of file content.
