# C2.1 — Corrección de permisos y sincronización de sesión

**Dictamen final: apto para un commit local si se autoriza.** CA 03.1 y 03.2 pasan de parciales a **CUMPLE**. La [matriz C2.1](trazabilidad-c2-1.md) contiene los 29 RF históricos y los 57 criterios vigentes: **23/25 RF estrictos (92,00 %) y 52/57 criterios estrictos (91,23 %)**. Con limitaciones: 25/25 y 57/57; ninguno parcial. RF-20 y RF-22 mantienen la limitación del perfil tributario. No es un dictamen de despliegue.

**Corte local:** backend `develop@cb6ee6e50f6be761fd5953cc535fc4d9f2a097e3`; frontend `Develop@cfe5a2fcafa81853130ec818596167e3aa5cc6ae`. C2.1 se evalúa en el árbol de trabajo, no en un commit posterior. El [dictamen C2](validacion-integral-v2.md), su [matriz](validacion-integral-v2-trazabilidad.md) y su [evidencia histórica](evidencia-validacion-v2/resultado.json) no se reemplazan.

## 1. Qué fallaba en C2

El JWT autentica una sesión; no determina qué operaciones están permitidas en este instante. La API ya comprobaba usuario, empresa, estado y rol actual en las solicitudes de negocio. Sin embargo, `requirePermiso` podía reutilizar por hasta 60 segundos una lista de permisos indexada por código de rol, independiente en cada proceso. Eso afectaba, entre otras, lecturas de usuarios, documentos, compras y productos. El panel y `requirePermisoVigente` sí consultaban los permisos actuales. En E1 de C2, cambiar **el rol de un trabajador** dio 403 y desactivar su cuenta dio 401; ese resultado no demostraba qué ocurría al cambiar **las concesiones del mismo rol**.

El frontend usaba el usuario que devolvía el login y recuperaba sus permisos desde `sessionStorage`. El menú y las rutas consultaban ese perfil. La caché de consultas conservaba datos de negocio y el interceptor trataba los 401; un 403 no actualizaba los permisos usados por la interfaz. Recargar con el mismo perfil guardado no era una verificación de autorización.

## 2. Qué cambia en el backend

Las dos variantes del guard de permisos usan el mismo mecanismo: cuenta y empresa vigentes y búsqueda de `rol_permiso` por el ID de rol actual. No queda una caché de concesiones que invalidar en esta API. Cada instancia lee el MySQL configurado. La garantía se refiere a una **nueva petición iniciada después del commit**, no a la cancelación retroactiva de una petición en curso, ni a la consistencia de una futura réplica de lectura.

El contrato aditivo es `GET /api/users/me?permisos=1`, autenticado, sin permiso de administración, solo para la propia identidad y con `Cache-Control: no-store`. Incluye `data.permisos` vigentes. La forma histórica sin `permisos=1`, la respuesta de login y los códigos 401/403 no cambian. Véase [contrato](permisos-vigentes.md).

**Coste medido:** en 30 lecturas de `/usuarios` por candidato, con la configuración anterior ya en uso, se pasó de 2 a 3 consultas SQL por petición. Mediana/p95 en loopback: 3,525/4,340 ms antes y 3,223/5,543 ms después. No son un ensayo de carga ni una predicción de producción. En 20 comparaciones contra T7, el estado y cuerpo de las respuestas no destinadas a cambiar coincidieron.

## 3. Qué significa «administrador» en la validación

El plan v2 define roles **predefinidos**. No existe un editor de sus concesiones. `rol`, `permiso` y `rol_permiso` son globales, mientras que el trabajador y su asignación de rol pertenecen a una empresa. Un administrador de empresa no puede usar esta corrección para editar concesiones globales. `GET /roles-permisos` muestra el catálogo común, no datos privados de otra empresa.

