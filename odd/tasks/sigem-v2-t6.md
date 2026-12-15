# SIGEM-Pyme v2 — T6 Gestión complementaria
`SIGEM_back/develop@67a882b`, `SIGEM_front/Develop@1c13f2a`; budget three hours, no commits or publication. Node + disposable MySQL/DDL and 001–004, Vitest + typecheck/build, Chrome on loopback.
Delivery: local only; estimated 700–1200 authored lines. Guidance, not a gate. User's grouping does not modify the v2 baseline.

## Specs
- S1 — RF-08/K10 (K4 origin): “Consultar obligaciones por proveedor.” “Marcar una obligación pendiente como completamente pagada.” “Registrar fecha y responsable de la operación.” Paid purchases do not generate outstanding debt. Zero balance, one settlement even under concurrency; no inventory or purchase amount changes. No partial payments or reopening.
  Zero-total closure clarification (L11): accept `{}` only; reject an explicit valid payment method with 409 without mutation, including replay.
- S2 — RF-13/K12 (K5 inventory and K16 threshold): “Alertas de stock bajo según el mínimo configurado por producto.” “Identificación de lotes vencidos que todavía tengan existencias.” Compute current tenant-only inventory alerts on read; test before/after purchases and sales and upcoming/expired/exhausted lots. Existing seed has `dias_alerta_vencimiento=7`; no cron or tax notices.
- S3 — RF-29/K16: “Modificar únicamente los parámetros básicos documentados.” Basic business card plus days of expiry warning, bounded valid values, saved and applied by S2. No change to RUT, access flags, taxation or other arbitrary keys.
- S4 — K1 cross-cutting: “RF-03 y RF-04 deberán verificarse transversalmente en cada entrega y durante el cierre integral.” Effective permissions, account revalidation, tenant isolation, atomic payment/config audit and rollback; do not audit every alert read.
- S5 — “Ejecuta la suite completa del backend, typecheck, pruebas frontend y build.” Baseline 97/97 and 24/24 from preceding commit verification. DDL, migrations 001–004, pure/HTTP/MySQL tests, UI persistence, three Chrome journeys A/B/C, independent final review, no invented receipt.
- S6 — Scope: T6 K10/K12/K16; T7 reserved RF-26/K15, RF-27/K9, RF-28/K15. “No iniciar T7.” “No realizar commits de T6 sin autorización.” Local only. Exclusions and criteria in L1.

## Tasks
- O1 (S1/S4/S5) — implemented and functionally verified. Parallel disjoint payment backend unit; parent integrated purchases UI. Risk 1/2/4; no commit.
- O2 (S2/S4/S5) — implemented and functionally verified. Parallel disjoint alerts backend unit; parent integrated alerts UI. Risk 2/3; no commit.
- O3 (S3/S4/S5) — implemented and functionally verified. Parallel disjoint settings backend unit; parent integrated settings UI. Risk 1/2; no commit.
- O4 (S4–S6) — integration, regression, Chrome and independent technical verification complete (L12). Ready for local commit if explicitly authorized. No commits.

## Log
L1 — Original request:

# SIGEM-Pyme v2.0 — Definición formal y ejecución de T6

Acepto el cierre local de T5 y sus limitaciones documentadas.

Confirmo que las entregas T1–T7 corresponden a una agrupación operativa de los paquetes K0–K16 del plan v2. No constituyen una nueva línea base de requerimientos.

Autorizo expresamente la siguiente asignación:

## T6 — Gestión complementaria

- RF-08: Control básico de pagos a proveedores.
- RF-13: Alertas de stock bajo y vencimiento.
- RF-29: Configuración básica del negocio.

## T7 — Reportes y gestión

- RF-26: Exportación contable.
- RF-27: Panel de gestión.
- RF-28: Reportes básicos CSV.

RF-03 y RF-04 deberán verificarse transversalmente en cada entrega y durante el cierre integral.

Registra esta correspondencia en la bitácora de ejecución, sin modificar unilateralmente los requerimientos originales ni la línea base v2.

# 1. Repositorios y línea base

Backend:
- /Applications/MAMP/htdocs/aiep/SIGEM_back
- Rama develop.
- Commit de referencia: 67a882b.

