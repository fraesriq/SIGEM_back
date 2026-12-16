# SIGEM-Pyme v2 — T7 Exportación y panel de gestión
Local only, four-hour limit. Bases: SIGEM_back/develop@77bfce273118c1d9609d926515cc309e4eb6b2f8; SIGEM_front/Develop@9fe699faa21dd14c5b635f122e468fc7cafb2b1d. No T7 commit or publication.
Estimated 900–1500 authored lines; ask-on-risk only if publishing requested later. Node + disposable MySQL (original DDL, migrations 001–004), Vitest, TypeScript, production build, Chrome with downloaded-file inspection.

## Specs
- S1 RF-26/K15 — “Consultar información tributaria por período.” “Evitar duplicar documentos al combinar fuentes.” “Preservar los importes originales.” Downloadable provisional CSV with one documentary identity, exact source amounts on disagreements, no invented precedence or official compatibility. Respect all RF-26 acceptance results and exclusions in L1.
- S2 RF-27/K9 — “Reutiliza el dashboard existente.” “Utiliza la zona horaria America/Santiago para los límites de fechas comerciales.” Preserve original criteria 27.1 (sales, recorded margin and stock) and 27.2 (direct purchases, obligations); distinguish current snapshots from selected-period metrics. “No presentar ventas menos compras como utilidad real.” All dashboard rules in L1 apply.
- S3 RF-28/K15 — “Reporte de ventas.” “Reporte de compras.” “Reporte de inventario.” Three selectable previews and real CSV downloads, period-bounded movements vs current inventory by product/unit. “Preservar la distinción entre ventas nuevas y ventas históricas sin desglose acreditado.” Shared serializer, escaping, precision and formula protection across the four CSVs. All RF-28 acceptance results in L1 apply.
- S4 RF-03/RF-04 — “Los permisos se revalidan en cada solicitud.” “Registra las exportaciones cuando corresponda conforme al modelo de auditoría vigente, sin almacenar el contenido completo de los archivos en la bitácora.” No new broad permission; no changes to business data.
- S5 — “Utiliza MySQL local desechable con el DDL empresarial y migraciones 001–004.” All synthetic cases and full regression in L1 §§7–8. Real Chrome A/B/C; inspect the bytes downloaded and compare against independent SQL, preserving sanitized evidence.
- S6 — “No realizar commits de T7 sin autorización.” “No iniciar todavía la integración y publicación final.” No remote, real data, secrets, broad refactors, excluded RF or publication. Independent verdict, receipts only if genuinely issued. Final report per L1 §11.

## Tasks
- O1 S1/S4 — complete. Parallel backend writer plus parent documents UI and fiscal identity correction. Final focused MySQL 5/5; Chrome C, downloaded CSV and independent recheck passed. Risk 2/3; no commit.
- O2 S2/S4 — implemented and checked. Parallel backend writer plus parent dashboard UI. Focused RED → 2/2 MySQL and 9/9 access-control; Chrome A passed. Risk 2/3; no commit.
- O3 S3/S4 — implemented and checked. Parallel backend writer plus parent CSV serializer and UI. Focused RED → 4/4 MySQL, parser roundtrip, Chrome B/three downloaded files passed. Risk 2/3; no commit.
- O4 S4–S6 — complete. Integrated suite, typecheck/build, three real Chrome journeys, downloaded-file inspection and independent final verification passed. Ready for local commit only on explicit authorization. No commit.

## Log
L1 — Original request:

# SIGEM-Pyme v2.0 — Cierre T6 e implementación T7

Acepto los resultados funcionales y técnicos de T6.

Autorizo realizar los commits locales correspondientes en ambos repositorios, sin push.

## 1. Cierre de T6

Backend:
- /Applications/MAMP/htdocs/aiep/SIGEM_back
- Rama develop.
- Base: 67a882b.

Frontend:
- /Applications/MAMP/htdocs/aiep/SIGEM_front
- Rama Develop.
- Base: 1c13f2a.

