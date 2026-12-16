# C3.1 · Inventario de diagramas

## Edición definitiva aprobada · trece láminas

El [índice de entrega](README.md) enumera **7 casos de uso, 3 actividades, 1 secuencia, 1 vista de componentes y 1 despliegue**. Cada fila enlaza los editables, el SVG, el PDF vectorial individual y el PNG de 3000 × 2000. [PDF consolidado](04_Diagramas_C3.1.pdf) · [Edición anterior de doce páginas](historico/04_Diagramas_C3.1_12-laminas.pdf).

| Láminas | Cambio respecto de la edición anterior |
|---|---|
| 01–03, 06–09 | Solo el total de páginas en el pie. Misma representación funcional, composición y fuentes. |
| 04 | Stock único por producto en el negocio; la bodega y el lote son detalles de almacenamiento. |
| 05 | Un solo registro de venta al contado a consumidor final (RF-14 y RF-15); RF-18 extiende el caso base. |
| 10 | Importar y conciliar tienen inicio y fin propios. La consulta no continúa automáticamente la importación. |
| 11 | Activaciones, llamadas síncronas, respuestas y alternativas transaccionales de la venta. |
| 12 | Componentes e interfaces lógicas sin confundirlos con servicios de alojamiento. |
| 13 | Nueva vista de despliegue objetivo. Los nodos y sus comunicaciones son previstos, no acreditados en remoto. |

## Recuperación histórica de las doce definiciones

**Registro histórico de la revisión visual.** Ambas muestras fueron aprobadas. Para consultar la serie vigente, use el [índice de la edición C3.1](README.md).

**Se recuperaron las doce definiciones del rediseño.** Su referencia visual es el PDF académico de doce páginas, no el PDF de ocho páginas entregado en C3. Solo se han reconstruido **UML-01 y UML-08** para revisión. Ninguna muestra sustituye un original.

| Muestra | Versión vectorial | Vista PNG (3000 × 2000) | Decisión visual propuesta |
|---|---|---|---|
| 01 · Vista general del sistema | [SVG](muestras/UML-01-vista-general.svg) | [PNG](muestras/UML-01-vista-general.png) | Conservar los seis actores y las seis franjas del original. El título de cada franja nombra el área; el óvalo expresa un objetivo del actor. Las referencias RF delimitan el área completa, no el óvalo. |
| 08 · Actividad · Compra directa | [SVG](muestras/UML-08-compra-directa.svg) | [PNG](muestras/UML-08-compra-directa.png) | Conservar la secuencia de seis hitos y la banda de excepciones. Separar puesto administrativo, API y persistencia; mostrar qué ocurre si la confirmación se repite o cambia su contenido. |

## Qué originales se encontraron

- **Referencia principal:** `~/Documents/AIEP/Octavo Semestre/Proyecto de Especialidad/Documentacion /04_Diagramas_v2_redisenados.pdf` (el espacio antes de la última barra forma parte del nombre). Doce páginas horizontales de 1200 × 800; SHA-256 recalculado: `27eca0f5f1dd98363bbb6d613bfb0ade2235427b2347100b46ff5c38bc609b10`. Coincide con el [inventario previo](../inventario-documental-v2.md). Es la coincidencia por **contenido y huella** del nombre buscado, sin `SIGEM_` en el nombre real.
- **Fuentes relacionadas, no equivalentes:** bajo esa misma carpeta, `UML/UML-01` a `UML/UML-07`, en `.puml`, `.dot`, `.svg` y `.png`: **28 archivos** de la edición `04_Diagramas_v2.pdf` de siete grupos. Sirven para contrastar nombres y contenido, no para recuperar fielmente la composición de doce láminas. Por ejemplo, difiere la asociación del actor al ingreso de mercadería en UML-03.
- **Entrega C3 conservada:** [PDF de ocho páginas](../academia-v2/04_Diagramas_v2.pdf), SHA-256 `e55ae697f0ab404a32869833b81df6652fdc47905a41129294776fe1aa9c92f0`. La bitácora [C3, L4](../../odd/tasks/sigem-v2-c3.md) y Engram `#5945` documentan la elección anterior de siete diagramas con fuentes más una vista de arquitectura. **UML-08 no es el mismo diagrama en ambas ediciones.**
- **Faltante:** no se localizó un Draw.io, generador ni juego PlantUML que reproduzca exactamente el PDF de doce páginas en los repositorios locales, sus historiales accesibles y los directorios académicos e históricos consultados. Tampoco se identificó un modelo Draw.io incrustado en el PDF recuperado. La búsqueda no demuestra que nunca existiera. **Propuesta pendiente de aprobación:** usar las doce páginas recuperadas como patrón y construir nuevos maestros editables, identificándolos como reconstrucciones C3.1, no como fuentes originales.

