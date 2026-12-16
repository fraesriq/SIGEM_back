# C3.1 — Corrección de diagramas académicos
Intervención exclusivamente documental. Bases: backend `develop@1f797e7`, frontend `Develop@e119052`. La aprobación definitiva autoriza un único commit local de cierre en `develop`; no autoriza publicación ni servicios remotos.
Primera entrega: inventario y dos muestras. Solo una aprobación visual expresa abre la etapa final. Verificación: fuentes y huellas, lectura del dibujo renderizado y contraste con C3/código comprometido.

## Specs
S1 — «Recupera la definición anterior de los 12 diagramas». Distinguir referencia visual, fuente editable auténtica, variante histórica y reconstrucción propuesta.
S2 — «Genera una muestra visual del diagrama general de casos de uso» y «una muestra visual de un diagrama de actividad». Respetar los actores gráficos, la notación UML, el diseño recuperado, el fondo blanco y la paleta azul marino/turquesa.
S3 — «Detén la ejecución y espera mi aprobación visual.» Después, no antes: PDF vectorial, 12 SVG/PNG, fuentes Draw.io y PlantUML, índice, matriz y referencias, conservando los originales.
S4 — UML-04 y UML-05: «Representar el stock único por negocio definido en el alcance v2.» «Integrar RF-14 y RF-15 en el caso de uso principal de registro de venta inmediata a consumidor final.» RF-18 extiende opcionalmente el caso base.
S5 — UML-10 y UML-11: «Representar importación y conciliación como operaciones independientes.» «Incorporar barras de activación.» Diferenciar llamadas, respuestas y alternativas; preservar controles, transacciones y limitaciones.
S6 — UML-12 y UML-13: «No confundir componentes lógicos con nodos de infraestructura.» Despliegue objetivo exactamente según L7, sin verificar servicios remotos.
S7 — «No modificar los diagramas restantes salvo numeración y referencias necesarias.» PDF vectorial y PNG por lámina, consolidado, fuentes, inventario y referencias. «Verificar visualmente las trece láminas.» «Esperar mi aprobación visual antes de cerrar C3.1.»
S8 — «Realizar staging selectivo exclusivamente de los archivos correspondientes a C3.1.» «Crear el commit local en develop del backend, respetando las convenciones del repositorio.» Verificar el candidato antes del cierre y el árbol comprometido antes de entregar el identificador.

## Tasks
- T1 / S1 — completo: identificadas las doce láminas en el PDF recuperado por huella; 28 materiales de otra edición. No se localizó un maestro editable exacto.
- T2 / S2 — completo: UML-01 y UML-08 en SVG y PNG de 3000 × 2000; inspección visual y contraste con el código de compra y la línea base C3.
- T3 / S3 — completada: doce láminas, PDF vectorial, SVG/PNG y fuentes Draw.io/PlantUML, índice, trazabilidad y referencias. Exportación nativa comprobada para 12/12. Originales y muestras preservados, sin commits.
- T4 / S4–S7 — entrega técnica verificada y trece láminas aprobadas visualmente por el usuario. Dos unidades documentales en paralelo (10–11 y 12–13); 04–05 e integración inline.
- T5 / S8 — cierre inline en una unidad documental: candidato, fuentes, referencias, históricos y expediente. La identidad de entrega es el commit que incorpora esta bitácora en `develop`.

## Log
L1 — Solicitud original:

