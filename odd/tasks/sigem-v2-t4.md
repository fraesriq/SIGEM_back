# SIGEM-Pyme v2.0 — T4
Local POS for anonymous immediate sales and optional external folio. Backend `develop` ea12b83; frontend `Develop` ad502ac. Two hours; no T4 commits, remote work, deployment or T5.
Strategy: local only, ask-on-risk for future publication. Estimate 550–850 authored lines. Node/MySQL HTTP tests, frontend typecheck/Vitest/build, Chrome and independent verification.

## Specs
- S1 — “Retirar el selector de clientes del POS.” “Evitar consultas innecesarias al maestro de clientes desde ese recorrido.” Anonymous buyer, authenticated and authorized operator; preserve history and schema.
- S2 — “Efectivo.” “Tarjeta.” “Transferencia.” “Aplica las validaciones también en el backend.” Immediate sales only, validated payment, no CxC. Keep stock, FEFO, kardex, audit and transaction.
- S3 — “Preservar el mecanismo existente de referencia tributaria opcional.” No SII, DTE issuance or electronic payment.
- S4 — “Ocultar del menú y del recorrido habitual las funcionalidades excluidas del alcance” and “Impedir que las rutas de interfaz excluidas permitan iniciar operaciones fuera del alcance.” Keep authorized historical reads, inventory, purchases and tax UI.
- S5 — “Ejecuta los tres recorridos de pago utilizando API y MySQL locales”. Full suites and original DDL/migrations 001–004, including platform client and T1–T3 regression checks.
- S6 — “No realizar commits de T4 sin autorización.” “No iniciar T5.” No migration without demonstrated need. No `.env`, remote, QA/main or destructive operations.
- S7 — “Sumar las líneas y redondear una sola vez el total comercial al peso entero más cercano, con medio peso hacia arriba.” “Para efectivo, aplicar la regla chilena de redondeo a la decena: terminaciones de 1 a 5 hacia abajo y de 6 a 9 hacia arriba.” “Calcular el vuelto sobre el monto efectivo a cobrar.” For “0,5 unidades a $251”: commercial 126, card/transfer 126, cash 130, change 70 for tender 200. Backend authoritative; persistent audit/report distinguishes commercial, signed adjustment and actual charge.

## Tasks
- A — S1/S2/S3/S5/S7: checkout API, exact quote, transactional tests/docs, delegated concurrently with B on disjoint surfaces. Verified: 4/4 focused HTTP/MySQL tests. No commit.
- B — S5/S7: read-only collection report and tests/docs, delegated concurrently with A. Verified: 2/2 HTTP/MySQL tests. No commit.
- C — S1–S5/S7: inline POS and navigation integration, Chrome/API/SQL, differential and full checks passed. No commit.
- D — S1–S7: independent verification, one targeted POS correction and recheck complete. Ready for authorized local commit. No commit.

## Log
L1 — Original request:

# SIGEM-Pyme v2.0 — Cierre T3 e implementación T4

## T3 — Cierre técnico

Acepto los resultados funcionales y técnicos de T3.

Autorizo realizar los commits locales de T3 en ambos repositorios, sin push.

Antes de realizar los commits:

- Verifica que los candidatos coincidan con los árboles validados.
- Incluye exclusivamente los archivos correspondientes a T3.
- Conserva la migración 004_compra_directa.sql.
- Excluye el DDL original, credenciales, configuraciones locales y artefactos temporales.
- Respeta las convenciones de commits de ambos repositorios.
- Preserva los commits de T1 y T2.
- Registra la validación técnica satisfactoria y la ausencia de receipt nativo.

No publiques ni ejecutes migraciones remotas.

# T4 — Adecuación de ventas al alcance v2.0

## Objetivo

Completar RF-14 y RF-15, preservar RF-18 y adecuar la interfaz comercial al funcionamiento real de un minimarket de barrio.

No reconstruir el servicio transaccional de ventas existente.

## Repositorios

Backend:
- /Applications/MAMP/htdocs/aiep/SIGEM_back
- Rama develop.

Frontend:
- /Applications/MAMP/htdocs/aiep/SIGEM_front
- Rama Develop.

## Fuentes

- SIGEM-Pyme_Alcance_V2_Evaluacion_y_Plan.md.
- SIGEM-Pyme_schema.sql.
- Informes ODD de T1, T2 y T3.
- Código fuente vigente.
- Migraciones 001–004.