Frontend:
- /Applications/MAMP/htdocs/aiep/SIGEM_front
- Rama Develop.
- Commit de referencia: 1c13f2a.

Línea base de pruebas:

- Backend: 97/97.
- Frontend: 24/24.

Utiliza el DDL empresarial original y las migraciones 001–004.

Consulta los requerimientos, historias de usuario y criterios de aceptación v2 antes de implementar.

# 2. RF-08 — Control básico de pagos a proveedores

## Objetivo

Completar el ciclo de las obligaciones generadas por las compras directas implementadas en T3.

El negocio necesita saber qué compras están pagadas y cuáles están pendientes de pago.

## Alcance autorizado

- Consultar obligaciones por proveedor.
- Identificar compras pagadas y pendientes.
- Consultar el importe pendiente.
- Marcar una obligación pendiente como completamente pagada.
- Registrar fecha y responsable de la operación.
- Mantener la trazabilidad con la compra original.
- Registrar la operación en auditoría.

Reutiliza las estructuras existentes de cuentas por pagar y sus relaciones.

## Resultados de aceptación

1. Una compra pendiente aparece en el listado de obligaciones pendientes.
2. Una compra registrada originalmente como pagada no genera una deuda pendiente.
3. El usuario autorizado puede marcar una obligación pendiente como pagada.
4. La obligación pagada queda con saldo cero.
5. El estado persiste después de recargar la interfaz.
6. Repetir la confirmación no duplica pagos ni altera indebidamente los saldos.
7. El pago no modifica existencias, lotes, kardex ni importes de la compra original.
8. Se conserva la identificación del responsable y la fecha.
9. Las operaciones respetan permisos y aislamiento empresarial.
10. Un fallo de auditoría revierte la escritura correspondiente.

## Exclusiones

- Pagos parciales.
- Cuotas.
- Financiamiento.
- Intereses.
- Conciliación bancaria.
- Integraciones con bancos.
- Contabilidad general.
- Reapertura arbitraria de obligaciones pagadas.

No implementar un módulo financiero avanzado.

# 3. RF-13 — Alertas básicas de inventario

## Objetivo

Permitir al negocio identificar oportunamente productos con existencias bajas y lotes próximos a vencer.

## Alcance autorizado

- Alertas de stock bajo según el mínimo configurado por producto.
- Alertas de lotes próximos a vencer.
- Identificación de lotes vencidos que todavía tengan existencias.
- Consulta de alertas dentro del sistema.
- Actualización de alertas según el estado vigente del inventario.

Reutiliza el modelo de alertas, productos, stock y lotes existente.

Prioriza una solución sencilla. Si las alertas pueden calcularse al consultar los datos vigentes, no introduzcas tareas programadas ni servicios adicionales innecesarios.

Revisa y corrige el control de acceso de /api/alertas identificado durante T1, reutilizando la revalidación de cuenta y permisos efectivos.

## Resultados de aceptación

1. Un producto que alcanza la condición de stock bajo genera una alerta visible.
2. Un producto con existencias suficientes no presenta una alerta de stock bajo.
3. Una compra que recupera las existencias actualiza la condición de alerta.
4. Una venta que reduce el stock hasta la condición definida actualiza la alerta.
5. Un lote próximo a vencer con saldo positivo aparece identificado.
6. Un lote vencido con saldo positivo aparece identificado.
7. Un lote agotado no genera alertas activas de vencimiento.
8. Las alertas corresponden exclusivamente a la empresa autorizada.
9. Las alertas reflejan el estado vigente después de recargar la interfaz.

Utiliza las reglas de umbral definidas en la documentación v2 y en la configuración existente.

Si no existe un plazo definido para considerar un lote próximo a vencer, informa la ausencia de esa regla. Se propone utilizar siete días calendario como valor inicial, siempre que no contradiga una regla existente.

## Exclusiones

- Correos electrónicos.
- SMS.
- WhatsApp.
- Notificaciones externas.
- Reposición automática.
- Predicción de demanda.
- Alertas tributarias.
- Motores complejos de notificaciones.

# 4. RF-29 — Configuración básica del negocio

## Objetivo

Permitir al administrador consultar y modificar los parámetros básicos del negocio contemplados en la línea base v2.

## Alcance autorizado

