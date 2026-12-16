# C2.1 — Corrección de permisos y sincronización de sesión
Backend `develop@cb6ee6e`; frontend `Develop@cfe5a2f`. Four hours; no staging, commits or publication. Disposable MySQL, Node, Vitest, production build and Chrome. Forecast: ~350–550 authored lines including tests/evidence; no delivery/publishing strategy needed.

## Specs
S1. «03.1 | La navegación y las operaciones disponibles corresponden al rol predefinido del trabajador.» «03.2 | Una operación ajena al rol es denegada por el backend aunque la petición no venga del menú.» Preserve historical C2 findings and baseline texts.
S2. «Una vez confirmada una modificación de permisos, la siguiente solicitud protegida iniciada después de dicha confirmación debe aplicar la nueva autorización.» Use existing persisted grants, fresh account/tenant, two simultaneous sessions and two same-role users. No permission editor, Redis or new schema.
S3. «No deben mostrarse datos protegidos previamente cargados después de detectar la pérdida de autorización.» Refresh on login/restore, protected navigation, relevant administrative changes, 401/403; restrict direct routes; handle grant without login. No aggressive polling/loops. Server authoritative.
S4. «Registra los tiempos y el orden de las operaciones para demostrar que la solicitud protegida se inició después de confirmarse la revocación.» Adaptation: committed grant changes in the disposable fixture only; real Chrome administrator reassigns/deactivates a worker with attributable audit. No fictional tenant grant writes or audit.
S5. «Ejecuta la suite completa backend, frontend, typecheck y build.» Evidence for all six baseline scenarios; independent verification. Only then reassess the two partial criteria; preserve RF-20/22; report actual outcome. No .env, real data, remotes, dependencies/migrations, staging/commits or C3.

## Tasks
- O1 S1 — inline, verified causes and existing contracts; C2 evidence preserved. No commit.
- O2 S2/S4 — backend implemented and transferred after checking baseline and allowed surfaces. RED missing opt-in permissions; GREEN 11 focused / 126 overall without skips. Two-instance Chrome proof belongs to O4. Risk 2/3. No commit.
- O3 S3 — complete after scoped mixed-access correction. Final frontend 41/41, typecheck/build passed; verifier matched all ten frontend files and independently reran the previously failing regression: 1/1 passed. Risk 2/4. No commit.
- O4 S4/S5 — complete. Parent reran E1–E6 plus mixed grants with two Chrome profiles, real MySQL and two API processes. Independent blocker closed. New matrix preserves original C2. No commit.

## Log
L1 — Solicitud original:

> # SIGEM-Pyme v2.0 — Corrección de seguridad RF-03 y revalidación integral
>
> Acepto los resultados de C1 y C2.
>
> Antes de iniciar C3, autorizo una corrección controlada y acotada de RF-03.
>
> Identifica esta intervención como C2.1 — Corrección de permisos y sincronización de sesión.
>
> No autorizo funcionalidades nuevas, publicación ni despliegue.
>
> ## 1. Línea base
>
> Backend:
> - /Applications/MAMP/htdocs/aiep/SIGEM_back
> - Rama develop.
> - Commit: cb6ee6e50f6be761fd5953cc535fc4d9f2a097e3.
>
> Frontend:
> - /Applications/MAMP/htdocs/aiep/SIGEM_front
> - Rama Develop.
> - Commit: cfe5a2fcafa81853130ec818596167e3aa5cc6ae.
>
> Resultados actuales:
>
> - 124/124 pruebas backend.
> - 29/29 pruebas frontend.
> - Seis escenarios integrales aprobados.
> - 22/25 RF estrictamente cumplidos.
> - 50/57 criterios estrictamente cumplidos.
> - RF-03 parcialmente cumplido.
> - RF-20 y RF-22 con limitaciones conocidas.
>
> ## 2. Fuentes obligatorias
>
> Consulta:
>
> - docs/validacion-integral-v2.md.
> - docs/validacion-integral-v2-trazabilidad.md.
> - docs/validacion-integral-v2-tecnica.md.
> - docs/evidencia-validacion-v2/.
> - Documentación funcional v2.
> - Bitácoras ODD correspondientes.
>
> Identifica los dos criterios parcialmente cumplidos y sus evidencias originales.
>
> No modifiques su redacción para facilitar el cumplimiento.
>
> Preserva la evidencia histórica de C2.
>
> ## 3. Outcome 1 — Diagnóstico acotado
>
> Identifica la causa exacta de:
>
> - Permisos efectivos almacenados durante hasta 60 segundos.
> - Rutas que utilizan información de autorización desactualizada.
> - Menú frontend basado en el perfil del inicio de sesión.
> - Comportamiento de la sesión ante cambios de rol, permisos y estado de cuenta.
>
> Identifica los mecanismos de caché existentes y su alcance.
>
> Distingue entre autenticación, autorización y presentación de la interfaz.
>
> No realizar refactorizaciones generales.
>
> ## 4. Outcome 2 — Corrección backend
>
> Garantiza que las solicitudes protegidas utilicen permisos efectivos vigentes.
>
> Una vez confirmada una modificación de permisos, la siguiente solicitud protegida iniciada después de dicha confirmación debe aplicar la nueva autorización.
>
> Acredita especialmente:
>
> - Revocación de permisos del mismo rol.
> - Incorporación de permisos al mismo rol.
> - Reasignación de rol.
> - Desactivación de cuenta.
> - Aislamiento empresarial.
> - Sesiones simultáneas.
>
> No considerar suficiente reducir el TTL de la caché.
>
> Evalúa la solución más sencilla y segura compatible con la arquitectura existente.
>
> Si se conserva una caché, demuestra que su invalidación es efectiva para todas las instancias de API relevantes. Una invalidación exclusivamente en memoria local no es suficiente si otras instancias pueden conservar permisos antiguos.
>
> Si resulta más sencillo consultar los permisos efectivos desde la fuente persistente, prioriza esa alternativa y verifica su impacto.
>
> Mantén los contratos HTTP existentes cuando sea posible.
>
> No introducir Redis ni servicios externos únicamente para resolver esta brecha.
>
> ## 5. Outcome 3 — Corrección frontend
>
> Garantiza que el menú y las rutas protegidas reflejen los permisos vigentes del usuario.
>
> Reutiliza los mecanismos existentes de sesión y autorización.
>
> Implementa una actualización coherente del perfil efectivo:
>
> - Al recuperar o iniciar la sesión.
> - Al navegar hacia funcionalidades protegidas.
> - Cuando corresponda después de modificar roles o permisos.
> - Ante respuestas HTTP 401 o 403 relacionadas con autorización.
>
> Evita mantener indefinidamente los permisos obtenidos al iniciar sesión.
>
> Cuando se revoque un permiso:
>
> - La funcionalidad debe dejar de estar disponible tras la actualización del perfil.
> - El acceso directo mediante URL debe quedar restringido.
> - La interfaz debe manejar correctamente el rechazo del backend.
> - No deben mostrarse datos protegidos previamente cargados después de detectar la pérdida de autorización.
>
> Cuando se otorgue un permiso, la interfaz debe poder reflejarlo sin exigir innecesariamente cerrar sesión.
>
> No confiar en el frontend como mecanismo principal de seguridad.
>
> La autorización definitiva corresponde al backend.
>
> No introducir polling agresivo ni ciclos de peticiones innecesarios.
>
> ## 6. Resultados de aceptación
>
> Acredita los criterios originales de RF-03 y los siguientes casos técnicos:
>
> 1. Usuario autorizado puede acceder a una funcionalidad.
> 2. El administrador revoca un permiso del mismo rol.
> 3. La siguiente solicitud protegida iniciada después de la revocación es rechazada.
> 4. No es necesario esperar el TTL anterior.
> 5. No es necesario volver a iniciar sesión para aplicar la revocación.
> 6. El menú se actualiza conforme a los permisos efectivos.
> 7. El acceso mediante URL directa queda restringido.
> 8. Un permiso otorgado puede utilizarse después de actualizar el perfil.
> 9. La reasignación de rol conserva su comportamiento correcto.
> 10. La desactivación de cuenta conserva su comportamiento correcto.
> 11. Las sesiones simultáneas respetan los permisos vigentes.
> 12. Una empresa no puede modificar ni consultar permisos de otra.
> 13. Se preserva la auditoría de los cambios.
> 14. No se producen regresiones en las funcionalidades T1–T7.
>
> Estos casos complementan la evidencia técnica. No reemplazan ni amplían la línea base académica de 57 criterios.
>
> ## 7. Pruebas obligatorias
>
> Utiliza MySQL local desechable, DDL empresarial original y migraciones 001–004.
>
> Incluye pruebas de:
>
> - Revocación inmediata después de confirmar la modificación.
> - Concesión de permisos.
> - Caché previamente poblada.
> - Dos sesiones activas del mismo usuario.
> - Dos usuarios con el mismo rol.
> - Reasignación de rol.
> - Cuenta desactivada.
> - Acceso directo a endpoints protegidos.
> - Aislamiento empresarial.
> - Actualización del menú.
> - Manejo de respuestas 401 y 403.
> - Ausencia de ciclos de actualización del perfil.
>
> Ejecuta la suite completa backend, frontend, typecheck y build.
>
> No reducir la cobertura existente.
>
> ## 8. Validación mediante Chrome
>
> Utiliza dos sesiones independientes:
>
> - Sesión A: administrador autorizado.
> - Sesión B: trabajador con un rol sujeto a modificación.
>
> Procedimiento:
>
> 1. Iniciar ambas sesiones.
> 2. Verificar el acceso autorizado del trabajador.
> 3. Confirmar que los permisos hayan sido consultados previamente.
> 4. Revocar un permiso desde la sesión administrativa.
> 5. Ejecutar inmediatamente una nueva solicitud protegida desde la sesión del trabajador.
> 6. Verificar el rechazo sin esperar 60 segundos.
> 7. Comprobar la actualización del menú.
> 8. Intentar acceder mediante URL directa.
> 9. Restablecer el permiso.
> 10. Verificar la recuperación del acceso sin un nuevo inicio de sesión, cuando corresponda.
> 11. Repetir con reasignación de rol y desactivación de cuenta.
> 12. Contrastar la evidencia con API, MySQL y auditoría.
>
> Registra los tiempos y el orden de las operaciones para demostrar que la solicitud protegida se inició después de confirmarse la revocación.
>
> ## 9. Outcome 4 — Revalidación y verificación independiente
>
> Realiza una verificación técnica independiente del candidato.
>
> Reevalúa los dos criterios parciales identificados en C2.
>
> Ejecuta nuevamente los escenarios integrales afectados por la modificación de autorización.
>
> Comprueba la regresión de los seis escenarios mediante evidencia suficiente.
>
> Actualiza la matriz de cumplimiento únicamente después de acreditar los resultados.
>
> Resultados esperados, sujetos a verificación:
>
> - 23/25 RF estrictamente cumplidos.
> - 2/25 RF con limitaciones.
> - 0 RF parcialmente cumplidos.
> - 52/57 criterios estrictamente cumplidos.
> - 5/57 criterios con limitaciones.
> - 0 criterios parcialmente cumplidos.
>
> Si la evidencia no respalda estos resultados, informa el resultado real.
>
> No modificar la evaluación de RF-20 y RF-22 sin nueva evidencia.
>
> ## 10. Metodología
>
> Mantener Gentle-AI con ODD vigente.
>
> No utilizar SDD.
>
> Organizar la intervención en cuatro outcomes:
>
> - Diagnóstico.
> - Corrección backend.
> - Corrección frontend.
> - Revalidación y verificación independiente.
>
> No fabricar receipts.
>
> Si RDD permanece desactivado, documenta expresamente esa limitación.
>
> ## 11. Restricciones
>
> - No incorporar funcionalidades nuevas.
> - No modificar la línea base académica.
> - No ampliar el alcance tributario.
> - No consultar Railway.
> - No consultar el SII.
> - No modificar .env.
> - No utilizar datos reales.
> - No realizar migraciones remotas.
> - No realizar staging ni commits de C2.1.
> - No realizar push.
> - No realizar despliegues.
> - No iniciar C3.
> - No modificar QA ni main.
>
> No incorporar dependencias ni migraciones nuevas salvo necesidad técnica demostrada.
>
> ## 12. Entregable
>
> Informa:
>
> 1. Causa raíz del problema.
> 2. Solución backend.
> 3. Solución frontend.
> 4. Estrategia de caché y autorización efectiva.
> 5. Archivos modificados.
> 6. Contratos API afectados.
> 7. Pruebas automatizadas.
> 8. Evidencia de Chrome, API y MySQL.
> 9. Evidencia de revocación efectiva sin esperar el TTL.
> 10. Resultados de los dos criterios parciales.
> 11. Matriz de cumplimiento actualizada.
> 12. Porcentajes estrictos y con limitaciones.
> 13. Hallazgos independientes.
> 14. Riesgos pendientes.
> 15. Dictamen de aptitud para commit local.
>
> Finaliza C2.1, detén los servicios de prueba y espera autorización.