No consultar Railway.

## T4.1 — RF-14: Consumidor final

Adecuar el recorrido habitual del POS para que todas las ventas del alcance vigente se realicen a consumidor final sin solicitar datos personales.

- Retirar el selector de clientes del POS.
- Evitar consultas innecesarias al maestro de clientes desde ese recorrido.
- Permitir completar una venta sin identificador de cliente.
- No exigir nombre, RUT, correo, teléfono ni dirección del comprador.
- Preservar los registros históricos.

No eliminar la tabla cliente ni modificar sus relaciones existentes.

No desarrollar un CRUD de clientes.

## T4.2 — RF-15: Ventas de pago inmediato

Conservar exclusivamente en el recorrido comercial vigente los medios de pago:

- Efectivo.
- Tarjeta.
- Transferencia.

Utiliza los códigos y catálogos reales existentes. No inventes valores incompatibles con el esquema.

Reglas:

- Exigir un medio de pago válido.
- Solicitar efectivo recibido y calcular vuelto únicamente cuando corresponda a un pago en efectivo.
- No exigir efectivo recibido para tarjeta o transferencia.
- No permitir ventas a crédito propio del negocio desde el circuito vigente.
- No generar cuentas por cobrar para ventas de pago inmediato.
- Mantener el cálculo definitivo de importes en el backend.
- Preservar el descuento transaccional de existencias.
- Preservar el consumo de lotes.
- Preservar el kardex y la auditoría.
- Rechazar ventas con existencias insuficientes.

Aplica las validaciones también en el backend.

Antes de modificar contratos históricos, identifica sus consumidores. No elimines indiscriminadamente capacidades técnicas existentes ni comprometas la consulta de ventas históricas.

No integrar pasarelas de pago ni terminales bancarios.

El sistema registra el medio de pago utilizado; no procesa electrónicamente el cobro.

## T4.3 — RF-18: Referencia tributaria externa

Preservar el mecanismo existente de referencia tributaria opcional.

Verificar que:

- Una venta pueda guardarse con referencia externa.
- Una venta pueda completarse sin referencia externa.
- La referencia quede persistida cuando se informa.

No emitir documentos tributarios.

No consultar el SII.

No incorporar nuevas obligaciones tributarias al POS.

## T4.4 — Adecuación de navegación

Ocultar del menú y del recorrido habitual las funcionalidades excluidas del alcance:

- Administración de clientes comerciales.
- Cotizaciones.
- Cuentas por cobrar.
- Ventas a crédito.
- Administración de múltiples bodegas.
- Traspasos entre bodegas.

Impedir que las rutas de interfaz excluidas permitan iniciar operaciones fuera del alcance.

Preservar las consultas históricas que sean necesarias y las estructuras existentes de base de datos.

No ocultar proveedores, compras directas, productos, inventario, kardex ni ajustes.

No eliminar funcionalidades tributarias vigentes.

No realizar un rediseño visual general.

## T4.5 — Pruebas

Utiliza MySQL local desechable con el DDL original, las adaptaciones locales verificadas y las migraciones 001–004.

Acredita:

1. Venta a consumidor final sin identificación.
2. Ausencia de consultas innecesarias de clientes desde el POS.
3. Venta en efectivo con cálculo correcto del vuelto.
4. Venta con tarjeta sin exigir efectivo recibido.
5. Venta por transferencia sin exigir efectivo recibido.
6. Rechazo de medio de pago ausente o inválido.
7. Rechazo de ventas a crédito en el circuito vigente.
8. Ausencia de cuentas por cobrar generadas por ventas inmediatas.
9. Descuento correcto de stock.
10. Consumo correcto de lotes.
11. Rechazo de stock insuficiente.
12. Persistencia de referencia tributaria opcional.
13. Auditoría y kardex correctos.
14. Aislamiento entre empresas y autorización efectiva.
15. Preservación de las operaciones de T1, T2 y T3.
16. Ausencia de regresiones en los clientes técnicos de plataforma.

Ejecuta la suite completa del backend, typecheck, pruebas frontend y build.

## Validación real en Chrome

Ejecuta los tres recorridos de pago utilizando API y MySQL locales:

- Efectivo.
- Tarjeta.
- Transferencia.

