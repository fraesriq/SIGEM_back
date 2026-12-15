# SIGEM-Pyme v2.0 — T5
Import and compare external tax documents locally. Backend `develop` 6125e98; frontend `Develop` 50cf044. Three hours; local only. L10 authorized XML commits only. Runners: Node/MySQL, frontend typecheck/Vitest/build, Chrome.
Strategy: ask-on-risk for any future delivery. Initial estimate 800–1,400 authored lines depending on approved formats; not an acceptance gate.

## Specs
- S1 — “No crees tablas redundantes ni reemplaces la vista de conciliación sin comprobar primero sus capacidades y limitaciones.” Verify the existing schema, model, routes, forms, and documented profiles.
- S2 — “No inventes encabezados y luego declares compatibilidad con archivos reales del SII.” L10 authorizes a documented provisional academic CSV, semicolon, UTF-8 ± BOM, both books and two downloadable templates. Real export compatibility remains unverified.
- S3 — RF-19: “Conservar el archivo XML original.” “Conserva los importes informados por el documento.” Verify original download bytes, details and amounts.
- S4 — RF-20: “Mantener aislamiento por empresa y período.” Test both provisional books, syntax, row errors, repeated uploads and reported counts (L10).
- S5 — RF-21: “Dos emisores diferentes pueden utilizar el mismo folio.” “Informa el conflicto y conserva la trazabilidad.” Enforce identity, RUT, dates and amount validation, no silent replacement.
- S6 — “Deshabilitar entidades externas y resolución de recursos remotos.” Bound input, parse without external resources, require effective authorization; persist audit and results atomically.
- S7 — RF-22: “Identificar documentos faltantes en cualquiera de los dos conjuntos.” Use company, book, type, issuer/counterparty and folio, compare stored amounts. Do not match aggregate and individual records or alter inputs.
- S8 — RF-23: “Acceso al detalle.” “Descarga del XML original disponible.” Enforce tenant/permission isolation on search, details and download.
- S9 — “Los procesos comerciales implementados en T3 y T4 son independientes de la importación documental.” Prove inventory, payables/receivables, lots, purchases/sales and kardex unaffected; no automatic linkage.
- S10 — “Ejecuta la suite completa de backend, typecheck, pruebas frontend y build.” Test the 20 cases and the real Chrome journey in L1; distinguish unexecuted from verified.
- S11 — “No realizar commits de T5 sin autorización.” Preserve the restrictions in L1; no remote operations, T6, RF-24/25/26 or native receipt fabrication.

## Tasks
- O1 — S1/S2/S11, model mapped and reused. Public evidence and prototype-only rules documented separately. Real SII export compatibility pending.
- O2 — S2/S3/S5/S6/S8/S9: XML import and repository verified and committed in both repositories (L11).
- O3 — S2/S4/S5/S6/S9: provisional import, row validation, duplicates, rollback and audit verified with synthetic data. Parser delegated; storage/API inline. No RCV commit.
- O4 — S5/S6/S7/S8: provisional comparison delegated, MySQL/HTTP verified, original XML and historical read unchanged.
- O5 — S3–S11: UI and Chrome integration inline; XML evidence in L6–L9, CSV evidence below. No publication.
  Final disposition: local academic profile verified, independent 415 recheck passed (all four forms). Real SII purchase and sales detail compatibility is not accredited. Await explicit authorization; no RCV commit, push, deployment or T6.

## Log
L1 — Original request:

# SIGEM-Pyme v2.0 — Cierre T4 e implementación T5

## T4 — Cierre técnico

Acepto los resultados funcionales y técnicos de T4.

Autorizo realizar los commits locales de T4 en ambos repositorios, sin push.

Antes de realizar los commits:

- Verifica que los archivos coincidan con las huellas del candidato validado.
- Incluye exclusivamente los archivos correspondientes a T4.
- Preserva los commits de T1, T2 y T3.
- Excluye el DDL original, credenciales, configuraciones locales y temporales.
- Respeta las convenciones de commits de ambos repositorios.
- Registra la validación técnica satisfactoria y la ausencia de receipt nativo.
- Conserva las reglas de redondeo chileno y cantidades fraccionarias acreditadas.

