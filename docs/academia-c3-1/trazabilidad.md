# Matriz de trazabilidad · C3.1

La [matriz académica C3](../academia-v2/05_Trazabilidad_v2.xlsx) es la fuente de los textos, identificadores y dictámenes. **25 RF vigentes, 57 CA y cuatro exclusiones**; se mantienen 23/25 RF y 52/57 CA estrictos. Un enlace UML orienta la lectura: no sustituye evidencia de aceptación ni prueba todos los criterios del RF. [Índice de diagramas](README.md).

## Requerimientos y láminas

La lámina de detalle se asocia al RF completo; las vistas de proceso solo ilustran la parte pertinente. En RF-08, UML-08 muestra el estado inicial de la obligación, no el pago posterior. UML-01 agrupa las seis áreas; [UML-12](svg/UML-12.svg) presenta los componentes lógicos; [UML-13](svg/UML-13.svg) es una vista de despliegue previsto, no un RF ni evidencia de cumplimiento. En UML-05, RF-14 y RF-15 corresponden al mismo caso base.

| ID | Requerimiento (texto C3) | Dictamen C3 | Caso de uso | Proceso o arquitectura |
|---|---|---|---|---|
| RF-01 | Inicio y cierre de sesión mediante credenciales personales. | CUMPLE | [UML-02](svg/UML-02.svg) | — |
| RF-02 | Crear, consultar, modificar y desactivar cuentas de trabajadores con roles predefinidos. | CUMPLE | [UML-02](svg/UML-02.svg) | — |
| RF-03 | Restringir funcionalidades y operaciones según roles predefinidos, con autorización efectiva en backend. | CUMPLE | [UML-02](svg/UML-02.svg) | [UML-12](svg/UML-12.svg) |
| RF-04 | Registrar y consultar auditoría de accesos, ventas, ingresos y ajustes de stock y cambios administrativos relevantes. | CUMPLE | [UML-02](svg/UML-02.svg) | [UML-08](svg/UML-08.svg) · [UML-11](svg/UML-11.svg) |
| RF-05 | Registrar, consultar y actualizar proveedores mediante ficha básica de RUT, razón social y contacto opcional. | CUMPLE | [UML-03](svg/UML-03.svg) | — |
| RF-06 | Registrar directamente compras de mercadería con proveedor, productos, cantidades, costos y total, sin orden previa. | CUMPLE | [UML-03](svg/UML-03.svg) | [UML-08](svg/UML-08.svg) |
| RF-07 | Incrementar stock y registrar entrada de kardex al confirmar una compra recibida, evitando duplicar movimientos. | CUMPLE | [UML-03](svg/UML-03.svg) | [UML-08](svg/UML-08.svg) |
| RF-08 | Registrar y consultar compras pagadas o pendientes y permitir registrar su pago completo. Sin cuotas ni abonos parciales. | CUMPLE | [UML-03](svg/UML-03.svg) | [UML-08](svg/UML-08.svg) |
| RF-09 | Mantener productos con código, nombre, categoría, unidad, costo, precio, stock mínimo y vencimiento cuando corresponda. | CUMPLE | [UML-04](svg/UML-04.svg) | — |
| RF-10 | Consultar stock total disponible por producto. Sin gestión de bodegas. | CUMPLE | [UML-04](svg/UML-04.svg) | [UML-09](svg/UML-09.svg) |
| RF-11 | Registrar y consultar movimientos de entradas, salidas y ajustes de inventario. | CUMPLE | [UML-04](svg/UML-04.svg) | [UML-08](svg/UML-08.svg) · [UML-09](svg/UML-09.svg) · [UML-11](svg/UML-11.svg) |
| RF-12 | Permitir ajustes simples mediante cantidad física, diferencia, motivo y confirmación. | CUMPLE | [UML-04](svg/UML-04.svg) | — |
| RF-13 | Identificar automáticamente productos con stock bajo o próximos a vencer y mostrar avisos al consultar. | CUMPLE | [UML-04](svg/UML-04.svg) | — |
| RF-14 | Permitir ventas a consumidor final sin solicitar datos personales ni registrar clientes. | CUMPLE | [UML-05](svg/UML-05.svg) | [UML-09](svg/UML-09.svg) · [UML-11](svg/UML-11.svg) |
| RF-15 | Registrar ventas de pago inmediato, calcular total, registrar medio de pago, descontar stock y rechazar existencias insuficientes. | CUMPLE | [UML-05](svg/UML-05.svg) | [UML-09](svg/UML-09.svg) · [UML-11](svg/UML-11.svg) |
| RF-16 | Cotizaciones y conversión a venta. Fuera del alcance. | EXCLUIDO DEL ALCANCE | Fuera de alcance | — |
| RF-17 | Cuentas por cobrar y cobros. Fuera del alcance. | EXCLUIDO DEL ALCANCE | Fuera de alcance | — |
| RF-18 | Permitir asociar opcionalmente una referencia tributaria externa a la venta. | CUMPLE | [UML-05](svg/UML-05.svg) | [UML-09](svg/UML-09.svg) |
| RF-19 | Importar documentos tributarios XML de tipos acordados, extraer datos y conservar respaldo. | CUMPLE | [UML-06](svg/UML-06.svg) | [UML-10](svg/UML-10.svg) |
| RF-20 | Importar archivos CSV del Registro de Compras y Ventas exportados desde el SII. | CUMPLE CON LIMITACIÓN | [UML-06](svg/UML-06.svg) | [UML-10](svg/UML-10.svg) |
| RF-21 | Validar formato, campos obligatorios, RUT y duplicados de documentos importados, informando errores. | CUMPLE | [UML-06](svg/UML-06.svg) | [UML-10](svg/UML-10.svg) |
| RF-22 | Conciliar registros RCV con documentos almacenados, identificando coincidencias, diferencias de montos y documentos faltantes. | CUMPLE CON LIMITACIÓN | [UML-06](svg/UML-06.svg) | [UML-10](svg/UML-10.svg) |
| RF-23 | Consultar documentos, localizarlos por tipo, fecha, proveedor o folio y descargar XML disponible. | CUMPLE | [UML-06](svg/UML-06.svg) | — |
| RF-24 | Vinculación automática de DTE con compras. Fuera del alcance. | EXCLUIDO DEL ALCANCE | Fuera de alcance | — |
| RF-25 | Alertas de plazos tributarios. Fuera del alcance. | EXCLUIDO DEL ALCANCE | Fuera de alcance | — |
| RF-26 | Exportar información tributaria por período en CSV para el contador. | CUMPLE | [UML-06](svg/UML-06.svg) | — |
| RF-27 | Mostrar indicadores actualizados de ventas, compras, stock, márgenes y obligaciones pendientes al consultar o actualizar el panel. | CUMPLE | [UML-07](svg/UML-07.svg) | — |
| RF-28 | Exportar tres reportes básicos en CSV: ventas, compras e inventario. | CUMPLE | [UML-07](svg/UML-07.svg) | — |
| RF-29 | Consultar y guardar datos básicos del negocio y días de aviso de vencimiento. | CUMPLE | [UML-07](svg/UML-07.svg) | — |