> # SIGEM-Pyme v2.0 — C3.1 Corrección de diagramas académicos
>
> He revisado el archivo docs/academia-v2/04_Diagramas_v2.pdf y rechazo su diseño y nivel de detalle.
>
> Los diagramas entregados no respetan la definición visual y estructural acordada anteriormente.
>
> Autorizo una intervención exclusivamente documental denominada C3.1.
>
> ## 1. Recuperar el diseño anterior
>
> Busca en los repositorios, directorios académicos, archivos históricos y memoria de Engram los diagramas previamente definidos.
>
> Busca especialmente:
>
> - 04_SIGEM_Diagramas_v2_redisenados.pdf.
> - Archivos Draw.io.
> - Fuentes PlantUML.
> - Archivos SVG y PNG.
> - Documentación de las decisiones visuales anteriores.
>
> No reemplazar el diseño aprobado por una interpretación simplificada.
>
> Si encuentras las fuentes originales, reutilízalas y actualiza únicamente las diferencias funcionales necesarias para representar SIGEM-Pyme v2.0.
>
> ## 2. Inventario obligatorio
>
> Recupera la definición anterior de los 12 diagramas:
>
> - 7 diagramas de casos de uso.
> - 3 diagramas de actividad.
> - 1 diagrama de secuencia.
> - 1 diagrama de componentes.
>
> Identifica los nombres y contenidos originales antes de reconstruirlos.
>
> Si no encuentras alguno, informa el faltante y presenta una propuesta para aprobación.
>
> ## 3. Estándar visual obligatorio
>
> Compórtate como un diseñador gráfico y diseñador de interfaces web especializado en documentación de arquitectura de software.
>
> Aplica una estética profesional, moderna y académica.
>
> Características:
>
> - Diseño visual inspirado en Draw.io y Figma.
> - Fondo blanco.
> - Paleta consistente de azul marino y turquesa.
> - Tipografía moderna y legible.
> - Actores UML representados gráficamente.
> - Composición preferentemente horizontal.
> - Jerarquía visual clara.
> - Distribución equilibrada.
> - Espaciado uniforme.
> - Conectores ordenados.
> - Ausencia de cruces innecesarios.
> - Límites del sistema claramente identificados.
> - Títulos y numeración consistentes.
>
> No utilizar simples etiquetas de texto como sustituto de los actores gráficos.
>
> No generar diagramas que parezcan listas de funcionalidades dentro de óvalos.
>
> ## 4. Rigor UML
>
> Utiliza correctamente la notación UML 2.x.
>
> Para los casos de uso:
>
> - Nombres de acciones expresados mediante verbos.
> - Actores correctamente asociados.
> - Relaciones include cuando el comportamiento sea obligatorio y reutilizado.
> - Relaciones extend cuando exista comportamiento opcional o condicionado.
> - Generalizaciones únicamente cuando correspondan.
> - Separación entre módulos y casos de uso reales.
> - Trazabilidad con los RF vigentes.
>
> Para los diagramas de actividad:
>
> - Inicio y término.
> - Actividades.
> - Decisiones y condiciones.
> - Flujos alternativos.
> - Carriles de responsabilidad cuando corresponda.
>
> Para el diagrama de secuencia:
>
> - Participantes.
> - Líneas de vida.
> - Mensajes.
> - Respuestas.
> - Fragmentos alternativos cuando corresponda.
>
> Para el diagrama de componentes:
>
> - Componentes reales del frontend.
> - Componentes reales del backend.
> - Interfaces.
> - Dependencias.
> - Autenticación y autorización.
> - Persistencia MySQL.
> - Separación entre arquitectura local validada y arquitectura remota prevista.
>
> No agregar relaciones UML únicamente con fines decorativos.
>
> ## 5. Fidelidad funcional
>
> Contrasta los diagramas con el código comprometido y la documentación definitiva de C3.
>
> Mantener:
>
> - Los 25 RF vigentes.
> - Los 57 criterios de aceptación.
> - Las cuatro exclusiones.
> - El comportamiento acreditado de RF-03.
> - Las limitaciones de RF-20 y RF-22.
>
> No representar funcionalidades inexistentes.
> No representar conexiones operativas con el SII.
> No representar Railway como ambiente certificado.
>
> ## 6. Aprobación visual previa
>
> Antes de reconstruir los 12 diagramas:
>
> 1. Recupera los diseños anteriores.
> 2. Presenta el inventario encontrado.
> 3. Genera una muestra visual del diagrama general de casos de uso.
> 4. Genera una muestra visual de un diagrama de actividad.
> 5. Presenta ambas muestras en PNG o SVG.
> 6. Detén la ejecución y espera mi aprobación visual.
>
> No continuar con los demás diagramas hasta recibir autorización.
>
> ## 7. Entregables finales
>
> Después de la aprobación visual:
>
> - PDF consolidado vectorial de los 12 diagramas.
> - Un archivo SVG por diagrama.
> - Un archivo PNG de alta resolución por diagrama.
> - Fuentes editables Draw.io.
> - Fuentes PlantUML.
> - Índice de diagramas.
> - Matriz de trazabilidad.
> - Actualización de las referencias correspondientes en los documentos académicos.
>
> Conservar los originales y la entrega anterior de C3 como evidencia histórica.
>
> ## 8. Restricciones
>
> - Mantener Gentle-AI con ODD.
> - No utilizar SDD.
> - No modificar código de aplicación.
> - No modificar requerimientos.
> - No modificar criterios de aceptación.
> - No modificar resultados de cumplimiento.
> - No ejecutar migraciones.
> - No realizar staging ni commits.
> - No realizar push.
> - No acceder a Railway.
> - No iniciar C4.
>
> La aceptación de esta intervención requiere mi aprobación visual expresa.
>
> Comienza recuperando las fuentes anteriores y preparando las dos muestras visuales.