No publiques ni ejecutes migraciones remotas.

# T5 — Importación y conciliación de documentación tributaria

## Objetivo

Completar RF-19, RF-20, RF-21 y RF-22, preservando y validando RF-23.

SIGEM-Pyme es un sistema de gestión comercial para un minimarket de barrio.

No es un sistema de facturación electrónica ni un software contable integral.

La responsabilidad de este módulo es importar, almacenar, consultar y comparar documentos tributarios emitidos externamente.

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
- Informes ODD de T1 a T4.
- Código fuente vigente.
- Migraciones 001–004.
- Documentación académica v2 disponible.

No consultar Railway.

## T5.1 — Análisis acotado del modelo existente

Revisa especialmente:

- documento_tributario
- documento_tributario_detalle
- tipo_documento
- importacion_archivo
- importacion_error
- rcv_registro
- empresa
- proveedor
- bitacora_auditoria
- v_conciliacion_rcv

Identifica las estructuras, restricciones, vistas, componentes y endpoints reutilizables.

Revisa los formularios existentes de importación XML y CSV.

Prioriza reutilizar el modelo empresarial.

No crees tablas redundantes ni reemplaces la vista de conciliación sin comprobar primero sus capacidades y limitaciones.

## T5.2 — Delimitación de formatos

Identifica los tipos de DTE contemplados por el catálogo existente y la documentación del proyecto.

Limita la implementación a los formatos necesarios para el caso de estudio.

Para RCV, identifica los formatos CSV de compras y ventas exportados desde el SII que utilizará el prototipo.

Utiliza archivos representativos disponibles o fixtures sintéticos construidos a partir de formatos documentados.

No inventes encabezados y luego declares compatibilidad con archivos reales del SII.

Si no existen archivos representativos suficientes, identifica expresamente la limitación y solicita únicamente las muestras imprescindibles.

No implementar compatibilidad universal con todas las versiones históricas de archivos tributarios.

## T5.3 — RF-19: Importación XML

Implementa el recorrido:

1. Seleccionar archivo XML.
2. Enviar el archivo al backend.
3. Validar estructura y tipo de documento.
4. Extraer los datos tributarios principales.
5. Persistir el documento y sus detalles cuando corresponda.
6. Conservar el archivo XML original.
7. Informar el resultado de la importación.
8. Permitir su consulta posterior.

Extrae los datos exigidos por el esquema y el formato admitido, incluyendo cuando corresponda:

- Tipo de documento.
- Folio.
- RUT emisor.
- RUT receptor.
- Fecha de emisión.
- Monto neto.
- Monto exento.
- IVA.
- Total.
- Detalles del documento.

Conserva los importes informados por el documento.

No recalcules ni alteres los valores tributarios originales utilizando las reglas de redondeo del POS.

No emitas documentos tributarios.

No realices validaciones remotas ante el SII.

## T5.4 — RF-20: Importación RCV

Implementa el recorrido:

1. Seleccionar registro de compras o ventas.
2. Indicar el período correspondiente.
3. Seleccionar archivo CSV.
4. Procesar encabezados y filas.
5. Validar registros.
6. Persistir registros válidos.
7. Registrar errores de importación.
8. Mostrar un resumen del resultado.

Considera únicamente los formatos y codificaciones acreditados.

Soporta correctamente los separadores, comillas y caracteres especiales presentes en las muestras admitidas.

No utilizar un parser basado exclusivamente en separar cadenas por comas.

Mantener aislamiento por empresa y período.

No descargar automáticamente información desde el SII.

## T5.5 — RF-21: Validaciones

Implementa validaciones básicas de:

- Formato del archivo.
- Campos obligatorios.
- Tipos de datos.
- RUT y dígito verificador.
- Identidad documental.
- Duplicados.
- Fechas y períodos.
- Importes compatibles con el esquema.
- Correspondencia con la empresa autorizada, cuando el formato permita comprobarla.