- Consultar la configuración vigente.
- Modificar únicamente los parámetros básicos documentados.
- Validar los valores ingresados.
- Persistir los cambios.
- Aplicar los parámetros en las funcionalidades correspondientes.
- Registrar las modificaciones en auditoría.

Identifica los parámetros existentes antes de implementar.

No inventes nuevos campos de configuración ni amplíes el modelo empresarial sin necesidad.

## Resultados de aceptación

1. El administrador puede consultar la configuración de su empresa.
2. Puede modificar los parámetros autorizados.
3. Los valores inválidos son rechazados.
4. Los cambios persisten después de recargar.
5. Los parámetros modificados tienen efecto donde corresponde.
6. Un usuario sin permisos no puede modificar la configuración.
7. Una empresa no puede consultar ni modificar la configuración de otra.
8. Los cambios quedan registrados en auditoría.
9. Un fallo de auditoría revierte la modificación.

## Exclusiones

- Administración de múltiples sucursales.
- Administración de múltiples bodegas.
- Configuración tributaria avanzada.
- Personalización de impuestos.
- Integraciones externas.
- Configuración de pasarelas de pago.
- Personalización avanzada de la interfaz.

# 5. Criterios de implementación

- Reutilizar componentes, servicios y tablas existentes.
- Mantener el diseño visual actual.
- No reconstruir módulos que ya funcionan.
- No eliminar estructuras históricas.
- No modificar contratos existentes sin justificación.
- No incorporar nuevas dependencias innecesarias.
- Mantener la separación entre operaciones comerciales y documentación tributaria.

No se exige crear nuevas tablas ni migraciones. Si alguna resulta imprescindible, justifica su necesidad y valídala exclusivamente en MySQL local desechable.

# 6. Pruebas obligatorias

Ejecuta pruebas unitarias, de integración y regresión.

Acredita especialmente:

- Liquidación completa de una obligación pendiente.
- Repetición segura y concurrencia en la confirmación del pago.
- Ausencia de efectos sobre inventario.
- Alertas de stock antes y después de compras y ventas.
- Alertas de lotes próximos a vencer, vencidos y agotados.
- Persistencia y aplicación de parámetros.
- Permisos efectivos.
- Aislamiento empresarial.
- Auditoría transaccional.
- Reversión ante errores.
- Preservación de T1 a T5.

Ejecuta la suite completa del backend, typecheck, pruebas frontend y build.

# 7. Validación mediante Chrome

Utiliza frontend, API y MySQL locales con datos sintéticos.

Ejecuta tres recorridos completos:

## Recorrido A — Pago a proveedor

Crear una compra pendiente, consultar la obligación, marcarla como pagada y verificar el saldo cero después de recargar.

## Recorrido B — Alertas

Generar una condición de stock bajo, comprobar la alerta, recuperar existencias mediante una compra y verificar su actualización.

Comprobar también lotes próximos a vencer, vencidos y agotados.

## Recorrido C — Configuración

Modificar un parámetro autorizado, recargar, comprobar su persistencia y acreditar su efecto funcional.

Contrasta los resultados con MySQL.

# 8. Metodología ODD

Utiliza Gentle-AI con ODD vigente.

No utilizar SDD.

Organiza T6 en cuatro outcomes:

- Outcome 1: RF-08.
- Outcome 2: RF-13.
- Outcome 3: RF-29.
- Outcome 4: Integración, regresión y verificación independiente.

Mantén los cambios acotados y evita exploraciones redundantes.

Los resultados de aceptación de este prompt operacionalizan el alcance aprobado. No deben utilizarse para ampliar retrospectivamente los RF originales.

No fabricar receipts.

# 9. Restricciones

- No consultar Railway.
- No consultar el SII.
- No modificar .env.
- No utilizar datos reales.
- No ejecutar migraciones remotas.
- No realizar push.
- No realizar despliegues.
- No modificar QA ni main.
- No implementar RF-26, RF-27 ni RF-28.
- No iniciar T7.
- No realizar commits de T6 sin autorización.

# 10. Entregable final

Informa:

1. Correspondencia de T6 con los RF y paquetes K0–K16.
2. Cumplimiento de RF-08, RF-13 y RF-29.
3. Resultados de aceptación acreditados.
4. Archivos modificados por repositorio.
5. Endpoints incorporados o modificados.
6. Estructuras reutilizadas.
7. Migraciones, si corresponde.
8. Resultados de pruebas automatizadas.
9. Evidencia de los tres recorridos en Chrome.
10. Evidencia de persistencia en MySQL.
11. Verificación transversal de RF-03 y RF-04.
12. Hallazgos de la verificación independiente.
13. Brechas y limitaciones.
14. Dictamen ODD y receipt, si corresponde.
15. Aptitud para commit local.

Autorizo continuar con T6 dentro de este alcance.

Finaliza T6 y espera autorización.

L2 — Three-hour budget confirmed. Public contract and integration baseline: prior two verified T5 commits, 97/97 backend and 24/24 frontend, clean tracked trees. No modification to original v2 plan.

L3 — Scope evidence: plan v2 §§2–4, HU 08/13/29, CA 08.1–2, 13.1–2, 29.1–2 and §§8–9. T1 supplied session revalidation, permission matrix and audit; T2 catalogs; T3 direct purchase, initial payable, stock and kardex; T4 sales; T5 documentary records remain independent. No migration or dependency change. Used real business DDL and migrations 001–004 on a disposable MySQL instance, with synthetic fixture rows only.

L4 — Payment: original endpoint absent, four real HTTP/MySQL tests RED, then 4/4 GREEN. Two concurrent confirmations settled the same pending balance once; one payment, one audit event, date, actor and original purchase preserved. Settlement never creates a purchase or updates commercial amounts, physical stock or lots. Originally paid purchases remain debt-free. A failed audit rolled everything back. Existing partial/voided records are not rewritten.

L5 — Alerts: original GET returned only stored notices, three tests RED; corrected an invalid purchase-test setup without relaxing T3's guard against distributed stock. Final 3/3 GREEN. Active notices use current stock strictly below minimum, and positive lots expired, due today or due within an inclusive company window on the Chilean calendar. No cron, notification or new storage. Numeric historical marking remains restricted; computed string IDs are not historical mutations.

L6 — Settings: new GET/PUT initially 404 in four focused cases, then 4/4 GREEN. Allowed fields: razón social, nombre de fantasía, dirección and days of advance notice. Empty optional fields, absent parameter default 7 and explicit 0 handled. Tenant-bound updates and audit commit or roll back together; no generic write to `/parametros`. Legacy GET preserved.

L7 — Cross-cutting: added an opt-in fresh-permission guard reusing `requireCurrentUser` and `findPermisos` for T6 routes. A focused role-grant revocation test first observed cached access after revocation, then passed for alerts and payables. T1–T5 retain their original guard. New frontend API/navigation tests observed 3 failures then 3 passes. Integrated full run: **109/109 backend, none skipped; 27/27 frontend, typecheck and build succeeded**. Existing size warning (868.46 kB minified); output directory outside build root was intentional. Nineteen baseline differential HTTP responses matched on unrelated/retained contracts (method/status/body); scoped extensions verified separately.

L8 — Real Chrome/compiled frontend/loopback API with synthetic admin. A: entered and confirmed a pending purchase for 238.00, paid by transfer, reloaded and read paid/0.00 and actor. SQL: one payment for 238.00; original amount, stock, lots, kardex, detail and receipt unchanged by payment. B: product stock 1 below minimum 3 displayed a notice, purchase of 2 removed it after reload; sale of 1 via API made it reappear. Positive lots five days ahead and one day expired visible; exhausted lot and one twelve days ahead excluded. C: changed name and advance notice from 7 to 2, reloaded, verified UI and DB. Five-day lot left the list, expired lot remained. SQL verified actor/date of payment and configuration audits. During harness setup the first DOM check expected an uppercase enum instead of its displayed label; SQL date was returned as a driver Date, read back as a calendar date instead. Final complete run passed on a fresh schema.

L9 — Independent verification identified a free purchase accepted by T3 as `PENDIENTE` with total and balance zero. Before correction, positive payments worked but this obligation had no path to completion (service probe 409, no UI action). New real MySQL regression was RED. The explicit “Cerrar sin pago” action now records a distinct dated `CERRAR_SIN_IMPORTE` audit event in the same transaction, preserving actor and purchase link, never inserting a zero-valued or fictitious payment. It is distinguishable from payment at purchase creation. Concurrent confirmation creates one closure; audit failure leaves the original state. Exact positive amounts still require a valid method. Two independent probes for leap-day notice classification and settings validation were included as durable unit tests.