L2 — C2 baseline read: docs/validacion-integral-v2.md, docs/validacion-integral-v2-{trazabilidad,tecnica}.md, docs/evidencia-validacion-v2, T1/T7 and approved scope v2. The JWT authenticates identity; current-user checks reload role/company/account; requirePermiso used a process-local 60s cache keyed by role code. Dashboard and requirePermisoVigente read grants from DB. AuthContext restores login-time grants, 401 signs out but 403 did not refresh. Roles and grants are global in original DDL (no tenant key); a tenant admin can manage workers, not edit grant definitions.
L3 — User selected «Autorizar adaptación (Recommended)»: four hours, grant/revoke in committed fixture transactions, separate actual browser-admin worker role/status edits and audit. Distinct global definitions vs tenant worker accounts. Preserve C2 documents; emit a C2.1 addendum with new evidence. Both native review switches off. No receipt.
L4 — Compared the unmodified default API with the fixed candidate (20 authorized/denied status-and-body comparisons, same disposable schema). No unrelated difference. In 30 warmed reads of `/usuarios` per candidate, the original issued 2 SQL queries per request; the new one issued 3. Observed loopback p50/p95: baseline 3.525/4.340 ms; fixed 3.223/5.543 ms. Direction of a timing change is not statistically established. Extra grant query intentionally replaces the cross-request cache. Native risk item 2; no native approval.
L5 — RED in the isolated SPA: fresh profile lookup and authenticated 403 signal absent; then 12 focused and 40 total frontend tests passed. Parent reran 126 backend and 40 frontend tests, typecheck/build; five downloaded files and timestamped checks in docs/evidencia-c2-1/. S4 two-process check: post-commit dispatch deltas 0.107/7.147 ms and HTTP 403 on both, subsequent grant 200 on both. Two isolated browser profiles, two tokens of the same worker, simultaneous same-role users in two tenants (integration). Real UI actor audited worker role/state; global grant changes fixture-only. All six journeys passed. Independent technical assessment requested before the academic matrix changes.
L6 — Independent review confirmed S2/S4 and suite/evidence integrity but rejected full S1/S3: optional inventory request under purchases provoked page-wide denial despite `compras:ver`. The parent repeated the verifier's simulated mixed-access regression (RED expected false, got true). Scoped correction only, plus Chrome timing control for an optional inventory request, return of unmodified purchase history and actual route revocation. C2 remains untouched.
L7 — Corrected candidate passed 13 focused checks, 41/41 frontend tests, typecheck/build. Two Chrome profiles and two API processes on loopback, E1–E6 plus mixed-grant probe passed. Paused the optional product request, committed the synthetic inventory grant change and resumed the request. The resulting 403 preserved purchase history and menu, removed the inventory form, did not loop, and direct inventory stayed forbidden. Restoring inventory access made the form available without login. E1 post-revocation request dispatch offsets: 0.059 and 6.611 ms. Backend unchanged from 126/126. `docs/evidencia-c2-1/resultado.json` and `pruebas.txt` now identify the final candidate. Ports closed, Chrome exited; targeted independent recheck requested.
L8 — Independent verifier closed the blocker on the exact corrected frontend (10/10 file hashes, independent focused test 1/1). CA03.1 and CA03.2 both met; docs/trazabilidad-c2-1.md issued only after final adjudication. 23/25 RF, 52/57 CA strict, no partials; no change to tax reservations. Both T7 HEADs and empty indexes retained. Ready for a local commit only if explicitly authorized; no C3 or native receipt.