La identidad de un documento debe considerar los campos necesarios para distinguirlo correctamente.

No utilizar el folio como identificador único global.

Dos emisores diferentes pueden utilizar el mismo folio.

Un archivo repetido no debe duplicar documentos ni registros.

Si se recibe la misma identidad documental con contenido diferente, no sobrescribir silenciosamente el documento original.

Informa el conflicto y conserva la trazabilidad.

Define una política sencilla y consistente para archivos con registros válidos e inválidos, reutilizando importacion_archivo e importacion_error.

No ocultes errores de importación.

## T5.6 — Seguridad de archivos

Implementa las medidas básicas necesarias para procesar archivos no confiables:

- Límite razonable de tamaño.
- Validación de contenido.
- Rechazo de XML malformado.
- Deshabilitar entidades externas y resolución de recursos remotos.
- Evitar XXE y expansión abusiva de entidades.
- Evitar rutas de archivo controladas por el usuario.
- No ejecutar contenido importado.
- No exponer documentos de otras empresas.
- No registrar archivos completos ni datos sensibles en logs de diagnóstico.

Reutiliza mecanismos existentes cuando sea posible.

No introducir servicios externos de almacenamiento o procesamiento sin necesidad.

## T5.7 — RF-22: Conciliación básica

Reutiliza v_conciliacion_rcv si permite obtener los resultados requeridos.

El contador debe poder:

1. Seleccionar un período.
2. Consultar los registros correspondientes.
3. Comparar documentos tributarios almacenados con registros RCV.
4. Identificar coincidencias.
5. Identificar diferencias de montos.
6. Identificar documentos faltantes en cualquiera de los dos conjuntos.
7. Visualizar los resultados.

Utiliza una identidad documental consistente con el sentido de compra o venta, tipo de documento, emisor y folio, según los formatos acreditados.

No considerar coincidentes dos documentos únicamente porque tienen el mismo folio.

No comparar automáticamente registros agregados del RCV con documentos individuales cuando sus formatos no lo permitan.

En esos casos, informar que la comparación no aplica o no es verificable.

No implementar resolución contable automática de discrepancias.

No generar asientos contables.

No modificar los documentos originales como consecuencia de una conciliación.

## T5.8 — RF-23: Repositorio documental

Preserva las funcionalidades existentes de consulta y descarga.

Verifica:

- Consulta de documentos importados.
- Búsqueda o filtros básicos.
- Acceso al detalle.
- Descarga del XML original disponible.
- Restricción por empresa.
- Restricción por permisos.

No reconstruyas el repositorio si las funcionalidades existentes satisfacen el alcance.

## T5.9 — Separación de procesos comerciales y tributarios

La importación documental no debe:

- Crear automáticamente una compra.
- Crear automáticamente una venta.
- Incrementar o descontar stock.
- Generar cuentas por pagar.
- Generar cuentas por cobrar.
- Alterar lotes.
- Modificar el kardex.
- Vincular automáticamente documentos con compras.

RF-24 está fuera del alcance.

Los procesos comerciales implementados en T3 y T4 son independientes de la importación documental.

## T5.10 — Seguridad y auditoría

Reutiliza los mecanismos de T1 a T4:

- Autenticación.
- Revalidación de cuenta.
- Autorización efectiva.
- Aislamiento por empresa.
- Auditoría.
- Transacciones.

Registra las importaciones realizadas, identificando actor, fecha, archivo, resultado y cantidades procesadas.

No almacenar contraseñas, tokens ni secretos en auditoría.

Mantener consistencia entre el estado de importación y los documentos persistidos.

## T5.11 — Pruebas obligatorias

Utiliza MySQL local desechable con el DDL empresarial y las migraciones 001–004.

Utiliza exclusivamente archivos y datos sintéticos o muestras autorizadas sin información personal innecesaria.

Acredita:

1. Importación de un XML válido.
2. Persistencia de datos y detalles.
3. Conservación y descarga del XML original.
4. Rechazo de XML malformado.
5. Rechazo de XML con entidades externas.
6. Rechazo de RUT inválido.
7. Reimportación sin duplicar documentos.
8. Conflicto de identidad documental con contenido diferente.
9. Importación de CSV de compras.
10. Importación de CSV de ventas.
11. Registro de filas inválidas.
12. Prevención de duplicados RCV.
13. Conciliación de documentos coincidentes.
14. Detección de diferencias de montos.
15. Detección de documentos faltantes.
16. Separación entre empresas.
17. Denegación a roles no autorizados.
18. Auditoría de importaciones.
19. Ausencia de cambios en existencias, lotes y kardex.
20. Ausencia de regresiones de T1 a T4.

Ejecuta la suite completa de backend, typecheck, pruebas frontend y build.

No declares pruebas aprobadas si no fueron ejecutadas.

## T5.12 — Validación real en Chrome

Ejecuta un recorrido completo con frontend, API y MySQL locales.

Utiliza un usuario autorizado del perfil correspondiente.

Acredita:

- Carga de un XML válido.
- Consulta posterior del documento.
- Descarga del XML original.
- Carga repetida sin duplicación.
- Carga de un archivo inválido con mensaje comprensible.
- Importación de CSV RCV.
- Consulta de conciliación con coincidencias, diferencias y faltantes.
- Persistencia después de recargar el navegador.
- Ausencia de efectos sobre el inventario.

Conserva evidencia de los resultados.

## Metodología

Utiliza Gentle-AI con ODD vigente.

No utilices SDD.

Organiza T5 en outcomes acotados:

- Outcome 1: formatos y reutilización del modelo.
- Outcome 2: importación XML.
- Outcome 3: importación RCV.
- Outcome 4: validaciones y conciliación.
- Outcome 5: integración frontend y validación integral.

Evita exploraciones redundantes y refactorizaciones innecesarias.

No fabriques receipts.

Si RDD continúa desactivado, informa la ausencia de receipt y conserva la evidencia de verificación técnica independiente.

## Restricciones

- No consultar Railway.
- No consultar servicios del SII.
- No modificar .env.
- No realizar escrituras ni migraciones remotas.
- No realizar despliegues.
- No modificar QA ni main.
- No realizar push.
- No eliminar estructuras ni registros históricos.
- No implementar RF-24 ni RF-25.
- No implementar emisión tributaria.
- No implementar contabilidad general.
- No implementar todavía RF-26.
- No iniciar T6.
- No realizar commits de T5 sin autorización.

Si necesitas una migración adicional, justifica su necesidad y valídala exclusivamente en MySQL local desechable.

## Entregable final

Informa:

1. Hashes de los commits locales de T4.
2. Cumplimiento de RF-19, RF-20, RF-21, RF-22 y RF-23.
3. Formatos XML y CSV efectivamente soportados.
4. Limitaciones de compatibilidad.
5. Archivos modificados.
6. Endpoints incorporados.
7. Estructuras reutilizadas.
8. Migraciones adicionales, si corresponde.
9. Evidencia de prevención de duplicados.
10. Evidencia de conciliación.
11. Resultados de pruebas backend y frontend.
12. Evidencia de validación mediante Chrome.
13. Confirmación de ausencia de efectos sobre inventario.
14. Brechas pendientes.
15. Dictamen ODD y receipt, si corresponde.
16. Aptitud para commit local.

Finaliza T5 y espera autorización.

L2 — “Hasta 3 horas (Recommended)”. Local T4 trees verified and committed: backend `b6b774404039bb40b01a0769db9b469320171a4c`, frontend `f44b2748bd3e1e9e1016924d1a82ac64321f6cc6`. No push. Baseline on disposable MySQL: 52/52, zero skipped. RDD disabled globally in both repos.

