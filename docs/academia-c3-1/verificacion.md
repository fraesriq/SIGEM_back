# Verificación documental · edición de trece láminas

**Objeto:** [PDF consolidado](04_Diagramas_C3.1.pdf), [trece juegos de fuentes y exportaciones](README.md) y su correspondencia con los RF y el código local. No es una prueba de la aplicación ni del despliegue. La aprobación visual corresponde al responsable académico.

| Comprobación del equipo de edición | Resultado observado |
|---|---|
| Publicación documental | 13 páginas en orden, 13 PDF individuales de una página y 13 PNG de 3000 × 2000. Se extrajo texto de cada página y se comprobó que el consolidado usa fuentes y vectores, no imágenes aplanadas. |
| Estilo y preservación | Revisión visual sobre las 13 páginas renderizadas desde el PDF. En UML-01–03 y UML-06–09, el cuerpo coincide píxel a píxel con la edición anterior y las fuentes solo difieren, cuando procede, en el total del pie. Se conservaron el PDF anterior, las muestras y los documentos Office originales. |
| Editables | 13 modelos Draw.io con objetos, etiquetas y conectores; 13 PlantUML renderizados. Se reutilizó la comprobación nativa anterior para los siete modelos que solo cambian de numeración. Se abrieron y exportaron consecutivamente los seis modelos con contenido nuevo o cambiado, usando el `HOME` real. En UML-05 se verificaron también los terminales del conector: RF-18 es el origen y el caso RF-14/RF-15 es el destino. |
| Trazabilidad y referencias | Sin cambios en las filas de los 29 RF históricos (25 vigentes, 4 excluidos) ni en los 57 CA. Se auditaron seis Word y dos Excel: no contienen referencias numeradas obsoletas que requieran sustituir documentos o imágenes. Se actualizaron el índice, el inventario y las equivalencias. |
| Alcance operativo | Contraste documental con el backend `1f797e7` y el frontend `e119052`. Sin consultas a proveedores, pruebas de producto, cambios en bases de datos, staging, commits, push ni despliegues. |

SHA-256 del PDF revisado: `c3f4ae2f9c900b016eebc34f80b3a6f1263198efd6de1750656db96d33975d0d`.

## Cierre documental definitivo · 16 de diciembre de 2026

El responsable académico declaró: «He revisado visualmente las 13 láminas del PDF consolidado y apruebo su diseño gráfico, composición, contenido funcional y representación de la arquitectura objetivo». **Se cierra C3.1**, exclusivamente en su alcance documental.

Antes de registrar el cierre se comprobó el manifiesto del candidato (`cd4735753ef641f137a1ecf7c52e731d3bfa33ce5e99163289470f87085e605f`): **76/76 entradas** coincidieron. El PDF y los 13 juegos de Draw.io, PlantUML, SVG, PNG y PDF individual conservan las huellas aprobadas. La [guía de referencias](referencias/README.md) identifica el Word que enlaza a la edición definitiva y los originales conservados. El dictamen independiente que sigue es evidencia anterior a la aprobación, no una revisión posterior de ese Word.

Se mantienen **23/25 RF estrictos (92 %), 52/57 criterios estrictos (91,23 %) y 167 pruebas aprobadas** (126 backend + 41 frontend; evidencia previa, no una nueva ejecución). RF-20 y RF-22 conservan las limitaciones del perfil CSV provisional y de la conciliación; no se acredita homologación ni integración con el SII. La aprobación de UML-13 no valida servicios remotos ni autoriza un despliegue.

## Dictamen independiente

**Apto para aprobación visual.** El verificador inspeccionó las 13 páginas y las seis exportaciones nativas de Draw.io correspondientes a los diagramas nuevos o corregidos. Cada PDF individual produjo la misma imagen que su página en el consolidado. No encontró defectos de significado. El PDF pasó `qpdf --check`; tiene 13 páginas y ningún objeto de imagen rasterizada.

- **UML-04 y UML-05:** el saldo es único por producto y negocio. La flecha editable de extensión parte de RF-18 y llega al caso único RF-14/RF-15.
- **UML-10 y UML-11:** importar y conciliar tienen inicios y finales independientes. La secuencia distingue activaciones, llamadas y respuestas; la venta exitosa se devuelve después del commit y el fallo de transacción sigue la rama de rollback.
- **UML-12 y UML-13:** se distinguen interfaces lógicas y nodos de despliegue. El navegador descarga la aplicación de Pages y llama a la API por HTTPS. Solo la API accede a MySQL por la red privada prevista. No se acredita conectividad remota ni integración con el SII.
- **Preservación:** las siete láminas protegidas coinciden con la edición anterior salvo el total del pie. Los 29 textos de RF históricos y los 57 de CA coincidieron con el Excel comprometido (86/86). Los documentos Office no requirieron cambios.

**Identificación de la entrega.** Durante la revisión se corrigió la representación editable de las caras de los nodos de UML-13 y se actualizaron documentos de navegación. El directorio, por tanto, no permaneció inmutable durante toda la revisión. El verificador inspeccionó la última exportación nativa: la corrección no cambió relaciones ni el PDF. Se entrega `drawio/UML-13.drawio` con SHA-256 `1dbc2e170bbb051f10b4eff1d044fdfef4508281b54b5904fb4b81c9b04694e6`. El [manifiesto final](SHA256SUMS.txt) identifica los archivos de la carpeta de entrega, incluido este informe y excluido el propio manifiesto. No es una aprobación visual ni un recibo de despliegue.