Comprueba la persistencia de cada venta, el medio de pago, las existencias y el kardex.

Verifica que no se soliciten datos personales al consumidor.

Comprueba que las funcionalidades excluidas no aparezcan en el recorrido comercial vigente.

Utiliza datos sintéticos.

## Metodología

Utiliza Gentle-AI con ODD vigente.

No utilices SDD.

Mantén los cambios acotados.

Reutiliza la lógica existente y evita refactorizaciones innecesarias.

No fabriques receipts.

No abras ciclos de recuperación innecesarios.

## Restricciones

- No consultar Railway.
- No modificar .env.
- No realizar escrituras ni migraciones remotas.
- No realizar despliegues.
- No modificar QA ni main.
- No realizar push.
- No eliminar tablas ni registros históricos.
- No implementar funcionalidades excluidas.
- No iniciar T5.
- No realizar commits de T4 sin autorización.

No se espera una migración adicional para T4. Si resulta imprescindible, justifica su necesidad antes de incorporarla.

## Entregable

Informa:

1. Hashes de los commits locales de T3.
2. Cumplimiento de RF-14, RF-15 y RF-18.
3. Archivos modificados.
4. Cambios en los contratos de API, si corresponde.
5. Funcionalidades ocultadas o deshabilitadas.
6. Resultados de pruebas.
7. Evidencia de los tres medios de pago en Chrome.
8. Compatibilidad con T1, T2 y T3.
9. Brechas restantes.
10. Dictamen ODD y receipt, si corresponde.
11. Aptitud para commit local.

Finaliza T4 y espera autorización.

L2 — “Hasta 2 horas (Recommended)”. Commit trees matched T3 inventory/validated digests. T3 baseline 46/46 real backend locally. RDD disabled globally.

L3 — User clarification:

Autorizo utilizar pesos chilenos enteros para el total comercial de las ventas.

Aplicar las siguientes reglas:

- Mantener la precisión decimal durante el cálculo de cantidades, precios e importes.
- Sumar las líneas y redondear una sola vez el total comercial al peso entero más cercano, con medio peso hacia arriba.
- Para tarjeta y transferencia, cobrar el total comercial sin ajustes adicionales.
- Para efectivo, aplicar la regla chilena de redondeo a la decena: terminaciones de 1 a 5 hacia abajo y de 6 a 9 hacia arriba.
- Calcular el vuelto sobre el monto efectivo a cobrar.
- Distinguir el total comercial del ajuste por redondeo y del monto efectivamente cobrado.
- Centralizar el cálculo en el backend.
- Mantener consistencia entre frontend, persistencia, auditoría y reportes.
- Preservar las ventas históricas.

Ejemplo: 0,5 unidades a $251.

Total comercial: $126.
Tarjeta: $126.
Transferencia: $126.
Efectivo: $130.
Vuelto al recibir $200: $70.

Reutilizar las estructuras existentes. Si el modelo no permite distinguir el total comercial del monto cobrado, informar la limitación antes de incorporar una migración.

No ampliar innecesariamente el alcance de T4. Incorporar pruebas focalizadas de redondeo y continuar bajo ODD.

L4 — One local production checkout caller; four T3 fixtures exercised cash without tender. Migrate those requests without weakening stock/lot assertions. Keep the three legacy read endpoints for authorized history; do not create an alternative credit writer. `venta.total` remains commercial; new `CREAR`/`venta` audit JSON is the persistent settlement breakdown, committed atomically. No migration. Reports distinguish legacy records lacking evidence rather than retrospectively applying today's rule.

L5 — RED: three checkout integration failures (preview 404, unrounded 125.5 and incomplete validation); two missing report-route failures; four missing frontend service-method failures. GREEN: all passed. A further red `422`→green `409` pins stale commercial totals even when two distinct totals round to the same cash charge. One effective-permission test changes the operator's role on the fixture and verifies both routes reject with the same token. Backend 52/52, zero skipped, original DDL and migrations 001–004. Frontend 16/16 across six files, typecheck/build succeeded; bundle 858.84 kB, 255.32 kB gzip; the disposable external build directory was new and not auto-emptied.