L3 — `database/seeds/generar_seed.js:274–280,357–365` documents an example standalone UTF-8 DTE and a catalog of eight types (33/34/39/41/46/52/56/61); the v2 plan explicitly does not infer the agreed XML types from seed data. No representative RCV CSVs or local input dictionary found. Request original header plus one de-identified data row per book, preserving encoding, quotes, delimiter and value formats. No SII contact. An aggregate RCV cannot be matched as an individual invoice. `documento_tributario`/details hold the header, amounts and original XML text; DB uniqueness uses tenant/type/folio/issuer. RCV has its own book and counterparty key. `importacion_archivo`/`importacion_error` can record outcomes; duplicate hash is unique within tenant. Reuse protected list and original download; the present view summarizes existing states, not both unmatched sides. No migration justified at this stage.

L4 — User clarification:

# SIGEM-Pyme v2.0 — Continuación de T5

Acepto el cierre local de T4.

Autorizo el siguiente perfil inicial de importación XML:

- Factura electrónica tipo 33.
- DTE individual.
- Codificación UTF-8.
- Datos sintéticos basados en la estructura tributaria documentada.
- Sin emisión, firma electrónica ni validación remota ante el SII.

No implementar otros tipos de DTE ni envoltorios múltiples en esta etapa.

Para RCV:

- Mantener importación de compras y ventas.
- Utilizar formatos de exportación de detalle del SII.
- Distinguir registros individuales de registros agregados.
- No inventar encabezados ni declarar compatibilidad sin evidencia.
- No confundir las plantillas de carga masiva con los archivos exportados desde el RCV.

Mientras se consiguen las muestras CSV, continúa con los outcomes que no dependan de ellas:

1. Importación XML tipo 33.
2. Validación de estructura, RUT y campos obligatorios.
3. Prevención de duplicados.
4. Persistencia del documento y sus detalles.
5. Conservación y descarga del XML original.
6. Seguridad del procesamiento de archivos.
7. Aislamiento por empresa y autorización.
8. Auditoría de importaciones.
9. Integración del formulario XML existente.
10. Pruebas automatizadas y validación mediante Chrome.

No detener toda T5 por la ausencia temporal de muestras CSV.

Mantener pendientes únicamente los outcomes que dependan de acreditar dichos formatos.

Conservar todas las restricciones anteriores:

- ODD vigente.
- No utilizar SDD.
- MySQL local desechable.
- No consultar Railway.
- No acceder a cuentas tributarias del SII.
- No realizar push ni despliegues.
- No modificar inventario mediante importaciones.
- No iniciar T6.

Informa los resultados del bloque XML y las dependencias concretas restantes para completar RCV y conciliación.

L5 — No migration. Existing document/details, catalog, company, supplier, import history/errors and transactional audit suffice. `saxes@6.0.0` (with `xmlchars@2.2.0`) installed from local npm cache, pinned and locked. Multipart intake is bounded in memory, after session/permission checks. Only strict UTF-8 standalone type 33 is admitted, no DTD resolution, signatures or external requests. SHA-256 per company, separate fiscal identity, transaction/tenant lock and compare-before-write. Eight commercial tables are outside the write path. The existing XML form uses the date of issue; RCV selectors explain that detail samples are pending. The historical reconciliation remains a read, not an implemented cross-format matcher.

L6 — Test-first evidence: missing reader, missing import/detail routes and two missing frontend service calls observed RED. Fixture-only setup issue (prepared trigger DDL) fixed before crediting rollback RED. GREEN: 68/68 backend incl all 52 previous tests; frontend 21/21, typecheck/build. Checked with real disposable MySQL/DDL and migrations 001–004, including concurrent duplicate, different content/same identity, different issuers/same folio, adjacent large folios, purchase/sale direction, invalid/malformed/oversize/foreign inputs and audit rollback. Prior-login audit rows were preserved by comparing full snapshots. Twelve HTTP reads against the T4 baseline matched on the same schema and data (including original XML bytes, historical list, RCV, sales report and catalogs). No private attributes or credentials retained.

