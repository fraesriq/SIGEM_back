# C3 — Cierre documental y académico de SIGEM-Pyme v2.0

**C3.1 cerrada documentalmente:** el responsable académico aprobó las trece láminas definitivas. Para citarlas o editarlas, use el [índice de la edición aprobada](academia-c3-1/README.md), el [dictamen y expediente de cierre](academia-c3-1/verificacion.md) y la [guía de referencias académicas](academia-c3-1/referencias/README.md). La descripción, los archivos y las huellas de la entrega histórica C3 se conservan a continuación.

**Objeto del dictamen:** el minimarket validado en un entorno local desechable, no un sistema certificado para producción. C3 documenta las entregas T1–T7 y la corrección C2.1 aceptada. No modifica el producto, no cambia requisitos y no constituye una ejecución adicional de las pruebas funcionales.

**Dictamen final:** apto para cierre académico y técnico local. La revisión independiente y su recomprobación focalizada dieron por cumplidos S1–S6. No acredita aptitud para producción.

## Dónde empezar

| Si necesita… | Abra… |
|---|---|
| La edición académica para revisión | [Informe PEP801 Parte II](academia-v2/PEP801_Entregable_Parte_II_completo.docx), [requerimientos](academia-v2/01_Requerimientos_v2.docx), [historias](academia-v2/02_Historias_v2.docx), [casos de uso](academia-v2/03_Casos_v2.docx) y [control de cambios](academia-v2/07_Control_cambios_v2.docx). Las secciones originales de contexto y propuesta no son resultados del cierre. |
| La respuesta para cada RF y criterio | [Matriz definitiva en Excel](academia-v2/05_Trazabilidad_v2.xlsx): hojas **RF** (29), **CA** (57), **RNF** (27 textos originales, sin nuevo dictamen) y **Lectura**. Incluye paquete/entrega, implementación, evidencia, resultado, limitación o alcance y referencia técnica. |
| Planificación frente a ejecución | [Plan de trabajo](academia-v2/06_Plan_v2.xlsx). Se conservan las estimaciones probables de 351 y 168 horas-persona. La diferencia de 183 h es **entre estimaciones**, no ahorro real medido. C2.1 fue una intervención adicional sin duración real acreditada. |
| Los diagramas o su fuente | [PDF de ocho láminas](academia-v2/04_Diagramas_v2.pdf) y [fuentes y gráficos UML](academia-v2/UML/). Siete grupos de casos de uso y una vista nueva de componentes y límites de infraestructura. Se conserva el PDF anterior y la variante histórica de doce páginas en sus ubicaciones de origen. |
| Trabajar en caja, bodega o administración | [Manual de usuario](manual-usuario-v2.md). Sigue los menús del producto; no contiene capturas simuladas. |
| Integrar un cliente o entender los datos | [Contrato HTTP](contrato-api-v2.md), [arquitectura, transacciones y migraciones](arquitectura-y-datos-v2.md), [diccionario de datos comentado](academia-v2/SIGEM-Pyme%20Diccionario%20de%20datos%20y%20relaciones.docx). Las rutas de archivo histórico no se presentan como comandos activos. |
| Distinguir entregas previas y vigentes | [Inventario de fuentes antes de C3](inventario-documental-v2.md), con formato, ubicación, propósito y huella. La edición académica está en `docs/academia-v2/`; los Word, Excel y PDF originales, incluidos los entregables históricos PEP I y elección de tema, no fueron sobrescritos. |

## Resultados y denominadores

| Qué se cuenta | Estrictamente cumplidos | Con limitación | Parciales | Incluyendo limitaciones |
|---|---:|---:|---:|---:|
| 25 RF vigentes, de 29 históricos | **23/25 (92,00 %)** | 2/25 | 0 | 25/25 (100 %) |
| 57 criterios vigentes | **52/57 (91,23 %)** | 5/57 | 0 | 57/57 (100 %) |

**RF-03 cumple**, incluidos 03.1 y 03.2. RF-20 y RF-22 cumplen con limitación (20.1–20.2 y 22.1–22.3). RF-16, RF-17, RF-24 y RF-25 están **excluidos**, no incumplidos. Los 14 casos técnicos de autorización no son nuevos criterios académicos.

Se reutiliza la evidencia aceptada: **126/126 backend + 41/41 frontend = 167 pruebas automatizadas aprobadas**, seis escenarios integrales, typecheck y build correctos. El [informe C2](validacion-integral-v2.md) y sus [resultados por criterio](validacion-integral-v2-trazabilidad.md) corresponden al corte anterior. El [dictamen C2.1](validacion-c2-1.md) y la [cronología de MySQL, Chrome y dos procesos de API](evidencia-c2-1/resultado.json) acreditan la corrección de seguridad y la regresión, incluida la conservación del historial de compras ante una denegación secundaria de inventario.

## Qué no acredita esta entrega

| Categoría | Límite y consecuencia |
|---|---|
| Funcional y tributaria | El perfil CSV RCV es académico y provisional; no se acredita compatibilidad con exportaciones reales del SII. Los documentos individuales evaluados son facturas tipo 33. La conciliación compara el **total declarado**, no concilia neto, exento e IVA por separado ni resuelve diferencias automáticamente. La exportación informa datos y diferencias; no acredita compatibilidad con software contable específico. |
| Técnica | La interfaz no recibe cambios de permisos en tiempo real mientras permanece inactiva. El servidor aplica las concesiones vigentes en la siguiente solicitud protegida por permiso; la interfaz actualiza el perfil con eventos de sesión y navegación. Persiste el aviso no bloqueante del paquete frontend (875,69 kB antes de gzip). |
| Metodológica y académica | Las pruebas usan datos sintéticos y un entorno local. No certifican rendimientos de producción, impactos de negocio, cumplimiento universal de los RNF ni horas efectivamente trabajadas. RDD estaba desactivado: no hay receipts nativos. Tampoco se atribuye al administrador una modificación de permisos globales efectuada en la base desechable. |
| Infraestructura | La preparación del entorno remoto no está verificada. No hubo acceso a Railway ni al SII, migración remota, publicación ni despliegue. |