## Criterios de aceptación

Enlace por RF de pertenencia. Los 57 criterios conservan su texto y estado; el diagrama no es evidencia de ejecución.

| CA | RF | Criterio original | Estado C3 | Lámina de detalle |
|---|---|---|---|---|
| 01.1 | RF-01 | Con credenciales personales válidas se abre sesión; con credenciales inválidas no se abre. | CUMPLE | [UML-02](svg/UML-02.svg) |
| 01.2 | RF-01 | Tras salir del puesto, la aplicación deja de permitir navegar como el usuario autenticado. | CUMPLE | [UML-02](svg/UML-02.svg) |
| 02.1 | RF-02 | El administrador consulta trabajadores con su rol predefinido y estado. | CUMPLE | [UML-02](svg/UML-02.svg) |
| 02.2 | RF-02 | Una cuenta creada con un rol predefinido aparece en la consulta y permite identificar al trabajador. | CUMPLE | [UML-02](svg/UML-02.svg) |
| 02.3 | RF-02 | Al modificar los datos o el rol de un trabajador, una nueva consulta muestra el cambio. | CUMPLE | [UML-02](svg/UML-02.svg) |
| 02.4 | RF-02 | Al desactivar una cuenta, esta deja de admitir nuevos inicios de sesión. | CUMPLE | [UML-02](svg/UML-02.svg) |
| 03.1 | RF-03 | La navegación y las operaciones disponibles corresponden al rol predefinido del trabajador. | CUMPLE | [UML-02](svg/UML-02.svg) |
| 03.2 | RF-03 | Una operación ajena al rol es denegada por el backend aunque la petición no venga del menú. | CUMPLE | [UML-02](svg/UML-02.svg) |
| 04.1 | RF-04 | Los accesos y las ventas registradas dejan eventos consultables que identifican actor, acción y fecha. | CUMPLE | [UML-02](svg/UML-02.svg) |
| 04.2 | RF-04 | Cada ingreso o ajuste de stock confirmado deja el evento correspondiente en auditoría. | CUMPLE | [UML-02](svg/UML-02.svg) |
| 04.3 | RF-04 | Los cambios administrativos relevantes de trabajadores y configuración dejan un evento consultable. | CUMPLE | [UML-02](svg/UML-02.svg) |
| 04.4 | RF-04 | El administrador puede consultar los eventos guardados de su negocio. | CUMPLE | [UML-02](svg/UML-02.svg) |
| 05.1 | RF-05 | Se puede registrar un proveedor por RUT y razón social, con o sin contacto, y recuperar su ficha. | CUMPLE | [UML-03](svg/UML-03.svg) |
| 05.2 | RF-05 | Una modificación de esos datos queda reflejada al volver a consultar al proveedor. | CUMPLE | [UML-03](svg/UML-03.svg) |
| 06.1 | RF-06 | La compra recibida se registra con proveedor y líneas de producto, cantidad y costo, sin seleccionar una OC previa. | CUMPLE | [UML-03](svg/UML-03.svg) |
| 06.2 | RF-06 | La compra confirmada conserva sus líneas y el total derivado de las cantidades y costos. | CUMPLE | [UML-03](svg/UML-03.svg) |
| 07.1 | RF-07 | Confirmar la compra aumenta el saldo de cada producto por la cantidad recibida y registra la entrada asociada en el kardex. | CUMPLE | [UML-03](svg/UML-03.svg) |
| 07.2 | RF-07 | Repetir la confirmación de la misma compra no aumenta otra vez el stock ni los movimientos. | CUMPLE | [UML-03](svg/UML-03.svg) |
| 08.1 | RF-08 | Una compra se registra como pagada o pendiente y la consulta distingue ambos estados. | CUMPLE | [UML-03](svg/UML-03.svg) |
| 08.2 | RF-08 | Una compra pendiente pasa a pagada al registrar el pago completo; no admite cuotas, abonos ni una segunda liquidación. | CUMPLE | [UML-03](svg/UML-03.svg) |
| 09.1 | RF-09 | En el maestro del negocio pueden consultarse código, nombre, categoría, unidad, costo, precio, mínimo y vencimiento aplicable. | CUMPLE | [UML-04](svg/UML-04.svg) |
| 09.2 | RF-09 | Se puede registrar y actualizar esa ficha y recuperarla para el artículo utilizado en caja. | CUMPLE | [UML-04](svg/UML-04.svg) |
| 10.1 | RF-10 | Al consultar un artículo se obtiene el stock total del negocio sin elegir bodega ni ubicación. | CUMPLE | [UML-04](svg/UML-04.svg) |
| 11.1 | RF-11 | Una salida por venta queda registrada y consultable con producto, cantidad y origen. | CUMPLE | [UML-04](svg/UML-04.svg) |
| 11.2 | RF-11 | Una entrada de mercadería queda registrada y consultable como entrada del producto. | CUMPLE | [UML-04](svg/UML-04.svg) |
| 11.3 | RF-11 | Un ajuste aplicado queda registrado y consultable como ajuste del producto. | CUMPLE | [UML-04](svg/UML-04.svg) |
| 12.1 | RF-12 | Al indicar cantidad física se muestra la diferencia con el saldo y se puede informar el motivo. | CUMPLE | [UML-04](svg/UML-04.svg) |
| 12.2 | RF-12 | Al confirmar con motivo, el saldo refleja la cantidad física y queda un ajuste por la diferencia. | CUMPLE | [UML-04](svg/UML-04.svg) |
| 13.1 | RF-13 | Al consultar se distinguen automáticamente los productos bajo su stock mínimo. | CUMPLE | [UML-04](svg/UML-04.svg) |
| 13.2 | RF-13 | Al consultar se muestran avisos de los productos próximos a vencer según el plazo aplicable. | CUMPLE | [UML-04](svg/UML-04.svg) |
| 14.1 | RF-14 | Se puede confirmar una venta a consumidor final sin crear cliente ni ingresar nombre, RUT u otros datos personales. | CUMPLE | [UML-05](svg/UML-05.svg) |
| 14.2 | RF-14 | El recorrido ofrecido en caja no pide seleccionar una ficha personal ni carga el directorio de clientes. | CUMPLE | [UML-05](svg/UML-05.svg) |
| 15.1 | RF-15 | Una venta de pago inmediato con stock suficiente registra el total de sus líneas y descuenta lo vendido. | CUMPLE | [UML-05](svg/UML-05.svg) |
| 15.2 | RF-15 | Toda venta del circuito v2 queda registrada con medio de pago y modalidad inmediata. | CUMPLE | [UML-05](svg/UML-05.svg) |
| 15.3 | RF-15 | Con existencias insuficientes la venta se rechaza sin dejar un descuento parcial. | CUMPLE | [UML-05](svg/UML-05.svg) |
| 18.1 | RF-18 | Si se informa una referencia externa, queda asociada a la venta. | CUMPLE | [UML-05](svg/UML-05.svg) |
| 18.2 | RF-18 | Si se omite la referencia, la venta inmediata puede confirmarse sin ella. | CUMPLE | [UML-05](svg/UML-05.svg) |
| 19.1 | RF-19 | Un XML de un tipo acordado se incorpora y sus datos de identificación e importe quedan consultables. | CUMPLE | [UML-06](svg/UML-06.svg) |
| 19.2 | RF-19 | Para ese documento recién importado se puede recuperar el respaldo XML original. | CUMPLE | [UML-06](svg/UML-06.svg) |
| 20.1 | RF-20 | Un CSV RCV de compras se incorpora al libro y período correspondientes. | CUMPLE CON LIMITACIÓN | [UML-06](svg/UML-06.svg) |
| 20.2 | RF-20 | Un CSV RCV de ventas se incorpora al libro y período correspondientes. | CUMPLE CON LIMITACIÓN | [UML-06](svg/UML-06.svg) |
| 21.1 | RF-21 | Una carga con formato inválido o sin campos obligatorios informa el error y no incorpora el registro como válido. | CUMPLE | [UML-06](svg/UML-06.svg) |
| 21.2 | RF-21 | Una carga con RUT inválido informa el error y no incorpora el registro como válido. | CUMPLE | [UML-06](svg/UML-06.svg) |
| 21.3 | RF-21 | Si se vuelve a importar un documento duplicado, se informa la duplicidad y no se incorpora otra copia válida. | CUMPLE | [UML-06](svg/UML-06.svg) |
| 22.1 | RF-22 | Un registro del libro con documento correspondiente y mismo monto se identifica como coincidente al conciliar. | CUMPLE CON LIMITACIÓN | [UML-06](svg/UML-06.svg) |
| 22.2 | RF-22 | Si los montos difieren, se identifica y muestra la discrepancia al conciliar. | CUMPLE CON LIMITACIÓN | [UML-06](svg/UML-06.svg) |
| 22.3 | RF-22 | Un registro RCV sin documento correspondiente se identifica como documento faltante. | CUMPLE CON LIMITACIÓN | [UML-06](svg/UML-06.svg) |
| 23.1 | RF-23 | En el repositorio se puede localizar un documento por tipo, fecha, proveedor o folio. | CUMPLE | [UML-06](svg/UML-06.svg) |
| 23.2 | RF-23 | Para un documento con XML disponible se descarga su contenido. | CUMPLE | [UML-06](svg/UML-06.svg) |
| 26.1 | RF-26 | El contador puede descargar un CSV con información tributaria del período seleccionado y sin datos de otro período. | CUMPLE | [UML-06](svg/UML-06.svg) |
| 27.1 | RF-27 | Al consultar o volver a cargar el panel se muestran ventas, margen y stock calculados con datos actuales del negocio. | CUMPLE | [UML-07](svg/UML-07.svg) |
| 27.2 | RF-27 | La consulta del panel refleja las compras directas registradas y las obligaciones pendientes del negocio. | CUMPLE | [UML-07](svg/UML-07.svg) |
| 28.1 | RF-28 | Se descarga un reporte básico de ventas en CSV. | CUMPLE | [UML-07](svg/UML-07.svg) |
| 28.2 | RF-28 | Se descarga un reporte básico de compras en CSV. | CUMPLE | [UML-07](svg/UML-07.svg) |
| 28.3 | RF-28 | Se descarga un reporte básico de inventario en CSV. | CUMPLE | [UML-07](svg/UML-07.svg) |
| 29.1 | RF-29 | El administrador puede consultar datos básicos del negocio y los días de anticipación del aviso. | CUMPLE | [UML-07](svg/UML-07.svg) |
| 29.2 | RF-29 | Tras guardar los cambios, una nueva consulta refleja datos y días configurados; el plazo se usa en los avisos. | CUMPLE | [UML-07](svg/UML-07.svg) |