Antes de realizar los commits:

- Verifica las huellas del candidato aprobado.
- Contrasta los 16 archivos backend y 15 frontend con el inventario ODD.
- Incluye exclusivamente los archivos correspondientes a T6.
- Preserva los commits anteriores.
- Excluye credenciales, configuraciones locales, DDL original y temporales.
- Comprueba que los árboles comprometidos coincidan con los candidatos validados.
- Registra los hashes de ambos commits.

Conserva las reglas funcionales acreditadas:

- Pago completo de obligaciones.
- Prevención de duplicados concurrentes.
- Cierre de compras gratuitas sin inventar pagos.
- Stock bajo estrictamente menor al mínimo.
- Alertas de vencimiento con saldo positivo.
- Configuración del plazo de aviso.
- Permisos efectivos y auditoría transaccional.

Registra la ausencia de receipt nativo debido a que RDD estaba desactivado.

# 2. Autorización y alcance de T7

Autorizo expresamente la siguiente asignación:

- RF-26 / K15: Exportación contable.
- RF-27 / K9: Panel de gestión.
- RF-28 / K15: Reportes básicos CSV.

Verifica los requerimientos y criterios de aceptación originales del plan v2.

Los resultados de aceptación de este prompt operacionalizan el alcance. No autorizan ampliar unilateralmente los requerimientos.

Línea base:

- Backend: 112/112 pruebas.
- Frontend: 27/27 pruebas.
- DDL empresarial original.
- Migraciones 001–004.

# 3. RF-26 — Exportación contable

## Objetivo

Permitir al contador obtener información tributaria almacenada en SIGEM-Pyme para su revisión y procesamiento externo.

SIGEM-Pyme no es un sistema contable integral.

## Alcance

- Consultar información tributaria por período.
- Exportar los registros correspondientes en CSV.
- Distinguir compras y ventas cuando corresponda.
- Reutilizar documentos XML y registros RCV de T5.
- Preservar los importes originales.
- Mantener trazabilidad e identidad documental.
- Evitar duplicar documentos al combinar fuentes.
- Respetar permisos y aislamiento empresarial.

Revisa las estructuras, vistas, endpoints y exportadores existentes antes de implementar.

La exportación debe identificar claramente su origen y no presentarse como un formato oficial del SII ni como un archivo compatible con software contable específico sin evidencia.

Mantén las limitaciones del perfil tributario provisional.

## Resultados de aceptación

1. El contador autorizado selecciona un período.
2. Puede generar y descargar el archivo.
3. Los registros corresponden al período y empresa autorizados.
4. Los importes coinciden con los valores persistidos.
5. Se conserva la identidad documental.
6. No se duplican importes por coincidencias entre XML y RCV.
7. La exportación no modifica documentos ni conciliaciones.
8. Los usuarios sin permisos no pueden acceder.
9. Un período sin registros genera una respuesta comprensible.

## Exclusiones

- Generación de asientos contables.
- Libro diario y mayor.
- Plan de cuentas.
- Balances contables.
- Declaraciones tributarias.
- Integraciones con software contable.
- Envíos automáticos al SII.
- Emisión de documentos tributarios.

# 4. RF-27 — Panel de gestión

## Objetivo

Proporcionar al administrador una visión sencilla y actualizada de la situación comercial del minimarket.

Reutiliza el dashboard existente.

## Indicadores propuestos

- Ventas del día.
- Ventas del período seleccionado.
- Compras del período.
- Obligaciones pendientes de pago.
- Productos con stock bajo.
- Lotes próximos a vencer.
- Lotes vencidos con existencias.

Contrasta estos indicadores con K9 y RF-27.

Implementa únicamente los indicadores contemplados por el alcance aprobado. No conviertas el panel en una plataforma avanzada de inteligencia de negocios.

## Reglas de cálculo

