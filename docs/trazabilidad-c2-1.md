# Matriz vigente después de C2.1

Corte del candidato local, sin commit. El texto normativo y los identificadores provienen sin cambios de la [matriz histórica C2](validacion-integral-v2-trazabilidad.md); allí se conservan el RF original, K/T, endpoints, componentes y evidencia de cada fila. Solo se reevalúan RF-03 y CA 03.1/03.2. Su evidencia nueva se detalla en el [informe C2.1](validacion-c2-1.md) y en el [registro de ejecución](evidencia-c2-1/resultado.json). No se añaden criterios por los 14 casos técnicos.

## Requerimientos

| ID | Alcance vigente v2 | C2 | C2.1 | Evidencia aplicable |
|---|---|---|---|---|
| RF-01 | Inicio y cierre de sesión mediante credenciales personales. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| RF-02 | Crear, consultar, modificar y desactivar cuentas de trabajadores con roles predefinidos. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| RF-03 | Restringir funcionalidades y operaciones según roles predefinidos, con autorización efectiva en backend. | CUMPLE PARCIALMENTE | CUMPLE | C2.1: casos 1–14, incluidos permisos mixtos. |
| RF-04 | Registrar y consultar auditoría de accesos, ventas, ingresos y ajustes de stock y cambios administrativos relevantes. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| RF-05 | Registrar, consultar y actualizar proveedores mediante ficha básica de RUT, razón social y contacto opcional. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| RF-06 | Registrar directamente compras de mercadería con proveedor, productos, cantidades, costos y total, sin orden previa. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| RF-07 | Incrementar stock y registrar entrada de kardex al confirmar una compra recibida, evitando duplicar movimientos. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| RF-08 | Registrar y consultar compras pagadas o pendientes y permitir registrar su pago completo. Sin cuotas ni abonos parciales. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| RF-09 | Mantener productos con código, nombre, categoría, unidad, costo, precio, stock mínimo y vencimiento cuando corresponda. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| RF-10 | Consultar stock total disponible por producto. Sin gestión de bodegas. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| RF-11 | Registrar y consultar movimientos de entradas, salidas y ajustes de inventario. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| RF-12 | Permitir ajustes simples mediante cantidad física, diferencia, motivo y confirmación. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| RF-13 | Identificar automáticamente productos con stock bajo o próximos a vencer y mostrar avisos al consultar. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| RF-14 | Permitir ventas a consumidor final sin solicitar datos personales ni registrar clientes. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| RF-15 | Registrar ventas de pago inmediato, calcular total, registrar medio de pago, descontar stock y rechazar existencias insuficientes. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| RF-16 | Cotizaciones y conversión a venta. Fuera del alcance. | EXCLUIDO DEL ALCANCE | EXCLUIDO DEL ALCANCE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| RF-17 | Cuentas por cobrar y cobros. Fuera del alcance. | EXCLUIDO DEL ALCANCE | EXCLUIDO DEL ALCANCE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| RF-18 | Permitir asociar opcionalmente una referencia tributaria externa a la venta. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| RF-19 | Importar documentos tributarios XML de tipos acordados, extraer datos y conservar respaldo. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| RF-20 | Importar archivos CSV del Registro de Compras y Ventas exportados desde el SII. | CUMPLE CON LIMITACIÓN | CUMPLE CON LIMITACIÓN | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| RF-21 | Validar formato, campos obligatorios, RUT y duplicados de documentos importados, informando errores. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| RF-22 | Conciliar registros RCV con documentos almacenados, identificando coincidencias, diferencias de montos y documentos faltantes. | CUMPLE CON LIMITACIÓN | CUMPLE CON LIMITACIÓN | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| RF-23 | Consultar documentos, localizarlos por tipo, fecha, proveedor o folio y descargar XML disponible. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| RF-24 | Vinculación automática de DTE con compras. Fuera del alcance. | EXCLUIDO DEL ALCANCE | EXCLUIDO DEL ALCANCE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| RF-25 | Alertas de plazos tributarios. Fuera del alcance. | EXCLUIDO DEL ALCANCE | EXCLUIDO DEL ALCANCE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| RF-26 | Exportar información tributaria por período en CSV para el contador. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| RF-27 | Mostrar indicadores actualizados de ventas, compras, stock, márgenes y obligaciones pendientes al consultar o actualizar el panel. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| RF-28 | Exportar tres reportes básicos en CSV: ventas, compras e inventario. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| RF-29 | Consultar y guardar datos básicos del negocio y días de aviso de vencimiento. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |

