# SIGEM-Pyme v2.0 — T1
Worker identity, administration, access control and audit. Backend `develop` / frontend `Develop`; local uncommitted delivery only. Node test runner, Vitest, TypeScript, Vite, isolated MySQL and browser.
Forecast: 700–1100 authored changes across both projects; ask-on-risk only if publication is later requested. Neither publication nor commits are authorized.

## Specs
1. S1: “Verifica ramas, commits y estado Git.” “No reconstruyas el modelo de datos.” Preserve both branches, initial files and the original schema-only dump.
2. S2: “Las credenciales válidas permiten iniciar sesión.” “Las credenciales incorrectas son rechazadas.” “Los usuarios inactivos no pueden iniciar sesión.” “El cierre de sesión elimina el acceso autenticado del navegador.” Preserve platform separation.
3. S3: “Consultar trabajadores de la empresa.” “Crear un trabajador.” “Editar sus datos básicos.” “Cambiar su rol predefinido.” “Desactivar su cuenta.” Use the enterprise `usuario` master, `UsersTable`, `UserForm`, existing admin service and permissions; no hard deletion, no secret exposure.
4. S4: “Autorizo la regla de correo electrónico único globalmente para las cuentas de trabajadores de SIGEM-Pyme.” “Garantizar la unicidad ante solicitudes concurrentes.” “Ante identidades ambiguas preexistentes, rechazar la autenticación de forma segura.” Local migration only; no user cleanup, no company selector, generic conflicts.
5. S5: “Autorización efectiva en las operaciones revisadas y nuevas.” “Brechas restantes identificadas expresamente.” Protect administrative routes, alternate `/users`, legacy `/products`, dashboard metric groups and tenant boundaries. Keep `/users/me` and platform authentication. Five predefined roles only.
6. S6: “Creación de trabajador.” “Modificación de trabajador.” “Cambio de rol.” “Desactivación de cuenta.” Actor, action, entity and time; reuse transaction-aware `bitacora_auditoria`, no secrets. Preserve login and sales events; stock, purchasing and configuration producers pending.
7. S7: “Distingue pruebas unitarias, integración con MySQL y validación del navegador.” Synthetic persistence, failures, within-/between-company duplicates and concurrency; typecheck, tests, build. No remote functional tests.

## Tasks
- A — S1: inline, verified extraction + restore; no commit.
- B — S2/S3/S4/S6/S7: delegated; observed RED 8 failures → GREEN 8 passes including parent test, on real disposable MySQL. Verified refusal of ambiguous login, migration on conflicting/clean fixtures, concurrent creates and atomic audit rollback. No commit.
- C — S5/S7: delegated; 6 intended failures → 9/9 synthetic HTTP checks; 4/4 platform regression checks. Independent from B except the agreed tenant-scoped profile lookup. No commit.
- D — S2/S3/S5/S7: inline frontend; two observed REDs (missing edit, missing logout authorization). Typecheck, 7/7 unit/contract tests, Vite build and eight local Chrome checks passed. No commit.
- E — S1–S7: complete. Independent technical verification met S1–S7 after a local view-definer recheck (9 passed, no skips). Final backend seam **31/31** with both real MySQL suites enabled. No commit.

## Log
L1 — Original request:

# SIGEM-Pyme v2.0 — T1: Base técnica, usuarios, seguridad y auditoría

## Rol

Actúa como ingeniero de software senior full stack, especialista en Node.js, Express, React, TypeScript, MySQL, seguridad de aplicaciones e integración de sistemas.

Utiliza Gentle-AI con la metodología ODD vigente.

No utilices SDD.

## Contexto

SIGEM-Pyme es un sistema de gestión comercial para un minimarket de barrio.

La redefinición del alcance funcional v2.0 está finalizada. Se mantienen 25 requerimientos funcionales vigentes y cuatro excluidos.

La documentación académica ya fue actualizada.

La fuente principal del alcance técnico es:

/Applications/MAMP/htdocs/aiep/SIGEM-Pyme_Alcance_V2_Evaluacion_y_Plan.md

Consulta este informe antes de comenzar.

## Repositorios autorizados

Backend:
- Directorio: /Applications/MAMP/htdocs/aiep/SIGEM_back
- Rama: develop
- Último commit de referencia: 4ba332625b403906a688761367badd0541d95ac4

Frontend:
- Directorio: /Applications/MAMP/htdocs/aiep/SIGEM_front
- Rama: Develop
- Último commit de referencia: 76d13ce38f931da9c2adde346c2628325659935d