Con la adaptación autorizada, revocar y restituir una concesión global son dos commits SQL del *fixture*, no dos acciones auditadas del producto. La reasignación y la baja se ejercitan por las operaciones administrativas reales; se comprueban sus eventos y su actor. En aislamiento se distingue la visibilidad del catálogo global del acceso a trabajadores, perfiles y datos empresariales. No se introducen editores, dependencias funcionales ni migraciones.

## 4. Sesión y presentación

La SPA ya no autoriza una ruta usando únicamente la copia del login. El proveedor de sesión consulta el perfil efectivo al iniciar/restaurar la sesión y al cambiar de ruta; mientras no corresponda a la navegación actual, la ruta no muestra su contenido. Un cambio pertinente en la administración del propio usuario, volver a la pestaña y un 403 de la sesión actual también pueden refrescarlo. No requiere desconectar al trabajador para reconocer un permiso concedido. No hay sondeo periódico ni notificaciones en tiempo real: una pestaña inactiva no sabe que cambió la base hasta su siguiente comprobación.

Un 401 de la sesión actual elimina la sesión; un 403 descarta datos protegidos y vuelve a comprobar el perfil, **sin repetir automáticamente la operación denegada**. Un cambio de identidad o de permisos invalida la caché de consultas; la generación de peticiones y la identidad del token impiden reutilizar respuestas anteriores a esa invalidación. La comprobación del perfil no usa su propio 403 para iniciar otra comprobación. Un fallo de consulta no habilita contenido con el perfil viejo. El menú y las rutas siguen siendo presentación: la decisión definitiva es de la API.

## 5. Evidencia del candidato

El [manifiesto](evidencia-c2-1/resultado.json) identifica las dos bases, huellas de los archivos implementados, secuencia temporal, resultados y cinco archivos descargados. El [extracto de pruebas](evidencia-c2-1/pruebas.txt) corresponde a esta ejecución, no a C2. Se partió de copias de las revisiones aprobadas; se cotejaron los archivos transferidos en ambos repositorios. MySQL desechable en loopback: estructura empresarial, cuatro vistas y migraciones 001–004; datos sintéticos de dos empresas, sin importar registros del DDL.

| Casos técnicos | Acción y evidencia observada |
|---|---|
| 1–3. Autorización, revocación y siguiente solicitud | El trabajador `CONTADOR` vio el folio 8101. Dos procesos de API consultaron previamente `GET /documentos` y devolvieron 200. Tras el commit SQL del fixture, la primera petición a cada instancia devolvió 403. No existe una caché antigua que «llenar» en el candidato: se ejercitó la misma ruta en caliente. |
| 4–5. Sin esperar ni renovar sesión | El coordinador registró tiempo monotónico después de que MySQL confirmó el commit y antes de despachar cada petición desde Chrome. Las diferencias fueron **0,059 ms** y **6,611 ms**. Son tiempos de inicio relativos al commit, no latencias de red. Las dos respuestas denegaron el acceso y el token del trabajador no cambió. |
| 6–8. Menú, URL directa y concesión | El botón XML del trabajador recibió 403. Desaparecieron la opción Documentos y los datos del folio visible; cargar su URL directa llevó a `/sin-acceso`. Las solicitudes de perfil dejaron de aumentar en la ventana estable observada; las pruebas unitarias comprueban que no se genera un ciclo. Nueva concesión confirmada: 200 en ambas instancias y folio y menú visibles otra vez, sin login. |
| 9–10. Rol y estado de cuenta | En Chrome A, el administrador cambió el rol y desactivó al trabajador mediante el formulario y el botón reales. Chrome B vio 403 tras la reasignación y 401 tras la baja; el acceso directo volvió a login sin token. |
| 11–13. Sesiones, empresa y auditoría | Dos tokens distintos del mismo trabajador estuvieron activos durante la revocación y restitución. La integración de backend ejercitó además dos usuarios del mismo rol de dos empresas, con directorios empresariales separados. El catálogo global no representa concesiones de una empresa sobre otra. MySQL registró `CAMBIAR_ROL` y `DESACTIVAR_CUENTA` para el trabajador de A, con el mismo actor administrador. No se presentan los commits SQL del fixture como auditorías del producto. |
| 14. Regresión | **126/126 backend**, incluidas las integraciones MySQL (antes 124); **41/41 frontend** en 13 archivos (antes 29). Typecheck y build correctos. Persiste la advertencia no bloqueante de paquete principal: **875,69 kB**, **260,28 kB** gzip. |