L10 — Superseding final results: **112/112 backend; none skipped**. Real disposable MySQL plus DDL and 001–004. **27/27 frontend**, typecheck and production build passed (868.92 kB main JS, existing size warning). Re-ran all A/B/C journeys and additional A2 in a fresh schema: free purchase created in Chrome, closure without payment method, reload, SQL zero payment rows and exactly one closure audit by `adminA`. Nineteen same-data/same-request differential responses again matched. Only synthetic data, isolated profile and loopback services used.

L11 — The first independent recheck closed the initial S1 blocker, but identified a direct-client ambiguity for a zero-total account submitted with an explicit method. Focused product decision (2026-12-15), answer verbatim: “Rechazar el medio (Recommended)”. Approved effect: “Para cuentas de total cero, aceptar únicamente `{}`. Si llega un medio de pago explícito, devolver 409 sin cambiar estado ni auditoría. Autoriza la corrección y su verificación focalizada.” MySQL test first observed 200 instead of 409. The guard now runs under the account lock, before mutation or replay, preserving the published positive-payment contract.

L12 — Final independent recheck of L11: 3/3 simulated service probes passed. Free `{}` closure/replay, explicit `CHEQUE` rejected 409 before/after closure without changes, and a positive `0.01` balance requiring a method/one payment. Original S1 finding resolved, no remaining independent blocker. Parent separately confirmed the actual HTTP/MySQL payment tests 5/5 and the complete backend 112/112 with no skips, plus fresh Chrome A/B/C/A2 against the final server. UI unchanged since 27/27, typecheck/build. All four outcomes complete within approved T6. Risk: items 1/2/3/4 (financial records, permissions, alerts API semantics, concurrent settlement). High assessment, RDD disabled globally in both repositories, no native receipt. No migration, dependency, staging, commit, push or deployment. Local test services stopped; await authorization. T7 not started.

### Candidate inventory

SHA-256 of sorted paths, mode and content hashes, excluding this logbook from the hash (same convention as T5). Unrelated local files excluded.

SIGEM_back (16 paths, fingerprint `e97f0ebb315edf47d642956066834191a183c5aa2df82df255f26d6f670dadaf`, branch develop, HEAD 67a882b):
- `docs/alertas-inventario.md`
- `docs/configuracion-negocio.md`
- `docs/pagos-proveedores.md`
- `odd/tasks/sigem-v2-t6.md`
- `src/middlewares/permission.middleware.js`
- `src/modules/admin/admin.routes.js`
- `src/modules/admin/configuracion-negocio.service.js`
- `src/modules/alertas/alertas.routes.js`
- `src/modules/alertas/alertas.service.js`
- `src/modules/compras/compras.routes.js`
- `src/modules/compras/pago-proveedor.service.js`
- `tests/t6-alertas.test.js`
- `tests/t6-configuracion.test.js`
- `tests/t6-pagos.test.js`
- `tests/t6-permisos.test.js`
- `tests/t6-readback.test.js`

SIGEM_front (15 paths, fingerprint `af8aa9934cb25ce10fdb27dd0d4709a6b27326afdab52cf719c47bab33a71708`, branch Develop, HEAD 1c13f2a):
- `src/components/layout/Topbar.tsx`
- `src/modules/admin/components/ParametersForm.tsx`
- `src/modules/admin/services/admin.service.ts`
- `src/modules/admin/types/admin.types.ts`
- `src/modules/alerts/hooks/useAlerts.ts`
- `src/modules/alerts/pages/AlertsPage.tsx`
- `src/modules/alerts/types/alerts.types.ts`
- `src/modules/purchases/components/DirectPurchases.tsx`
- `src/modules/purchases/components/PayablesTable.tsx`
- `src/modules/purchases/services/purchases.service.ts`
- `src/modules/purchases/types/purchases.types.ts`
- `src/modules/sales/components/PosForm.tsx`
- `src/router/AppRouter.tsx`
- `src/router/navItems.ts`
- `tests/gestion.test.ts`