## Criterios

| ID | Texto original del criterio v2 | C2 | C2.1 | Evidencia aplicable |
|---|---|---|---|---|
| 01.1 | Con credenciales personales válidas se abre sesión; con credenciales inválidas no se abre. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 01.2 | Tras salir del puesto, la aplicación deja de permitir navegar como el usuario autenticado. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 02.1 | El administrador consulta trabajadores con su rol predefinido y estado. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 02.2 | Una cuenta creada con un rol predefinido aparece en la consulta y permite identificar al trabajador. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 02.3 | Al modificar los datos o el rol de un trabajador, una nueva consulta muestra el cambio. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 02.4 | Al desactivar una cuenta, esta deja de admitir nuevos inicios de sesión. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 03.1 | La navegación y las operaciones disponibles corresponden al rol predefinido del trabajador. | CUMPLE PARCIALMENTE | CUMPLE | Chrome: menú y URL; historial de compras conservado sin acceso a inventario. |
| 03.2 | Una operación ajena al rol es denegada por el backend aunque la petición no venga del menú. | CUMPLE PARCIALMENTE | CUMPLE | MySQL y dos procesos HTTP: 403 posrevocación, 200 posconcesión; aislamiento, rol y baja. |
| 04.1 | Los accesos y las ventas registradas dejan eventos consultables que identifican actor, acción y fecha. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 04.2 | Cada ingreso o ajuste de stock confirmado deja el evento correspondiente en auditoría. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 04.3 | Los cambios administrativos relevantes de trabajadores y configuración dejan un evento consultable. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 04.4 | El administrador puede consultar los eventos guardados de su negocio. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 05.1 | Se puede registrar un proveedor por RUT y razón social, con o sin contacto, y recuperar su ficha. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 05.2 | Una modificación de esos datos queda reflejada al volver a consultar al proveedor. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 06.1 | La compra recibida se registra con proveedor y líneas de producto, cantidad y costo, sin seleccionar una OC previa. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 06.2 | La compra confirmada conserva sus líneas y el total derivado de las cantidades y costos. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 07.1 | Confirmar la compra aumenta el saldo de cada producto por la cantidad recibida y registra la entrada asociada en el kardex. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 07.2 | Repetir la confirmación de la misma compra no aumenta otra vez el stock ni los movimientos. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 08.1 | Una compra se registra como pagada o pendiente y la consulta distingue ambos estados. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 08.2 | Una compra pendiente pasa a pagada al registrar el pago completo; no admite cuotas, abonos ni una segunda liquidación. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 09.1 | En el maestro del negocio pueden consultarse código, nombre, categoría, unidad, costo, precio, mínimo y vencimiento aplicable. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 09.2 | Se puede registrar y actualizar esa ficha y recuperarla para el artículo utilizado en caja. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 10.1 | Al consultar un artículo se obtiene el stock total del negocio sin elegir bodega ni ubicación. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 11.1 | Una salida por venta queda registrada y consultable con producto, cantidad y origen. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 11.2 | Una entrada de mercadería queda registrada y consultable como entrada del producto. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 11.3 | Un ajuste aplicado queda registrado y consultable como ajuste del producto. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 12.1 | Al indicar cantidad física se muestra la diferencia con el saldo y se puede informar el motivo. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 12.2 | Al confirmar con motivo, el saldo refleja la cantidad física y queda un ajuste por la diferencia. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 13.1 | Al consultar se distinguen automáticamente los productos bajo su stock mínimo. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 13.2 | Al consultar se muestran avisos de los productos próximos a vencer según el plazo aplicable. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 14.1 | Se puede confirmar una venta a consumidor final sin crear cliente ni ingresar nombre, RUT u otros datos personales. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 14.2 | El recorrido ofrecido en caja no pide seleccionar una ficha personal ni carga el directorio de clientes. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 15.1 | Una venta de pago inmediato con stock suficiente registra el total de sus líneas y descuenta lo vendido. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 15.2 | Toda venta del circuito v2 queda registrada con medio de pago y modalidad inmediata. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 15.3 | Con existencias insuficientes la venta se rechaza sin dejar un descuento parcial. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 18.1 | Si se informa una referencia externa, queda asociada a la venta. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 18.2 | Si se omite la referencia, la venta inmediata puede confirmarse sin ella. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 19.1 | Un XML de un tipo acordado se incorpora y sus datos de identificación e importe quedan consultables. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 19.2 | Para ese documento recién importado se puede recuperar el respaldo XML original. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 20.1 | Un CSV RCV de compras se incorpora al libro y período correspondientes. | CUMPLE CON LIMITACIÓN | CUMPLE CON LIMITACIÓN | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 20.2 | Un CSV RCV de ventas se incorpora al libro y período correspondientes. | CUMPLE CON LIMITACIÓN | CUMPLE CON LIMITACIÓN | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 21.1 | Una carga con formato inválido o sin campos obligatorios informa el error y no incorpora el registro como válido. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 21.2 | Una carga con RUT inválido informa el error y no incorpora el registro como válido. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 21.3 | Si se vuelve a importar un documento duplicado, se informa la duplicidad y no se incorpora otra copia válida. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 22.1 | Un registro del libro con documento correspondiente y mismo monto se identifica como coincidente al conciliar. | CUMPLE CON LIMITACIÓN | CUMPLE CON LIMITACIÓN | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 22.2 | Si los montos difieren, se identifica y muestra la discrepancia al conciliar. | CUMPLE CON LIMITACIÓN | CUMPLE CON LIMITACIÓN | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 22.3 | Un registro RCV sin documento correspondiente se identifica como documento faltante. | CUMPLE CON LIMITACIÓN | CUMPLE CON LIMITACIÓN | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 23.1 | En el repositorio se puede localizar un documento por tipo, fecha, proveedor o folio. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 23.2 | Para un documento con XML disponible se descarga su contenido. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 26.1 | El contador puede descargar un CSV con información tributaria del período seleccionado y sin datos de otro período. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 27.1 | Al consultar o volver a cargar el panel se muestran ventas, margen y stock calculados con datos actuales del negocio. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 27.2 | La consulta del panel refleja las compras directas registradas y las obligaciones pendientes del negocio. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 28.1 | Se descarga un reporte básico de ventas en CSV. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 28.2 | Se descarga un reporte básico de compras en CSV. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 28.3 | Se descarga un reporte básico de inventario en CSV. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 29.1 | El administrador puede consultar datos básicos del negocio y los días de anticipación del aviso. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |
| 29.2 | Tras guardar los cambios, una nueva consulta refleja datos y días configurados; el plazo se usa en los avisos. | CUMPLE | CUMPLE | Sin reevaluación específica; se conserva el dictamen individual de C2. |

**Sin ponderación:** 23/25 RF vigentes (92,0 %) y 52/57 CA (91,2 %) estrictos. Si se incluyen los resultados con limitación: 25/25 y 57/57 (100 % dentro del perfil evaluado, no cumplimiento estricto ni homologación SII). Ningún parcial, incumplido o no verificado en estas poblaciones; cuatro RF excluidos no aportan criterios al denominador. Las reservas de RF-20/RF-22 se mantienen.