## Las doce láminas originales

| ID | Tipo y título del original | Contenido recuperado |
|---|---|---|
| UML-01 | Casos de uso · **Vista general del sistema** | Seis actores frente al límite SIGEM-Pyme; seis áreas llevan a UML-02–07 y distribuyen los 25 RF vigentes. |
| UML-02 | Casos de uso · **Seguridad y administración** | Trabajador y administrador: iniciar/cerrar sesión, administrar trabajadores, controlar permisos y consultar auditoría. RF-01–04. |
| UML-03 | Casos de uso · **Compras y proveedores** | Administrativo: gestionar proveedores, registrar compra directa, ingresar mercadería y registrar pago. RF-05–08. |
| UML-04 | Casos de uso · **Inventario y existencias** | Encargado de inventario: gestionar productos, consultar stock y kardex, ajustar existencias y consultar alertas. RF-09–13. |
| UML-05 | Casos de uso · **Ventas a consumidor final** | Vendedor: vender sin identificar cliente, registrar venta inmediata y asociar referencia externa. RF-14, 15 y 18. |
| UML-06 | Casos de uso · **Documentación tributaria** | Contador: importar XML y RCV, validar archivos, conciliar documentos, consultar/descargar DTE y exportar CSV. RF-19–23 y 26. |
| UML-07 | Casos de uso · **Panel, reportes y configuración** | Administrador: consultar indicadores, exportar reportes y configurar el negocio. RF-27–29. |
| UML-08 | Actividad · **Compra directa** | Identificar proveedor → ingresar productos → confirmar compra → guardar compra → aumentar stock → registrar estado de pago. Excepciones: operación inválida, fallo de escritura y duplicación. |
| UML-09 | Actividad · **Venta inmediata** | Seleccionar productos → calcular total → registrar medio de pago → validar existencias → confirmar venta → mostrar resultado. Sin descuento parcial por falta de stock. |
| UML-10 | Actividad · **Importación y conciliación** | Seleccionar XML/CSV → validar formato → comprobar duplicados → guardar → comparar con RCV → mostrar diferencias. Los inválidos o duplicados no se incorporan como válidos. |
| UML-11 | Secuencia · **Registro transaccional de venta** | Vendedor, frontend POS, API de ventas y MySQL: confirmar carrito, enviar venta, bloquear saldo, escribir venta/stock/kardex, auditar, confirmar y devolver el resultado. |
| UML-12 | Componentes · **Arquitectura de componentes** | Frontend React, API Express y MySQL; interfaces HTTP y SQL. La nota histórica sobre escrituras pendientes no representa el estado actual; la futura edición deberá distinguir lo validado localmente de lo previsto en remoto. |

## Qué se conservó y qué cambió en las muestras

Se mantuvieron la proporción 3:2, la banda azul marino `#102A43`, la clave UML en el encabezado y la numeración del pie. El fondo blanco y los acentos turquesa sustituyen la variedad de pasteles sin cambiar el orden de lectura. En UML-01 las asociaciones no conceden permisos exclusivos; la extensión apunta **hacia la venta base** y la inclusión **hacia la validación obligatoria**. En UML-08 un UUID repetido con el mismo contenido no duplica la recepción; el mismo UUID con otro contenido produce conflicto. El estado inicial de pago no equivale a ejecutar un pago posterior al proveedor.

**Contraste funcional:** [cierre C3](../cierre-documental-v2.md), [permisos vigentes](../permisos-vigentes.md), [contrato local](../contrato-api-v2.md), [compra directa](../compra-directa.md) y [servicio transaccional](../../src/modules/compras/compra-directa.service.js). El corte conserva **25 RF vigentes y 57 CA**: RF-03 cumple, incluidos permisos mixtos y vigencia en la siguiente petición protegida; RF-20 y RF-22 mantienen la limitación del perfil RCV provisional y su conciliación. RF-16, RF-17, RF-24 y RF-25 siguen excluidos. No se dibujó una conexión con el SII ni se atribuye certificación a Railway.

**Estado de aprobación:** primero se aprobaron las dos muestras históricas y después el responsable académico aprobó expresamente las trece láminas definitivas. Los diagramas y sus fuentes no se modificaron durante el cierre.

**Trazabilidad del cierre:** el [archivo de metadatos del candidato](historico/metadatos-candidato-aprobado.zip) conserva el manifiesto revisado y las cuatro guías tal como estaban al otorgarse la aprobación. Los demás archivos del candidato permanecen en sus rutas originales, con las mismas huellas. El [manifiesto del cierre](SHA256SUMS.txt) identifica también la aprobación y la [copia de referencia de los casos de uso](referencias/03_Casos_C3.1.docx).