L6 — Real Chrome with a new profile and compiled UI, loopback API, MySQL, synthetic tenant and operators. Each sale was 0.5 units at $251. V-1001 cash 126 commercial / +4 / 130 charged, 200 received, 70 change; external folio EXT-T4-01. V-1002 card 126 / 0 / 126; no folio. V-1003 transfer 126 / 0 / 126; EXT-T4-03. No buyer fields, customer-master/quote/receivable requests or noncash tender inputs. Persisted report after reload matched the three methods. SQL: anonymous immediate headers, audit events by adminA, zero receivables, three kardex balances 9.5/9/8.5. Earliest lot 1→0; next 9→8.5. Tenant B unchanged. Insufficient cash disabled checkout. Credit deep link did not open checkout; archives were read-only; inventory, purchases and tax sections remained reachable.

L7 — Differential T3 vs working candidate against identical local data: matching HTTP status and JSON for GET clientes, cotizaciones, cuentas-por-cobrar, inventario/kardex, conteos/actual, conteos/disponibles, proveedores, productos, compras, cuentas-por-pagar, users/me and products; POST auth/register without application authentication matched as well. Technical platform client tests ran in full suite. Cash submissions without received amount and identified/credit sales are intentional write-contract changes; external callers beyond these two repositories were not inventoried. No electronic payment terminal, SII or deployment verification is implied.

### Candidate inventory

| Repository | Paths |
|---|---|
| Backend — contracts and implementation | `src/modules/ventas/ventas.routes.js`, `src/modules/ventas/ventas.service.js`, `src/modules/ventas/importes.js`, `src/modules/ventas/resumen-cobros.routes.js`, `src/routes/index.js` |
| Backend — evidence | `tests/t4-pos.test.js`, `tests/t4-report.test.js`, `tests/t3-stock.test.js`, `tests/t3-adjustments.test.js`, `tests/t3-legacy-contracts.test.js`, `docs/ventas-pos.md`, `docs/resumen-cobros.md`, `odd/tasks/sigem-v2-t4.md` |
| Frontend — checkout and history | `src/modules/sales/components/PosForm.tsx`, `src/modules/sales/cantidades.ts`, `src/modules/sales/components/QuotesTable.tsx`, `src/modules/sales/components/ReceivablesTable.tsx`, `src/modules/sales/hooks/useSales.ts`, `src/modules/sales/pages/SalesPage.tsx`, `src/modules/sales/services/sales.service.ts`, `src/modules/sales/types/sales.types.ts` |
| Frontend — reporting and evidence | `src/modules/dashboard/pages/DashboardPage.tsx`, `src/modules/reports/components/ResumenCobros.tsx`, `src/modules/reports/pages/ReportsPage.tsx`, `src/modules/reports/services/reports.service.ts`, `src/modules/reports/types/reports.types.ts`, `tests/pos.test.ts`, `tests/pos-cantidades.test.ts` |

L8 — Independent technical verification passed S1–S6; 45 money assertions and 11 request-validation probes passed. S7's two POS-control failures were reproduced before correction: subtracting 1 from 1.001 produced `0.0009999999999998899`; adding the last 0.500 to an empty cart failed. The stepper now uses integer thousandths and allows the remaining fractional stock as the first quantity. Focused tests ran RED (both failures) then GREEN (3/3, including the zero/insufficient stock guard). No backend change in this correction.

L9 — Final candidate, no unverified blockers: actual handlers rechecked independently (3/3); both corrected paths and all three L6 payments were repeated in Chrome against a new disposable MySQL schema. The last 0.500 unit produced the real API quote 126/+4/130; subtracting a unit left exactly 0.001 with a valid quote. The final SQL readback matched the L6 inventory, FEFO, folios, audit and CxC results. Corrected frontend: 19/19 tests, typecheck/build successful (859.01 kB minified, 255.38 kB gzip, external directory warning). Backend unchanged: 52/52. No staging/commits for T4, no migration, no remote work or T5. Risk: items 1/3 (persisted money and API contract); native risk high on both repos. RDD disabled; technical verification is not a native receipt.

Validated inventory fingerprints, using the T3 algorithm (sorted relative path + NUL + decimal mode bits + NUL + binary file digest, then SHA-256; excluding this logbook): backend `a9dbf2c46589b60498e209a71fd18cc313aa391b9bb53efc25e84d8b04ef1f78`; frontend `eb3598bbe8c6c3aca6fb0a7ba5719bee7dae325e0d2f4a92ea7455965c6faf6d`.