L7 — New Chrome profile, compiled UI, loopback API and synthetic `CONTADOR`: 201 import, 200 duplicate, 200 conflict, 200 malformed file, each with distinct user-facing feedback. Filtered by displayed date, inspected header and both lines, downloaded through Chrome and compared bytes after the browser signalled completion. Original UTF-8 BOM/CRLF preserved: 783 bytes; SHA-256 `f07c8051436253fa91269e5d5eb4a7eaa4c057b821e0e5db0f0d716c698dccb4`. Reload confirmed detail persists. SQL readback: one document (net 100, exempt 6.50, IVA 19, total 125.50), two details, three unique files, two errors, four accountant audit events. Stock and lot remained 7.250; all rows of orders, receipts, sales, payables, receivables, lots, stock and kardex matched before and after. First browser harness counted an OPTIONS preflight as a POST; corrected observation and reran on a fresh schema. Final build isolated from `.env`; existing JS size warning (861.13 kB, gzip 255.99 kB) and external output-directory warning.

### XML candidate inventory

| Repository | Files |
|---|---|
| Backend — contracts and implementation | `package.json`, `package-lock.json`, `src/app.js`, `src/modules/compras/proveedores.service.js`, `src/modules/documentos/documentos.routes.js`, `src/modules/documentos/factura33.js`, `src/modules/documentos/importacion.routes.js`, `src/modules/documentos/importacion-xml.service.js` |
| Backend — regression evidence and docs | `test-support/factura-sintetica.js`, `tests/t5-documentos.test.js`, `tests/t5-importacion.test.js`, `tests/t5-independent.test.js`, `tests/t5-xml-reader.test.js`, `docs/formato-factura33.md`, `docs/importacion-xml.md`, `docs/repositorio-tributario.md`, `odd/tasks/sigem-v2-t5.md` |
| Frontend — documents | `src/modules/documents/components/ImportWizard.tsx`, `src/modules/documents/components/DocumentRepository.tsx`, `src/modules/documents/services/documents.service.ts`, `src/modules/documents/types/documents.types.ts`, `tests/documentos.test.ts` |

L8 — The independent review identified an ignored explicit XML period. Observed RED: a November selection for a December document returned 201; corrected XML contract rejects any explicit `periodo` with 400 and instructions. No hash reservation or invoice is created, and omitting the field succeeds. Also verified that a second uploaded file is rejected and non-multipart requests do not reach the JSON decoder. An unused external entity declaration with an inert URN was rejected by the DTD policy; no resources were accessed. Included 11 independent synthetic reader probes. Final tests: real backend **81/81, zero skipped**; frontend **21/21**, typecheck/build OK. Reran the full XML Chrome journey, physical download, SQL readback and 12 differential reads on a new schema after the backend correction, matching L7.

L9 — Final independent recheck closed S5 (5/5 targeted multipart probes). XML portions of S1–S3/S5/S6/S8–S11 verified; S4, S7 and CSV portions of shared specs remain pending authentic de-identified purchase/sales detail exports. Locally ready XML slice, not a finished T5. Risk items 1/2/4/5; high native assessment, RDD disabled, no receipt. No T5 staging, commits, remote work, migration or T6. T4-compatible inventory fingerprint algorithm excluding this logbook: Backend `c4c9de220cf72d616c3412cba93469f45d82e1b95d4a83e5822737f1a7d0a5a4`, Frontend `32319031bc194fb093e8b4dfaeb9bb273b63ac4f782e3dde1980df64b6928971`.

L10 — User instruction:

# SIGEM-Pyme v2.0 — Cierre del bloque XML y continuación de T5

Acepto los resultados funcionales y técnicos del bloque XML.

Autorizo realizar los commits locales de este bloque en ambos repositorios, sin push.

Verifica las huellas de los candidatos, incluye exclusivamente los archivos correspondientes y conserva la evidencia de validación.

No declares T5 completamente cerrada.

## Continuación: RCV y conciliación

Para evitar detener el desarrollo del prototipo académico, autorizo implementar un perfil CSV provisional basado en documentación pública y datos sintéticos.

