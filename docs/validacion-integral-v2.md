# SIGEM-Pyme v2.0 — Validación integral del candidato local

**Corte:** 15 de diciembre de 2026, fecha comercial de Chile. Evaluación posterior a T1–T7, no publicación. Los resultados son del par de commits indicado abajo; no describen una instalación remota. No se cambió código para aprobar las pruebas.

## Dónde comprobar cada resultado

- [Matriz definitiva: 29 RF históricos, 25 vigentes y 57 criterios individuales](validacion-integral-v2-trazabilidad.md). Conserva la redacción original, el alcance v2, los paquetes y entregas, las implementaciones frontend/API, las evidencias y las salvedades.
- [Inventario técnico: endpoints, controles, exclusiones, migraciones y preparación del despliegue](validacion-integral-v2-tecnica.md).
- [Evidencia de esta ejecución](evidencia-validacion-v2/resultado.json): resultados de los seis escenarios, cuatro CSV, XML recuperado y huellas SHA-256. **No es** el manifiesto histórico de T7.

### Dictámenes y denominadores

| Dictamen | Conclusión |
|---|---|
| **Alcance académico** | **Cumplimiento no íntegro:** 22 RF cumplen, RF-20 y RF-22 cumplen con la limitación tributaria y RF-03 cumple parcialmente por la actualización desigual de permisos y navegación durante una sesión. No se sustituyó el formato real del SII en la línea base. |
| **Aptitud técnica del candidato local** | **Apto para el circuito local probado**, con los hallazgos que siguen. Ningún hallazgo se corrigió durante C2. Esta conclusión no garantiza seguridad universal ni aptitud para tratar datos reales. |
| **Despliegue remoto** | **NO VERIFICADO; no iniciar publicación.** Requiere autorización separada y evidencia de esquema/datos, transporte, configuración, consumidores y recuperación. |

| Población | CUMPLE | CUMPLE CON LIMITACIÓN | CUMPLE PARCIALMENTE | NO CUMPLE | NO VERIFICADO | EXCLUIDO DEL ALCANCE |
|---|---:|---:|---:|---:|---:|---:|
| 29 RF históricos medidos contra v2 | 22 | 2 | 1 | 0 | 0 | 4 |
| 57 criterios de aceptación v2 | 50 | 5 | 2 | 0 | 0 | 0 |

**Cumplimiento estricto:** 50/57 criterios (**87,7 %**); 22/25 RF vigentes (**88,0 %**). **Incluyendo los que cumplen con limitación, sin contar parciales:** 55/57 criterios (**96,5 %**) y 24/25 RF (**96,0 %**). Los cinco criterios con limitación corresponden a los dos libros provisionales (20.1–2) y al cruce sobre sus registros (22.1–3). Los dos parciales corresponden a RF-03 (03.1–2).

### Dictamen técnico independiente

El verificador recalculó las dos huellas del candidato y comprobó árboles, padres e índices; cotejó literalmente los 29 RF y los 57 criterios con el plan. Verificó los cinco SHA-256 de descargas, los importes y el inventario de los CSV, y recontó los resultados de [pruebas conservados](evidencia-validacion-v2/pruebas.txt). No volvió a ejecutar Chrome, MySQL ni las suites. Aceptó la evidencia del circuito local y recomendó **no publicar**. Su objeción a calificar RF-03 como cumplido se incorporó a la matriz y a ambos indicadores: el 403 observado tras cambiar de rol no demuestra que la navegación ni todas las concesiones se actualicen de inmediato. Solo se corrigió la evaluación, no el producto.

## Outcome 1 — Qué se comprometió

| Repositorio · rama | Padre autorizado | Commit local T7 | Árbol Git comprobado |
|---|---|---|---|
| Backend · `develop` | `77bfce273118c1d9609d926515cc309e4eb6b2f8` | `cb6ee6e50f6be761fd5953cc535fc4d9f2a097e3` | `ba93ed9796bb586f1e4adab471b56c5c20bd1921` |
| Frontend · `Develop` | `9fe699faa21dd14c5b635f122e468fc7cafb2b1d` | `cfe5a2fcafa81853130ec818596167e3aa5cc6ae` | `152a276f9918b4673121719be60e49a0ca48fba9` |