- Utiliza la zona horaria America/Santiago para los límites de fechas comerciales.
- Reutiliza las reglas vigentes de estados y documentos válidos.
- No contabilizar cotizaciones ni ventas a crédito excluidas.
- Distinguir total comercial, ajuste de efectivo y monto efectivamente cobrado.
- No recalcular ventas históricas cuyo desglose sea desconocido.
- Las obligaciones pendientes deben utilizar el saldo vigente.
- Las alertas deben reutilizar las reglas de T6.
- No sumar existencias de productos con unidades de medida incompatibles.
- No duplicar datos por relaciones de uno a muchos.
- No presentar ventas menos compras como utilidad real.

## Resultados de aceptación

1. El panel muestra datos correspondientes a la empresa autorizada.
2. Los indicadores coinciden con consultas independientes en MySQL.
3. Una venta válida actualiza los indicadores correspondientes.
4. Una compra válida actualiza los indicadores correspondientes.
5. El pago de una obligación reduce el saldo pendiente.
6. Los cambios de stock actualizan las alertas.
7. Los resultados persisten después de recargar.
8. Los períodos sin movimientos se muestran correctamente.
9. Los usuarios solo visualizan información autorizada.

## Exclusiones

- Predicciones.
- Análisis financiero avanzado.
- Cálculo de rentabilidad no respaldado por el modelo.
- Comparación entre empresas.
- Dashboards personalizables.
- Integraciones externas de BI.

# 5. RF-28 — Reportes básicos CSV

## Objetivo

Permitir al negocio consultar y exportar información comercial básica.

Implementar los tres reportes definidos en el alcance v2.

Como agrupación operativa se proponen:

- Reporte de ventas.
- Reporte de compras.
- Reporte de inventario.

Contrasta esta agrupación con la documentación aprobada. Si los tres reportes están definidos de otra manera, prevalece la definición original.

## Reporte de ventas

Considerar los campos disponibles y autorizados:

- Fecha.
- Identificador o folio.
- Medio de pago.
- Total comercial.
- Ajuste de efectivo.
- Monto cobrado.
- Operador, cuando corresponda.

Preservar la distinción entre ventas nuevas y ventas históricas sin desglose acreditado.

## Reporte de compras

Considerar:

- Fecha.
- Proveedor.
- Referencia documental.
- Importe.
- Estado de pago.
- Saldo pendiente.

Reutilizar las reglas de compras directas y liquidación de obligaciones de T3 y T6.

## Reporte de inventario

Considerar:

- Identificador de producto.
- Nombre.
- Unidad de medida.
- Stock vigente.
- Stock mínimo.
- Condición de stock bajo.

No agregar cantidades de unidades incompatibles.

## Reglas generales de exportación

- Generar los archivos a partir de datos autorizados por el backend.
- Utilizar una codificación y un separador documentados.
- Priorizar compatibilidad con Excel y LibreOffice.
- Escapar correctamente separadores, comillas y saltos de línea.
- Prevenir inyección de fórmulas CSV en campos textuales no confiables.
- Mantener precisión de cantidades fraccionarias e importes.
- Aplicar filtros de fechas donde corresponda.
- No exponer secretos ni datos personales innecesarios.
- Evitar duplicaciones por joins incorrectos.
- No modificar datos comerciales durante la generación.
- No introducir un motor genérico de reportes.

## Resultados de aceptación

1. Los tres reportes autorizados pueden consultarse y descargarse.
2. Los archivos contienen encabezados y registros válidos.
3. Los valores coinciden con la información persistida.
4. Los filtros seleccionados se respetan.
5. Los importes y cantidades mantienen su precisión.
6. Los registros históricos se representan sin inventar información.
7. Los archivos vacíos mantienen una estructura válida.
8. Los usuarios no pueden exportar datos de otras empresas.
9. Los permisos se revalidan en cada solicitud.
10. Las exportaciones no modifican las operaciones comerciales.

# 6. Seguridad y consistencia transversal