Verifica el estado real de ambos repositorios antes de modificar archivos.

Si existen cambios incompatibles o trabajo local ajeno a esta tarea, detente e informa.

## Decisiones obligatorias de alcance

- Consumidor final sin registro de clientes.
- Stock único por negocio.
- Compra directa sin orden previa.
- Ventas de pago inmediato.
- Sin ventas a crédito propio.
- Sin cotizaciones.
- Sin cuentas por cobrar.
- Control básico de pagos a proveedores.
- Importación y conciliación tributaria básica.
- Reportes CSV.
- Configuración básica.
- Roles predefinidos.

No implementes funcionalidades excluidas.

No elimines estructuras existentes únicamente porque estén fuera del alcance.

## Objetivo de T1

Completar la administración básica de trabajadores, asegurar los controles de acceso y consolidar el mecanismo de auditoría que utilizarán las siguientes entregas funcionales.

RF asociados:

- RF-01: Inicio y cierre de sesión.
- RF-02: Administración de trabajadores.
- RF-03: Roles y permisos.
- RF-04: Auditoría de operaciones críticas.

Paquetes técnicos de referencia: K0 y K1.

## T1.1 — Verificación inicial

1. Verifica ramas, commits y estado Git.
2. Revisa las instrucciones AGENTS.md y la gobernanza ODD vigente.
3. Identifica el esquema MySQL real disponible localmente.
4. Verifica las estructuras usuario, rol, permiso, rol_permiso, empresa y bitacora_auditoria.
5. Identifica los componentes, servicios, endpoints y pruebas existentes.
6. Reutiliza las estructuras existentes.
7. No reconstruyas el modelo de datos.

No accedas a bases de datos remotas o compartidas.

Si necesitas pruebas de persistencia, utiliza MySQL local desechable con datos sintéticos.

## T1.2 — RF-01: Preservar autenticación

La autenticación ya está implementada.

Verifica que:

- Las credenciales válidas permiten iniciar sesión.
- Las credenciales incorrectas son rechazadas.
- Los usuarios inactivos no pueden iniciar sesión.
- El cierre de sesión elimina el acceso autenticado del navegador.

No rediseñes la autenticación.

No introduzcas autenticación multifactor, refresh tokens, revocación individual de JWT ni nuevos mecanismos de sesión.

Preserva la separación entre usuarios del negocio y clientes técnicos de plataforma.

## T1.3 — RF-02: Administración básica de trabajadores

Completa exclusivamente las siguientes operaciones:

1. Consultar trabajadores de la empresa.
2. Crear un trabajador.
3. Editar sus datos básicos.
4. Cambiar su rol predefinido.
5. Desactivar su cuenta.

Datos mínimos:

- Nombre.
- Correo electrónico.
- Contraseña al crear la cuenta.
- Rol.
- Estado activo o inactivo.

Reutiliza UsersTable, UserForm y los servicios administrativos existentes.

Implementa los endpoints necesarios sobre el maestro real usuario.

No utilices el maestro alternativo de la API inicial si no corresponde al modelo empresarial.

Reglas:

- Validar los datos en el backend.
- Almacenar contraseñas mediante el mecanismo de hash existente.
- Impedir correos duplicados según el modelo de identidad vigente.
- Validar que el rol exista.
- Restringir operaciones a la empresa autorizada.
- Impedir accesos administrativos no autorizados.
- No exponer contraseñas ni hashes.
- No eliminar físicamente trabajadores.

No implementar editor de roles, permisos personalizados ni recuperación avanzada de cuentas.

## T1.4 — RF-03: Roles y permisos

Conserva los cinco roles existentes:

- ADMIN.
- ADMINISTRATIVO.
- BODEGA.
- VENTAS.
- CONTADOR.

Revisa los controles efectivos de autorización en frontend y backend.

Presta especial atención a:

- Rutas administrativas.
- Directorio alternativo /users.
- API inicial /products.
- Información entregada por /dashboard.
- Operaciones de escritura incorporadas en T1.
- Separación de datos entre empresas.

El menú visible no sustituye la autorización del backend.

Si una ruta heredada no corresponde al producto vigente, determina sus consumidores antes de restringirla o retirarla del circuito de negocio.

No elimines endpoints indiscriminadamente.

No construyas un nuevo sistema de permisos.

Reutiliza los middlewares y relaciones existentes.

## T1.5 — RF-04: Auditoría