**Regresión de los seis escenarios:** E1 se describe arriba. E2: compra por 238, saldo pagado a cero y mismo hash de stock/lotes/kardex antes y después del pago. E3: tres ventas fraccionarias de 126; efectivo con +4, cobro 130 y vuelto 70; tres salidas, stock 2,500 y cero CxC. E4: ajuste a 4,000 y avisos por vencimiento 2→1 al cambiar plazo, sin lote agotado. E5: original XML idéntico, duplicado/conflicto distinguidos, cuatro documentos y siete filas tributarias sin cambio en las tablas comerciales. E6: ventas 388,50, compras 357,00 y margen mostrado 302, contrastados con SQL; tres informes operativos y exportación tributaria descargados por los controles de la SPA. Las operaciones comerciales se efectuaron por API desde Chrome; esto no sustituye una prueba de cada formulario. Se conservaron los archivos y no se usaron servicios externos.

## 6. Inventario

| Repositorio | Archivos C2.1 |
|---|---|
| Backend — implementación | `src/middlewares/permission.middleware.js`, `src/modules/users/users.controller.js`, `tests/access-control.test.js`, `tests/c21-permisos.test.js`, `docs/permisos-vigentes.md` |
| Frontend — implementación | `src/context/AuthContext.tsx`, `src/context/effectiveSession.ts`, `src/router/ProtectedRoute.tsx`, `src/services/api.ts`, `src/modules/auth/services/auth.service.ts`, `src/modules/admin/components/UsersTable.tsx`, `src/modules/purchases/components/DirectPurchases.tsx`, `tests/mixed-access.test.ts`, `tests/session.test.ts`, `tests/effective-session.test.ts` |
| Evidencia y seguimiento | Este informe, `docs/evidencia-c2-1/` y `odd/tasks/sigem-v2-c2-1.md`. Ningún cambio a los informes o archivos históricos de C2. |

La matriz actualizada se publica únicamente como archivo local separado: `docs/trazabilidad-c2-1.md`. El verificador independiente cotejó los **10 archivos frontend** del candidato corregido con el manifiesto y repitió el caso que había fallado: **1/1 aprobado**. Cerró el hallazgo y confirmó ambos criterios originales; las suites completas y los recorridos en Chrome fueron ejecutados por el coordinador, no repetidos por el verificador. No queda un bloqueo identificado para el commit local. No se preparó el índice ni se hizo commit. RDD está desactivado en ambos repositorios; **no hay receipt nativo**.

**Hallazgo independiente y corrección acotada.** El primer candidato trató un 403 de una operación secundaria como denegación de toda la visita. La prueba mixta del verificador falló aunque la sesión conservaba `compras:ver`. El candidato corregido decide el acceso a la ruta con el perfil verificado; la denegación de una lectura secundaria no se convierte en una prohibición de toda la página. El formulario que requiere productos solo se monta con `compras:crear` e `inventario:ver`. En Chrome se difirió la lectura de productos hasta después del commit de revocación: el 403 real no ocultó el historial ni el menú de compras, el formulario no mostró el catálogo, inventario directo siguió denegado y la concesión restituyó el formulario sin nuevo login. Las denegaciones repetidas de una misma lectura no produjeron una sucesión de revalidaciones. Se repitieron E1–E6 y el caso mixto sobre esa compilación.