Verifica RF-03 y RF-04 en las nuevas funcionalidades.

Reutiliza:

- Autenticación vigente.
- Revalidación de cuenta.
- Permisos efectivos.
- Aislamiento empresarial.
- Auditoría según las políticas existentes.

Registra las exportaciones cuando corresponda conforme al modelo de auditoría vigente, sin almacenar el contenido completo de los archivos en la bitácora.

No introducir permisos genéricos que habiliten acceso a información financiera o tributaria sin autorización.

# 7. Pruebas obligatorias

Utiliza MySQL local desechable con el DDL empresarial y migraciones 001–004.

Prepara datos sintéticos controlados que incluyan:

- Ventas en efectivo con ajuste.
- Ventas con tarjeta y transferencia.
- Ventas históricas sin desglose.
- Cantidades fraccionarias.
- Compras pagadas y pendientes.
- Obligaciones liquidadas.
- Compras gratuitas.
- Productos con stock bajo.
- Lotes próximos a vencer y vencidos.
- Documentos XML tipo 33.
- Registros RCV provisionales.
- Documentos coincidentes y discrepancias.
- Dos empresas independientes.

Acredita:

- Exactitud de indicadores.
- Exactitud de reportes.
- Exportación tributaria sin duplicaciones.
- Filtros y límites de fechas.
- Precisión decimal.
- Escape de CSV.
- Prevención de inyección de fórmulas.
- Permisos y aislamiento empresarial.
- Ausencia de modificaciones comerciales.
- Ausencia de regresiones de T1 a T6.

Ejecuta la suite completa de backend, pruebas frontend, typecheck y build.

# 8. Validación mediante Chrome

Ejecuta frontend, API y MySQL locales.

## Recorrido A — Panel de gestión

- Acceder con usuario autorizado.
- Consultar los indicadores.
- Realizar una operación comercial controlada.
- Recargar y comprobar la actualización.
- Contrastar los valores con MySQL.

## Recorrido B — Reportes

- Consultar los tres reportes.
- Aplicar los filtros correspondientes.
- Descargar los tres archivos CSV.
- Inspeccionar el contenido real de los archivos descargados.
- Contrastar registros, cantidades e importes con MySQL.

## Recorrido C — Exportación contable

- Acceder con el perfil CONTADOR.
- Seleccionar un período.
- Generar y descargar el archivo.
- Verificar identidad documental e importes.
- Comprobar que no se duplican registros.
- Confirmar que la operación no modifica XML, RCV ni conciliaciones.

Conservar evidencia de los tres recorridos.

# 9. Metodología ODD

Utiliza Gentle-AI con ODD vigente.

No utilizar SDD.

Organiza T7 en cuatro outcomes:

- Outcome 1: RF-26, exportación contable.
- Outcome 2: RF-27, panel de gestión.
- Outcome 3: RF-28, reportes CSV.
- Outcome 4: integración, regresión y verificación independiente.

Prioriza reutilización y cambios acotados.

No realizar refactorizaciones generales ni optimizaciones ajenas a T7.

No fabricar receipts.

# 10. Restricciones

- No consultar Railway.
- No consultar el SII.
- No modificar .env.
- No utilizar datos reales.
- No ejecutar migraciones remotas.
- No realizar push.
- No realizar despliegues.
- No modificar QA ni main.
- No recuperar RF-16, RF-17, RF-24 ni RF-25.
- No ampliar el alcance tributario de T5.
- No realizar commits de T7 sin autorización.
- No iniciar todavía la integración y publicación final.

Si necesitas una migración adicional, justifica su necesidad y valídala exclusivamente en MySQL local desechable.

# 11. Entregable final

Informa:

1. Commits locales de cierre de T6.
2. Correspondencia de T7 con RF y paquetes K.
3. Cumplimiento de RF-26, RF-27 y RF-28.
4. Indicadores implementados y reglas de cálculo.
5. Reportes y formatos CSV efectivamente soportados.
6. Archivos modificados por repositorio.
7. Endpoints incorporados o modificados.
8. Estructuras reutilizadas.
9. Migraciones, si corresponde.
10. Resultados de pruebas automatizadas.
11. Evidencia de los tres recorridos en Chrome.
12. Evidencia de exactitud de archivos descargados.
13. Verificación transversal de RF-03 y RF-04.
14. Hallazgos de la verificación independiente.
15. Brechas y limitaciones.
16. Dictamen ODD y receipt, si corresponde.
17. Aptitud para commit local.

Finaliza T7 y espera autorización.

No iniciar la publicación del proyecto.

L2 — “Autorizar cuatro horas”. T6 closed locally with verified 16/15 paths, trees c65d1aa07c5785717ff5d458238b12357d2e1855 and 4081c1e0430c3e65408b50b890e4198f4ef662d7. No native receipt because RDD was off in both clones. Confirmed original criteria 26.1, 27.1–2, 28.1–3; no migration identified. Reproduced baseline 112/112 without skips on local disposable MySQL and frontend 27/27. Initial disposable server had binary logging enabled and the CLI opt-in unset; restarted only this synthetic server without binlog and enabled CLI regression before successful baseline.

L3 — Implemented three read sources and one provisional fiscal export on the existing API and screens, without migration or new dependencies. Effective company from session and fresh permissions on every new request. CSV export logs minimal metadata before sending bytes; preview does not write an export event. Dates filter direct confirmed movements, not the current stock and payable snapshots. One set of net/exempt/IVA/total for matching XML+RCV, source-specific amounts without a consolidated sum for disagreements, explanatory non-document rows for missing identity.

L4 — Real MySQL: baseline 112/112; integrated 123/123, no skips. Existing workers test expected the *old exact* dashboard keys and low stock at equality; updated its exact role projections (no broader access), with zero when stock equals minimum. The original legacy summary is retained. Buy report originally included a cancelled confirmation with a UUID: reproduced and aligned with the dashboard's received-state rule. SPA service tests RED → GREEN, 29/29 overall, typecheck and production build passed. Local output directory intentional; main bundle size warning remains (~872 kB). Initial dashboard UI rounded historic/decimal commercial figures to whole pesos; tightened the real Chrome assertions, reproduced, then displayed up to two decimal places without altering the POS.

L5 — Chrome/160.0.8195.19, compiled SPA → loopback API → disposable MySQL with original DDL/001–004. A: confirmed a pending direct purchase in Chrome, reloaded, checked sales 388.50, purchases 160.65, payable 148.75, low product count 1→0 and lots 1 upcoming/1 expired. Paid via API; refreshing dashboard gave balance zero and selecting a period without movement gave zero commercial totals. B: downloaded three real operating CSVs, compared every sale amount/method/adjustment/collection, purchase amount/state/balance, and fractional stock/unit with independent SQL. Multi-line quoted formula-like synthetic product remained a textual cell. C: signed in as CONTADOR, downloaded the December provisional file: 4 XML + 5 RCV individuals → 6 document identities plus 1 explanatory row, preserving differing totals. Business/tax snapshot matched before/after all four exports, and four attributable export audits were recorded. Actual files and SHA-256 manifest: `docs/evidencia-t7/`. No real data, remote services, Excel/SII certification or receipt.

L6 — On one disposable schema, 17 baseline-vs-candidate HTTP calls matched byte-for-byte (status/body): current and historical fiscal comparisons, valid and invalid dates/periods, additional download-format query on legacy routes, original cash summary, T6 alerts/payables and retained catalog/identity reads. Compared retained authorized dashboard values separately from the intentional direct-purchase, strict low-stock and period extensions.