Se reconstruyó cada candidato en un índice temporal desde su padre usando solo el [inventario aprobado](../odd/tasks/sigem-v2-t7.md#candidate-inventory). Las huellas de rutas, modos y contenidos coincidieron: backend **25 rutas**, `f1554bf272bd57e9469823d1179000e4a42050acbf88ffabac72e1b0f1579685`; frontend **11**, `a513575df1abef4f39a2a78cd1ec6f67c3fa575109a5578a47583e8a258e9274`. La huella backend excluye su propia bitácora según la convención aprobada; el árbol Git y el cotejo de blobs **sí la incluyen**. Se verificaron ambos candidatos antes del primer commit, se inspeccionaron inventario y evidencias sintéticas, y después de los commits se comprobó árbol y padre. No se incluyeron el DDL original, credenciales, `.env`, temporales ni archivos locales ajenos.

Los índices quedaron vacíos. Ambos HEAD conservan los commits anteriores. El frontend no tiene cambios locales de C2; en backend quedan el informe, sus anexos y sus evidencias **sin comprometer**, además de los archivos locales preexistentes excluidos. No se consultaron referencias remotas: la comparación de ramas usa exclusivamente el estado Git local.

## Outcome 2 — Cómo se evaluó el alcance

Se usó la [línea base aprobada](../../SIGEM-Pyme_Alcance_V2_Evaluacion_y_Plan.md), §§2–6 y paquetes K0–K16, junto con el [levantamiento funcional](../../SIGEM-Pyme_Levantamiento_Funcional.md), la [evaluación histórica](../../SIGEM-Pyme_Evaluacion_Cumplimiento_y_Brechas.md), las bitácoras ODD T1–T7 y las revisiones comprometidas. Para los originales académicos se usa la transcripción y el cotejo documentados por la línea base; no se afirma una nueva revisión de las últimas versiones de HU, CU ni Excel. No se modificaron esos documentos. Las 82 fichas y los 139 criterios retrospectivos no sustituyen los 57 criterios v2. El 42–44 % del plan corresponde a **otro corte y otra métrica**.

Los cuatro RF excluidos (16, 17, 24 y 25) se conservan en la matriz, sin asignarles puntaje ni crearles criterios. Los 57 criterios vigentes son el denominador del indicador estricto: solo se cuentan los clasificados **CUMPLE**. La cobertura que admite limitaciones se muestra por separado. Las restricciones del perfil tributario no desaparecen por haber completado T5 y T7.

## Outcome 3 — Seis recorridos integrados

Se extrajeron ambos commits mediante `git archive` y se usaron dependencias ya instaladas y una instancia MySQL nueva, accesible solo por loopback. El fixture recreó las tablas y cuatro vistas del DDL empresarial **sin importar registros**, adaptó el definidor de vistas al usuario local, aplicó 001→004 y cargó solo roles/permisos y datos sintéticos de dos empresas. Se generaron claves efímeras; no se cargó `.env`. Chrome `160.0.8195.19` usó un perfil temporal, la SPA compilada y la API real.

**Qué se hizo en la interfaz y qué se hizo por API:** el inicio de sesión, la navegación por módulos, la visualización del panel y las cuatro descargas CSV se ejercitaron en Chrome; los CSV se descargaron pulsando los controles de la aplicación. Las operaciones de negocio y las cargas multipart se ejecutaron sobre la API desde el navegador, no rellenando todos los formularios. Las comprobaciones de persistencia se hicieron con SQL por separado. No se pretende certificar cada interacción visual ni simular SII, un banco o una impresora.

| Escenario | Operación y contraste independiente | Resultado observado |
|---|---|---|
| **E1. Administración y seguridad** | Login desde el formulario. Consulta de roles y alta de trabajadores. La misma sesión de prueba tenía acceso a documentos, perdió el acceso al pasar de `CONTADOR` a `VENTAS` y dejó de poder consultar el panel tras desactivar la cuenta. Configuración de A distinta de B; consulta de `CAMBIAR_ROL` en bitácora. | **200 → 403 → 401** según la operación. Los cinco perfiles leídos fueron ADMIN, ADMINISTRATIVO, BODEGA, VENTAS y CONTADOR. El cambio probado es del **rol del trabajador**; no prueba revocación instantánea de cualquier permiso de un rol sin cambiar su ID. |
| **E2. Abastecimiento** | Alta de proveedor y producto controlado por lote. Compra directa pendiente de 4 kg a 50 netos; verificación SQL de existencias y lote. Consulta y liquidación completa de la obligación. La otra empresa no listó el proveedor. | Total **238,00**; saldo **238 → 0**, existencias **4,000 kg**. La huella de stock, lotes y kardex fue idéntica antes y después del pago. |
| **E3. Consumidor final** | Tres ventas de 0,5 kg a 251: efectivo, tarjeta y transferencia. Se cotejaron stock, lote, salidas de inventario, auditorías, ausencia de CxC y referencia externa en `venta`. | Total comercial **126** por venta. Efectivo: **+4**, cobro **130**, recibido **200**, vuelto **70**. Tarjeta y transferencia: **126**, sin ajuste ni vuelto. Saldo **2,500 kg**, tres salidas, tres auditorías, cero CxC; referencia en una venta y `NULL` en las otras dos. |
| **E4. Inventario** | Mínimo 3 kg. La venta deja stock bajo; una compra de 2 kg resuelve la alerta. Conteo autorizado de 4,5 a 4 kg con motivo comprobado en kardex. Se simula el paso del tiempo en el fixture dando fecha anterior a un lote con saldo e incorporando otro agotado. | Ajuste **−0,500 kg**; con plazo de siete días aparecen el lote vencido y el próximo; con cero días solo el vencido. El lote agotado no aparece. No se admitió una compra de mercadería vencida para producir el fixture. |
| **E5. Documentación** | Contador, 4 XML tipo 33, reimportación idéntica y conflicto de contenido con la misma identidad. Consulta de detalle, descarga del [XML original](evidencia-validacion-v2/original.xml) y comparación byte por byte. CSV de compras y ventas; cruce de coincidencias, diferencias y ambos tipos de faltante. | Cuatro documentos persistidos. [CSV tributario](evidencia-validacion-v2/tributario-2026-12.csv): **6 identidades + 1 aviso**. Folio 8101 aporta un solo total de **125,50**; para 8102 no hay total común. Huella invariable de diez tablas comerciales antes y después de la importación, consulta y exportación. Perfil **académico provisional**, no formato oficial certificado. |
| **E6. Panel y reportes** | Se añadió una venta histórica sintética de 10,50 sin evidencia de cobro. Se consultaron período activo y vacío, se contrastaron ventas/compras con sus cabeceras y margen con las cantidades, precios, descuentos y costos de las líneas. Lectura de los CSV físicos; acceso de `VENTAS` al reporte de compras denegado. | Panel: ventas **388,50**, compras **357,00**, margen mostrado **302** (301,50 redondeado al peso, no ventas menos compras). Descargas: [4 ventas](evidencia-validacion-v2/ventas-2026-12-15-2026-12-15.csv), [2 compras](evidencia-validacion-v2/compras-2026-12-15-2026-12-15.csv), [1 producto](evidencia-validacion-v2/inventario.csv). La venta anterior conserva ajuste y cobro vacíos; inventario **4,000 kg**. Cuatro exportaciones con actor y empresa, incluida la tributaria. |

## Outcome 4 — Regresión y seguridad transversal

| Comprobación desde los commits | Resultado nuevo |
|---|---|
| Backend `node --test` con las integraciones MySQL habilitadas | **124/124**, 0 fallos, 0 omitidas, 0 canceladas. Sin diferencia frente a T7. |
| Frontend `npm test -- --run` | **29/29**, 11 archivos. Sin diferencia frente a T7. |
| `npm run typecheck` y build de producción | Ambos con salida **0**. Paquete JS principal **871,97 kB** minificado, **258,98 kB** gzip; advertencia por superar 500 kB, no fallo de compilación. |

Las pruebas automatizadas incluyen rollback de operaciones financieras y de inventario, fallos de auditoría, repetición y concurrencia donde el contrato lo requiere. No implican idempotencia universal del POS ni equivalen a una prueba de carga. El anexo técnico distingue rutas según permiso, vigencia de cuenta, ámbito empresarial y operación; identifica consultas históricas autorizadas frente a escrituras. No se ejecutaron pruebas ofensivas. La primera preparación de Chrome no dispuso del API WebSocket de Node 20 por defecto; se activó el soporte local en el runner temporal. No fue un fallo del producto ni se modificaron sus dependencias.

## Outcome 5 — Antes de cualquier publicación

**No hay autorización ni prueba de preparación remota.** El [anexo técnico](validacion-integral-v2-tecnica.md) especifica prerrequisitos de DDL, secuencia 001→004, comprobaciones sobre correos/índices y datos históricos, configuración, identidad/TLS, contratos que cambian para consumidores y un ensayo de respaldo/restauración. Los resultados locales **no** acreditan certificados, rutas, datos, permisos ni recuperación de Railway. No se accedió a Railway ni al SII, no se hicieron migraciones remotas y no se tocaron QA ni `main`.

La evaluación siguió **ODD**, no SDD. RDD estaba desactivado en ambos repositorios; **no hay receipt nativo**. C2 es documentación y verificación local, no un cambio del producto, ni una autorización para corregir hallazgos o iniciar la publicación.

### Hallazgos y siguiente decisión

La gravedad indica la decisión que puede afectar un hallazgo, no puntos para el porcentaje. Un requisito de despliegue sin evidencia es una **condición de salida**, no una vulnerabilidad demostrada.

| Clasificación | Alcance, evidencia e impacto | Acción propuesta (no ejecutada) |
|---|---|---|
| **Limitación funcional conocida** | RF-20/22; CA 20.1–2 y 22.1–3. Los CSV reales descargados aquí se elaboran con un **perfil de entrada sintético**. Importar y conciliar localmente no demuestra compatibilidad con archivos entregados por el SII. | Obtener por vía autorizada ejemplos desidentificados de compras y ventas; contrastarlos con `docs/perfil-rcv-provisional.md`, `src/modules/documentos/perfil-rcv.js` y las pruebas T5. No consultar el SII ni prometer homologación. |
| **MEDIUM** | RF-03; CA 03.1–2. El rol/cuenta se vuelve a leer; el menú conserva el perfil del login y parte de las rutas conserva concesiones de rol hasta 60 s. E1 demuestra revocación al **reasignar rol** y bloqueo de cuenta; no prueba la eliminación inmediata de toda concesión del mismo rol. | Acordar vigencia exigida para cambios administrativos; si debe ser inmediata en todas las rutas, autorizar trabajo separado en `permission.middleware.js`, `AuthContext.tsx` y sus pruebas. |
| **MEDIUM** | RF-02/06/10/12/15; compatibilidad. Identidades duplicadas, stock distribuido y consumidores del flujo anterior pueden impedir la migración o la operación. No se inspeccionaron datos reales. Reintentar un POS sin conocer el resultado no tiene las garantías del UUID de compra. | Revisar duplicados, existencias y consumidores en copia autorizada, antes de migraciones 003/004; contrastar `docs/ajuste-inventario.md`, `docs/ventas-pos.md` y los contratos del anexo. |
| **HIGH · riesgo de despliegue, no defecto local acreditado** | Sin CA funcional propio. No hay prueba de restauración completa, definidores de vistas, certificados ni TLS de la configuración remota. Pérdida de datos o conexión no protegida serían consecuencias, **no hechos observados**. | No desplegar hasta documentar respaldo restaurable y transporte autenticado en el modo real; revisar `database/migrations/`, `src/config/database.js` y configuración del operador. |
| **LOW** | Sin CA funcional propio. El paquete principal de frontend excede el umbral de advertencia; afecta potencialmente la carga inicial, no la corrección de los totales. | Medir tiempos con un perfil representativo antes de decidir división de módulos en el frontend. |

No se acreditó un hallazgo local de gravedad **BLOCKER** o **CRITICAL** en las verificaciones realizadas. Siguiente decisión del responsable: aceptar el informe y priorizar los hallazgos. **No** autoriza publicación, correcciones ni actualización académica.