## Custodia y siguiente etapa

| Repositorio | Rama / commit local de C2.1 | Árbol verificado |
|---|---|---|
| Backend | `develop` · `1b5b1f96902c2458ae6db51933c242ba0487fca9` | `7ce70b30d6012840fd257059924383cf4e266ec0` |
| Frontend | `Develop` · `38315e155a2a4ce34f2b218d01391c108086832e` | `838514c10aff4b20e7e10409ea583c0dbfcb9079` |

El expediente se verificó localmente; las fuentes históricas de C2 que no estaban comprometidas siguieron fuera de C2.1. Una clonación de esos commits por sí sola no contiene todo el expediente documental. Para entregar una versión reproducible habrá que decidir por separado qué evidencia C2 y documentos C3 versionar. No se preparó el índice ni se hizo commit de C3.

**Antes de C4:** autorización explícita de alcance, destino, operación y credencial/sesión; responsable del entorno, copia recuperable y procedimiento de reversión, revisión de configuración y de compatibilidad del esquema sin exponer secretos, y criterios para una prueba remota. No se realizó ninguno de esos pasos sobre un ambiente remoto.

## Comprobación de las páginas entregadas

La automatización de Word no completó la exportación. Se usó LibreOffice Writer 26.8.3 local con perfil aislado: **seis DOCX, 78 páginas renderizadas**. Se inspeccionó el conjunto y, con ampliación, las fichas cambiadas y los anexos de cierre. La lectura de los paquetes OOXML contrastó estilos, imágenes, encabezados y pies con las fuentes conservadas. Las tres copias retocadas después de la revisión independiente se volvieron a exportar. No se distribuyen PDF duplicados de los Word.

| Documento entregado | Páginas | SHA-256 del DOCX final |
|---|---:|---|
| `01_Requerimientos_v2.docx` | 7 | `4f44160c4804a31583f5b71c8a8c15b69dd68b89f05323760677874470af64c7` |
| `02_Historias_v2.docx` | 6 | `e9725cfee89a9e7222b5ae0ab98f496a20cb85397c10c2d37848c67ca1d85cc3` |
| `03_Casos_v2.docx` | 11 | `27cb2e388954e73ab5d46745d00b3890e1149fdf9454a27b6d5aee73a28c6d60` |
| `07_Control_cambios_v2.docx` | 6 | `ea215993cb35b535e95b80e4661e0493bb40bcc6f2336ec1fa2c1e0d4ad19078` |
| `PEP801_Entregable_Parte_II_completo.docx` | 22 | `df9b5632341cf8a5643c18db8d0eab7ec2035acd95f59237faf418fe5ed1e1e5` |
| `SIGEM-Pyme Diccionario de datos y relaciones.docx` | 26 | `7ae9cc5fbc21d14c53a3110fb1f16ec2fffb2668b5ac80aa2cda1459c946da88` |

En la Parte II, el logotipo y la leyenda institucional comparten espacio en la cabecera de este renderizador. Un recorte de la cabecera del original renderizado coincide píxel a píxel con el del anexo; no se rediseñó la plantilla. Las secciones de cierre quedan separadas del encabezado y son legibles. No se certifica paginación idéntica en todos los procesadores de texto. El PDF de diagramas tiene ocho láminas revisadas, con 140 rótulos cotejados y sus fuentes DOT y PlantUML correspondientes.

## Disposición independiente y archivos pendientes

La revisión comparó los dos commits con el contrato (58 métodos/rutas sin omisiones ni extras), el manual, los diagramas y los libros. Contrastó los 29 RF y los 57 criterios uno por uno. En la primera pasada solicitó precisar la estimación de 351 h, la supresión de nuevas consultas ante un mismo GET denegado y el requisito de `ADMIN` para la configuración. Se corrigió también la descripción del filtro de kardex. La recomprobación cerró todas las observaciones y confirmó las seis huellas del control visual. No se encontró una contradicción que requiriese modificar la aplicación.

**Por versionar, sin staging:** en backend, `README.md`, `docs/academia-v2/` (6 Word, 2 Excel, 1 PDF, 32 fuentes/representaciones UML), `docs/arquitectura-y-datos-v2.md`, `docs/contrato-api-v2.md`, `docs/manual-usuario-v2.md`, `docs/inventario-documental-v2.md`, este informe y `odd/tasks/sigem-v2-c3.md`. En frontend, solo `README.md`. Por separado siguen pendientes los tres informes históricos `docs/validacion-integral-v2*.md` y siete archivos de `docs/evidencia-validacion-v2/`; no se incluyen en los commits de C2.1 ni se recomienda agregar el árbol completo. Los archivos locales `.DS_Store` y `.atl/` no forman parte de la entrega.

No falta un documento académico exigido para este cierre. No se dispone de horas reales de trabajo acreditadas, medición nueva en una tienda real ni evidencia del ambiente remoto; no se sustituyeron por estimaciones o inferencias.