Referencias públicas:

https://ivexa.cl/docs/referencia/cuadrar-recibidos/

https://www.sii.cl/preguntas_frecuentes/factura_electronica/001_003_7006.htm

https://archivodte.cl/blog/libro-de-compras-sii-rcv

## Decisiones de alcance

- Importación CSV de compras y ventas.
- Separador punto y coma para el perfil inicial.
- UTF-8 con y sin BOM como formato interno admitido.
- Facturas electrónicas tipo 33 como perfil inicial de conciliación individual.
- Validación de RUT, tipo documental, folio, fecha e importes.
- Prevención de duplicados.
- Registro de errores por fila.
- Conciliación básica por período e identidad documental.
- Detección de coincidencias, diferencias y faltantes.
- No conciliar registros agregados como documentos individuales.

Documenta expresamente cuáles campos están respaldados por las referencias públicas y cuáles corresponden al perfil provisional del prototipo.

Genera dos plantillas CSV descargables desde la interfaz, una de compras y otra de ventas, para facilitar la utilización del sistema.

Genera fixtures sintéticos que permitan acreditar todos los escenarios de importación y conciliación.

No presentes estas plantillas como exportaciones oficiales del SII.

La compatibilidad directa con archivos reales del SII deberá verificarse posteriormente cuando se disponga de muestras representativas.

## Validación

Completa las pruebas de importación CSV, duplicados, errores, conciliación, permisos, aislamiento empresarial y auditoría.

Verifica mediante Chrome, API y MySQL local:

- Importación de compras.
- Importación de ventas.
- Documentos coincidentes.
- Diferencias de montos.
- Documentos faltantes en ambos conjuntos.
- Reimportación sin duplicados.
- Rechazo de archivos inválidos.
- Persistencia después de recargar.
- Ausencia de modificaciones en inventario y operaciones comerciales.

## Restricciones

- Mantener ODD vigente.
- No utilizar SDD.
- No consultar Railway.
- No acceder a cuentas tributarias.
- No utilizar datos personales reales.
- No modificar .env.
- No realizar migraciones remotas.
- No realizar push ni despliegues.
- No implementar RF-24 ni RF-25.
- No iniciar T6.
- No fabricar receipts.

## Entregable

Informa los commits locales del bloque XML, resultados de importación CSV, conciliación, pruebas y validación mediante Chrome.

Distingue expresamente:

- Cumplimiento funcional del perfil provisional.
- Compatibilidad acreditada con exportaciones reales del SII.
- Limitaciones pendientes.

Finaliza el desarrollo local de T5 y espera autorización.

L11 — Verified XML inventories and logbook, committed locally: backend `6125e98ab4dbce7db0efa67b8967bb7fd8839ac0`; frontend `50cf0440c2fdaefff8c6f637710cfa055cb6639f`. New-profile implementation only; no SII account, direct download, upload template, commercial write or further commit authorized. O4 live reconciliation and O5 integration/Chrome reopened for provisional evidence.

L12 — RCV provisional contract: separate templates and strict UTF-8 ± BOM reader (csv-parse@6.1.0 from local cache), documented purchase fields and sources in `docs/perfil-rcv-provisional.md`. Existing DDL only. Import/API/UI tests observed RED before implementation. Row-level errors, month selection, concurrent replay, cross-file conflict, exact folio and decimal handling, both books, aggregate exclusion, tenant separation, audit failure rollback tested. A failed first selection of period does not block a subsequent correct upload of the very same bytes. A changed receiver on an existing sales folio does not create a new record. A foreign aggregate does not contribute to the authenticated company's summary.

L13 — Integrated check: backend **96/96**, none skipped, MySQL 8 disposable on loopback, DDL and migrations 001–004. Frontend **24/24**, typecheck and production build pass in a source copy without environment files (external output directory and bundle size warnings). Eleven differential HTTP checks against committed XML baseline produced matching status/body, including legacy reconciliation and XML upload failures. `git diff --check` clean in both trees. No staging or RCV commits.