Reutiliza el mecanismo existente de bitacora_auditoria.

Registra los cambios administrativos incorporados en T1, incluyendo:

- Creación de trabajador.
- Modificación de trabajador.
- Cambio de rol.
- Desactivación de cuenta.

Cada evento debe identificar al actor, la acción, la entidad afectada y la fecha.

No almacenes contraseñas, hashes, tokens ni secretos en la bitácora.

Preserva los eventos existentes de autenticación y ventas.

Deja disponible un mecanismo reutilizable para las próximas tareas de compras, ingresos de stock, ajustes y configuración.

No implementes todavía esos procesos.

No declares RF-04 completamente cumplido mientras falten sus productores de eventos asociados a entregas posteriores.

## T1.6 — Pruebas

Implementa y ejecuta pruebas focalizadas para acreditar:

- Alta efectiva de trabajador.
- Rechazo de datos inválidos.
- Prevención de duplicados.
- Edición persistente.
- Cambio efectivo de rol.
- Desactivación persistente.
- Rechazo de login de cuenta desactivada.
- Denegación de operaciones administrativas a roles no autorizados.
- Aislamiento entre empresas.
- Registro de auditoría.
- Ausencia de regresiones en autenticación y clientes técnicos de plataforma.

Utiliza datos sintéticos.

Ejecuta las comprobaciones de frontend disponibles:

- Typecheck.
- Pruebas.
- Build.

No declares una prueba aprobada si no fue ejecutada.

Distingue pruebas unitarias, integración con MySQL y validación del navegador.

## Criterios de finalización

RF-01:
- Preservado y validado.

RF-02:
- Alta, consulta, edición, asignación de rol y desactivación conectadas entre frontend y backend.

RF-03:
- Autorización efectiva en las operaciones revisadas y nuevas.
- Brechas restantes identificadas expresamente.

RF-04:
- Eventos administrativos de T1 implementados.
- Productores de futuras entregas registrados como dependencias pendientes.

## Política de ejecución

Aplica ODD vigente.

Trabaja mediante resultados verificables y cambios acotados.

Evita exploraciones redundantes, refactorizaciones innecesarias y delegaciones excesivas.

Utiliza Task en primer plano cuando el mecanismo nativo de revisión ODD lo requiera.

No fabriques receipts ni declares aprobaciones inexistentes.

Si aparece un bloqueo operativo de Gentle-AI, informa la causa concreta y conserva el candidato. No abras ciclos sucesivos de recuperación sin autorización.

## Restricciones

- No modificar el alcance funcional v2.0.
- No utilizar SDD.
- No modificar QA ni main.
- No crear ramas o worktrees adicionales sin autorización.
- No modificar configuraciones globales.
- No modificar credenciales.
- No utilizar bases de datos remotas.
- No ejecutar migraciones remotas.
- No realizar despliegues.
- No realizar commits ni push sin autorización.
- No comenzar T2 ni tareas posteriores.
- No implementar clientes comerciales, bodegas, crédito o cotizaciones.
- No modificar el subsistema técnico de plataformas salvo que se detecte una regresión directamente causada por T1.

## Entregable final

Entrega un informe que contenga:

1. Estado inicial y final de ambos repositorios.
2. Cambios realizados por RF.
3. Archivos modificados.
4. Endpoints implementados o corregidos.
5. Cambios de base de datos, si fueron necesarios.
6. Pruebas ejecutadas y resultados.
7. Evidencia de cumplimiento de cada criterio de aceptación.
8. Brechas restantes y dependencias con entregas posteriores.
9. Dictamen ODD y receipt, si corresponde.
10. Aptitud para commit y publicación.

Finaliza T1 y espera mi autorización antes de publicar o iniciar T2.

L2 — 2026-12-15: Preserve the four pre-existing untracked files. Two-hour maximum. Source: production DDL only over an explicitly authorized SSH session; no further remote access. Extracted 2026-12-15T06:11:21Z, 53166 bytes; SHA-256 `7ea8c59f8920a428ea8b68bc1892f89976ca0bbd3dc548fb3e45021c46a31919`. Original outside git. Verified 41 base tables, 4 views, no visible routines, triggers or events; original restored unchanged to local disposable MySQL 8.0.44. No migration or production data read. Baseline 4/4 HTTP authentication tests passed with repository substitutes.

L3 — 2026-12-15:
Autorizo la regla de correo electrónico único globalmente para las cuentas de trabajadores de SIGEM-Pyme.