L7 — Independent verification accepted dashboard, operating files and effective access but reproduced one fiscal identity error: outgoing XML and RCV for issuer/type/folio 507 with different recipients yielded two summable totals. The parent reproduced it with the actual T5 import services on disposable MySQL (RED: two rows instead of one). The corrected T7 output groups by issuer, leaves the common total empty, and retains both IDs, recipients and source amounts in a single `CONFLICTO_RECEPTOR` row. Purchases from different suppliers sharing a folio stay distinct. T5 explicitly retains its historical counterparty comparison. Real MySQL regression 5/5; full suite **124/124**, zero skips; all baseline differential checks still matched. Repeated A/B/C in Chrome, now including a recipient conflict on sale 9101 in the preserved download. Same 4 XML + 5 RCV → 6 identities plus one notice. New business snapshot and file hashes are in `docs/evidencia-t7/recorridos.json`. Client unchanged since 29/29, typecheck and production build. Targeted independent recheck requested.

L8 — Final independent recheck closed S1/S5: `node identity.cjs` and `node recheck.cjs` exited 0 for folio 507, separate purchase suppliers, and unchanged T5 comparison. The verifier also independently checked the 911-byte December download, including exactly one sale 9101, both source IDs/recipients, two source-specific 125.50 amounts and no common total. The verifier did not repeat MySQL or Chrome; the parent ran those against the corrected candidate (L7). S1–S6 met on combined evidence, no open blocker. Final result: 124/124 backend without skips, 29/29 frontend, successful typecheck/build, one nonblocking bundle-size warning. Business-data snapshot unchanged by the exports. RDD globally off in both repositories: no native receipt. No migration, staging, T7 commit or publication. Await explicit authorization.

### Candidate inventory

SHA-256 of sorted paths, modes and content hashes, excluding this logbook from the hash.

SIGEM_back (25 paths, fingerprint `f1554bf272bd57e9469823d1179000e4a42050acbf88ffabac72e1b0f1579685`, branch develop, HEAD 77bfce2):
- `docs/evidencia-t7/compras-2026-12-01-2026-12-15.csv`
- `docs/evidencia-t7/inventario.csv`
- `docs/evidencia-t7/recorridos.json`
- `docs/evidencia-t7/tributario-2026-12.csv`
- `docs/evidencia-t7/ventas-2026-12-01-2026-12-15.csv`
- `docs/exportacion-contable.md`
- `docs/panel-gestion.md`
- `docs/reportes-basicos.md`
- `odd/tasks/sigem-v2-t7.md`
- `src/modules/dashboard/dashboard.repository.js`
- `src/modules/dashboard/dashboard.routes.js`
- `src/modules/documentos/comparacion-rcv.routes.js`
- `src/modules/documentos/exportacion-contable.service.js`
- `src/modules/reportes/reportes-basicos.routes.js`
- `src/modules/reportes/reportes-basicos.service.js`
- `src/modules/ventas/evidencia-cobros.js`
- `src/modules/ventas/resumen-cobros.routes.js`
- `src/utils/salida-csv.js`
- `test-support/disposable-mysql.js`
- `tests/access-control.test.js`
- `tests/t7-csv.test.js`
- `tests/t7-dashboard.test.js`
- `tests/t7-reportes.test.js`
- `tests/t7-tributario.test.js`
- `tests/workers.test.js`

SIGEM_front (11 paths, fingerprint `a513575df1abef4f39a2a78cd1ec6f67c3fa575109a5578a47583e8a258e9274`, branch Develop, HEAD 9fe699f):
- `src/modules/dashboard/hooks/useDashboard.ts`
- `src/modules/dashboard/pages/DashboardPage.tsx`
- `src/modules/dashboard/services/dashboard.service.ts`
- `src/modules/dashboard/types/dashboard.types.ts`
- `src/modules/documents/components/ComparacionRcv.tsx`
- `src/modules/documents/components/Reconciliation.tsx`
- `src/modules/reports/components/TablaReporte.tsx`
- `src/modules/reports/pages/ReportsPage.tsx`
- `src/modules/reports/services/reports.service.ts`
- `src/utils/fechaChile.ts`
- `tests/exportaciones.test.ts`