L14 — Actual Chrome on compiled UI, isolated fresh profile, synthetic CONTADOR. Downloaded both CSV templates and compared their bytes to the expected templates. Created four XML baselines via API. Purchases: 5 input rows, 3 inserted, 1 invalid RUT, 1 aggregate explicitly excluded. Same purchase file again: 3 repeated, zero additional rows. Sales: 2/2 inserted. Invalid header: whole file rejected. Actual POST statuses 201/200/201/200. After reload Chrome and independent HTTP read agreed: 2 matching documents (8101, 9101); 1 amount mismatch (8102: RCV 126.00 vs XML 125.50); 2 no XML (8103, 9102); 1 no RCV (8104). One aggregate counted outside the six individual results. SQL: 5 RCV records, 4 unchanged XML documents, 4 RCV audit events for accountant. All rows of eight commerce/inventory tables identical before and after, including existing stock and lot of 7.250. No tax account or real personal data used.

L15 — Candidate inventories (same fingerprint method as L9; excludes this logbook and unrelated local files): SIGEM_back: 15 paths, `10e67a09ee800794d82715ac7b4f29dad672ddd13747266fc2df3ebb28c2afec`, SIGEM_front: 6 paths, `dc062ae86966510555f3b801bacf9599b4fb841b7b64cfe1e9fdce713c0ed3a0`. No receipt; RDD disabled in both repositories.

L16 — Independent verification reproduced a 415 diagnostic regression for the accepted XML endpoint with trailing slash or case variations. Real HTTP regression test failed first (`CSV` vs `XML`), then passed with the message bound to the registered format rather than the spelling of the incoming URL. Final backend **97/97, zero skipped**; frontend remained unchanged (**24/24**, typecheck/build). Repeated the complete Chrome/API/SQL L14 journey against a fresh schema after correction, including both template downloads and all four upload responses; eleven baseline differential checks again matched. Local MySQL, API and UI stopped. Superseding candidate hashes, same algorithm as L9: SIGEM_back (16 paths) `2a12b18e71e35f7914bd4fb4efd3968bd05a40c334ee0dbbe809301e26500276`, SIGEM_front (6 paths) `dc062ae86966510555f3b801bacf9599b4fb841b7b64cfe1e9fdce713c0ed3a0`.

L17 — Cierre funcional local de T5 autorizado para el perfil académico provisional de SIGEM. Las exportaciones reales del SII no están acreditadas. La conciliación individual solo incluye facturas tipo 33 y compara el total declarado: no coteja por separado neto, exento e IVA ni resuelve automáticamente discrepancias. RDD estaba desactivado, sin receipt nativo. Las huellas aprobadas L16 y el contenido anterior de la bitácora se comprobaron antes de preparar los commits; se excluyeron datos y configuraciones locales.

Inventario de cierre verificado:

SIGEM_back:
- `docs/conciliacion-provisional.md`
- `docs/importacion-xml.md`
- `docs/perfil-rcv-provisional.md`
- `odd/tasks/sigem-v2-t5.md`
- `package-lock.json`
- `package.json`
- `src/modules/documentos/comparacion-rcv.routes.js`
- `src/modules/documentos/importacion-rcv.service.js`
- `src/modules/documentos/importacion.routes.js`
- `src/modules/documentos/perfil-rcv.js`
- `src/routes/index.js`
- `test-support/rcv-sintetico.js`
- `tests/t5-comparacion.test.js`
- `tests/t5-contrato-carga.test.js`
- `tests/t5-perfil-rcv.test.js`
- `tests/t5-rcv-import.test.js`

SIGEM_front:
- `src/modules/documents/components/ComparacionRcv.tsx`
- `src/modules/documents/components/ImportWizard.tsx`
- `src/modules/documents/pages/DocumentsPage.tsx`
- `src/modules/documents/services/documents.service.ts`
- `src/modules/documents/types/documents.types.ts`
- `tests/rcv.test.ts`