L2 — Referencia, inventario y muestras en `docs/academia-c3-1/inventario.md`. Revisión de PNG completos; se separó la guarda del rechazo por conflicto para que no quedara oculta. Sin cambios de aplicación, PDF C3, índice Git ni servicios. Pendiente únicamente de decisión visual para abrir T3.
L3 — Aprobación visual expresa: «siu apruebo». Se abre la entrega final en `docs/academia-c3-1/`; los originales, las muestras y la entrega C3 se conservan separados.
L4 — Comprobación editorial: 12 páginas con texto seleccionable y gráficos vectoriales, 12 PNG de 3000 × 2000 y 12 modelos PlantUML renderizados. Verificada la trazabilidad de 25 RF vigentes, 4 excluidos y 57 CA. Se revisaron las referencias de los ocho archivos Office: no citaban láminas obsoletas.
L5 — Corrección solicitada: «No sustituyas la variable HOME al ejecutar Draw.io.» El bucle pendiente sí la sustituía. Se envió SIGTERM solo a su grupo y se verificó que no quedó ningún proceso del grupo. No se inspeccionó ni se cambió el llavero. No se intentó reproducir otra vez el aviso con el procedimiento anterior.
L6 — Se conservaron y validaron las diez exportaciones anteriores (UML-01–10). Con el HOME real heredado, sin otra instancia y usando el temporal solo para la salida y el log, se probó **únicamente UML-11**: salida 0, PNG legible, sin ventana pertinente ni indicio del aviso en el registro. Solo después se lanzó UML-12; también terminó con salida 0, sin aviso observado. Se usaron permisos de observación existentes sin solicitar ni cambiar permisos. Son exportaciones de comprobación, no sustituciones de los PNG editoriales.
L7 — Solicitud de ajustes finales:

> # SIGEM-Pyme — Ajustes finales de diagramas C3.1
>
> He revisado visualmente el PDF de los doce diagramas.
>
> Se aprueba la línea gráfica actual: colores, tipografía, encabezados, pies de página, composición y estilo editorial.
>
> No rediseñar los diagramas desde cero.
>
> Realizar exclusivamente las siguientes correcciones:
>
> **UML-04 — Inventario**
> - Eliminar la interpretación de múltiples bodegas administrables.
> - Representar el stock único por negocio definido en el alcance v2.
> - Preservar la descripción técnica del almacenamiento cuando corresponda.
>
> **UML-05 — Ventas**
> - Integrar RF-14 y RF-15 en el caso de uso principal de registro de venta inmediata a consumidor final.
> - Mantener RF-18 como extensión opcional.
> - Verificar el sentido de la flecha «extend».
>
> **UML-10 — Importación y conciliación**
> - Representar importación y conciliación como operaciones independientes.
> - Incorporar sus propios puntos de inicio y finalización.
> - Preservar las validaciones, duplicados, conflictos, importación parcial de CSV y limitaciones tributarias.
>
> **UML-11 — Secuencia de venta**
> - Incorporar barras de activación.
> - Diferenciar mensajes síncronos y respuestas.
> - Mejorar el fragmento combinado alt.
> - Preservar la lógica acreditada de transacción, bloqueo, auditoría, commit y rollback.
>
> **UML-12 — Componentes**
> - Mantener la vista lógica de componentes.
> - Utilizar notación UML apropiada.
> - No confundir componentes lógicos con nodos de infraestructura.
>
> **UML-13 — Nuevo diagrama de despliegue**
>
> Incorporar un diagrama UML de despliegue que represente la arquitectura objetivo autorizada:
>
> - Usuario mediante navegador web.
> - Cloudflare Pages: SIGEM_front, React y Vite.
> - Railway: SIGEM_back, Node.js y Express.
> - Railway: MySQL, servicio SIGEM y volumen persistente.
> - Ambiente inicial Railway dev.
> - Comunicación HTTPS entre navegador y API.
> - Comunicación SQL mediante red privada de Railway.
> - Sin conexión directa del frontend a MySQL.
> - Sin integración con el SII.
> - Identificar expresamente la topología como prevista y pendiente de validación remota.
>
> **Reglas de presentación**
>
> - Conservar el diseño editorial aprobado.
> - Mantener las fuentes editables Draw.io.
> - Generar PDF vectorial y PNG de cada diagrama.
> - Actualizar numeración, referencias cruzadas e inventario documental.
> - Revisar los documentos académicos que incorporen los diagramas modificados.
> - No modificar los diagramas restantes salvo numeración y referencias necesarias.
>
> **Reglas de ejecución**
>
> - Mantener ODD.
> - No sustituir HOME al ejecutar Draw.io.
> - No ejecutar instancias concurrentes.
> - Reutilizar exportaciones válidas.
> - Verificar visualmente las trece láminas.
> - Contrastar el contenido con los RF, código y arquitectura aprobada.
> - No modificar el producto ni la base de datos.
> - No acceder a Railway ni Cloudflare.
> - No realizar staging, commits, push ni despliegues.
>
> Entregar el PDF consolidado, los editables, el inventario actualizado y el resultado de la verificación independiente.
>
> Esperar mi aprobación visual antes de cerrar C3.1.

L8 — Entrega de trece láminas. Verificación independiente favorable de S1–S7 en lo documental, 13/13 páginas y correspondencia con los PDF individuales. Identificadas las revisiones finales del PDF, el editable UML-13 y los demás archivos mediante `docs/academia-c3-1/SHA256SUMS.txt`. La edición espera aprobación visual expresa; no se cierra C3.1.

L9 — Aprobación definitiva y alcance del cierre:

> # SIGEM-Pyme v2.0 — Aprobación definitiva de C3.1
>
> Autorizo expresamente el cierre documental de C3.1.
>
> He revisado visualmente las 13 láminas del PDF consolidado y apruebo su diseño gráfico, composición, contenido funcional y representación de la arquitectura objetivo.
>
> Ejecutar el cierre bajo ODD:
>
> 1. Verificar las huellas SHA-256 del candidato aprobado.
> 2. Confirmar la integridad de los 13 diagramas y sus fuentes editables.
> 3. Verificar que los documentos académicos referencien la versión definitiva de los diagramas.
> 4. Actualizar el expediente de cierre, inventario documental y referencias correspondientes.
> 5. Preservar las versiones históricas y su trazabilidad.
> 6. Realizar staging selectivo exclusivamente de los archivos correspondientes a C3.1.
> 7. Crear el commit local en develop del backend, respetando las convenciones del repositorio.
> 8. Verificar el árbol comprometido y entregar el identificador del commit.
>
> Mantener los resultados acreditados:
>
> - 23/25 RF con cumplimiento estricto: 92 %.
> - 52/57 criterios con cumplimiento estricto: 91,23 %.
> - 167 pruebas aprobadas.
> - 13 diagramas aprobados.
> - Limitaciones tributarias previamente documentadas.
>
> No modificar código funcional, base de datos ni migraciones.
>
> No acceder a Railway, Cloudflare ni SII.
>
> No realizar push ni despliegues.
>
> No iniciar C4.1 hasta recibir autorización expresa.
>
> Entregar el dictamen final de C3.1 y esperar instrucciones.

L10 — Las 76 entradas del manifiesto presentado para aprobación coincidieron antes de actualizar las guías. No se tocaron las láminas. Se conservó el manifiesto y la redacción anterior de las guías en el archivo histórico de metadatos. La copia académica de casos enlaza al PDF aprobado sin cambiar los casos ni los criterios.