Mantener el login actual mediante correo y contraseña, sin incorporar un selector de empresa.

Condiciones:

- Rechazar correos duplicados tanto en la creación como en la edición de trabajadores.
- No revelar a qué empresa pertenece un correo existente.
- Garantizar la unicidad ante solicitudes concurrentes.
- No confiar exclusivamente en una consulta previa al INSERT o UPDATE.
- Si se requiere una restricción UNIQUE global, preparar la migración correspondiente y validarla exclusivamente en MySQL local desechable.
- No ejecutar la migración en Railway sin autorización posterior.
- No modificar ni eliminar usuarios existentes.
- Ante identidades ambiguas preexistentes, rechazar la autenticación de forma segura.
- Incorporar pruebas de duplicidad dentro de una empresa, entre empresas y bajo concurrencia.

Mantener el aislamiento de datos por empresa y continuar con T1 bajo ODD.

L4 — Verified the public worker API, confirmed rollback on audit failure, and validated the platform MySQL lifecycle separately. Browser: fresh Chrome profile, served the compiled frontend on loopback, authenticated to the real API with synthetic companies Alpha and Beta; create, reload/edit, role, deactivate, blocked login, logout and protected navigation, same-browser tenant handover, non-admin direct-route denial. No remote access after schema export. The original DDL restored without DEFINER changes. Native RDD mode is off globally; no review or consent started. Existing `/api/alertas` current-account recheck is outside this unit; dashboard field projection protects responses, not query cost. User-authorized scope does not enable future audit producers. The original dump and all credentials are outside both working trees.

L5 — Import alone did not prove the views ran: independent probes initially received HTTP 500 for the dashboard and the enterprise product catalogue. The four original views referenced a definer absent on the disposable daemon. Replaced only the four view definers with `CURRENT_USER` in a private local DDL copy and refreshed those views locally. No production operation, privilege change, application workaround, or change to the original dump. Limited recheck: `/api/productos` and `/api/dashboard` returned 200, VENTAS received only its permitted metric groups; 9/9 recheck assertions passed. The restored schema matched all 138 original index definitions and 86 foreign keys, plus the new global email index. The initial 500s were a local fixture prerequisite, not accepted as successful checks.

L6 — Final evidence: `npm test` on the backend with both disposable loopback databases enabled: 31 passed, 0 failed, 0 skipped. Includes the durable regressions for enterprise `/productos`, dashboard projection on restored views, and concurrent basic/role edits. Frontend: `npm run typecheck`, `npm test -- --run` (7/7), and `npm run build` to an external directory all exited 0. Vite reported a large chunk. Native risk assessment: high (security); effective RDD off for both checkouts; no native receipt. Local candidate suitable for a separately authorized commit, not automatically ready for production. External consumers of the legacy API are unknown. No production duplicate-count query was run; separate preflight and migration approval are essential before enabling worker writes.

Final file inventory (relative to the indicated repository):

| Repository | Changed paths |
|---|---|
| Backend | `README.md`; `database/migrations/003_usuario_email_global.sql`, `database/migrations/003_usuario_email_global.md`; `src/middlewares/auth.middleware.js`, `src/middlewares/permission.middleware.js`; `src/modules/admin/admin.routes.js`, `src/modules/admin/workers.service.js`; `src/modules/dashboard/dashboard.routes.js`; `src/modules/products/products.routes.js`; `src/modules/users/users.controller.js`, `src/modules/users/users.repository.js`, `src/modules/users/users.routes.js`, `src/modules/users/users.service.js`; `tests/access-control.test.js`, `tests/workers.test.js`; this logbook. |
| Frontend | `src/context/AuthContext.tsx`; `src/modules/admin/components/UserForm.tsx`, `src/modules/admin/components/UsersTable.tsx`, `src/modules/admin/services/admin.service.ts`; `src/modules/auth/services/auth.service.ts`; `src/services/api.ts`; `tests/session.test.ts`, `tests/workers.test.ts`. |
| Outside Git | `/Applications/MAMP/htdocs/aiep/SIGEM-Pyme_schema.sql` (original structure only; not for version control). |

L7 — Local commit authorized by the maintainer after satisfactory functional and technical validation. No native ODD receipt exists. Pending, not authorized for execution here: target-environment duplicate preflight; controlled application of migration 003; current-account revalidation for `/api/alertas`; audit producers from later deliveries; TLS correction for remote MySQL connections; preparation of the dev schema. No Railway operation or publication is part of this closure.
