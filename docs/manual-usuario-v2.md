# Cómo trabajar en SIGEM-Pyme v2.0

Esta guía sigue las pantallas del minimarket, desde la apertura de caja hasta la revisión de los informes. **Cada persona entra con su cuenta y trabaja solo con los datos de su empresa.** Si una opción no aparece, no pida prestada otra cuenta: solicite al administrador que revise su rol.

## Entrar, salir y administrar trabajadores

1. Ingrese su correo y contraseña en la pantalla de inicio de sesión. La pantalla inicial depende del perfil: el administrador (`ADMIN`) y el administrativo (`ADMINISTRATIVO`) comienzan en el panel, bodega (`BODEGA`) en Inventario, ventas (`VENTAS`) en Ventas y el contador (`CONTADOR`) en Documentos. El menú muestra las operaciones habilitadas para la cuenta; el cargo por sí solo no garantiza un permiso.
2. Si administra trabajadores, vaya a **Administración → Usuarios**. Cree la ficha con los datos solicitados y seleccione un rol predefinido. Para un cambio de funciones, edite el rol de la cuenta existente. Para una baja, desactive la cuenta: se conserva su historial. En **Roles y permisos** se consulta el catálogo; no hay un editor para cambiar las concesiones globales. **Bitácora** permite revisar los eventos registrados.
3. En un puesto compartido, cierre la sesión al terminar. Si la cuenta pierde un permiso, la API comprueba la nueva autorización en la siguiente solicitud protegida. Una pestaña que queda quieta no recibe avisos en tiempo real; volver a ella o navegar permite actualizar el perfil. Un rechazo no equivale a una operación guardada. Si pide ingresar de nuevo, identifíquese con su propia cuenta.

## Recibir mercadería y pagar al proveedor

| Paso | Qué hacer | Qué comprobar |
|---|---|---|
| Registrar proveedor | **Compras → Proveedores → Nuevo proveedor**. Escriba RUT y razón social; complete el contacto si lo tiene. Para cambiar datos, edite la ficha existente. | El proveedor aparece en la lista de su empresa. |
| Preparar productos | **Inventario → Productos → Nuevo producto**. Registre código, nombre, unidad, precio, costo y mínimo según corresponda. No use la ficha para ajustar unidades físicas. | Código, unidad y precio corresponden al artículo que recibió. |
| Registrar compra | **Compras → Compra directa**. Elija proveedor y condición **Pagada** o **Pendiente**. Añada producto, cantidad recibida y costo unitario neto por línea. Registre el lote y vencimiento cuando corresponda. Revise el total antes de confirmar. | La compra aparece en **Compras registradas**. La misma confirmación registra el ingreso de existencias y su movimiento: no haga una segunda recepción ni cree una orden previa. |
| Pagar el saldo | **Compras → Por pagar**. Filtre por proveedor, revise la obligación y elija **Pagar saldo** y el medio de pago. Un registro sin importe puede cerrarse sin simular un pago. | El saldo pendiente llega a cero. Pagar no vuelve a sumar mercadería; no se registran cuotas ni abonos parciales. |

Si puede consultar compras, pero no leer productos, el historial puede seguir visible sin el formulario de ingreso. No es necesario abrir inventario para leer una compra anterior.

## Revisar inventario, kardex y alertas

- **Inventario → Productos:** consulte el saldo actual por producto. Es un total del negocio, no un circuito para hacer traspasos entre bodegas.
- **Inventario → Kardex:** localice el producto en la tabla; puede filtrar por tipo de movimiento. Revise la secuencia de entradas, ventas y ajustes. Use origen y cantidad para explicar una diferencia antes de corregirla.
- **Inventario → Conteo físico:** seleccione el artículo, cuente las unidades reales y anote la **cantidad física observada**, no la diferencia. Indique el motivo, revise lote y vencimiento si corresponden, y confirme el ajuste. Si el saldo cambió mientras contaba, actualice y revise antes de confirmar otra vez.
- **Alertas:** consulte los artículos bajo el mínimo y los lotes con saldo próximos a vencer o vencidos. Use **Actualizar alertas** después de un movimiento. No espere mensajes automáticos ni alertas de sobrestock.

## Vender en caja

1. Abra **Ventas**, elija los artículos e indique las cantidades. No necesita registrar al consumidor ni pedirle datos personales.
2. Revise el total y elija **efectivo, tarjeta o transferencia**. En efectivo, escriba cuánto recibió y compruebe el vuelto. Ejemplo sintético: con un total comercial de $126, el cobro en efectivo es $130; si recibe $200, devuelve $70. Con tarjeta o transferencia el cobro es $126, sin vuelto.
3. Confirme solo después de revisar la operación. Si cambió el precio o el saldo, vuelva a calcular; si no sabe si se guardó, compruebe el registro antes de repetir. La aplicación registra el medio: **no procesa el pago bancario ni emite un documento tributario**. Puede anotar la referencia externa si existe.

## Registrar documentos y comparar el mes

| En **Documentos y RCV** | Instrucción | Cómo interpretar el resultado |
|---|---|---|
| **Importar** XML | Elija **Factura electrónica tipo 33 (XML)**. Seleccione el archivo de la empresa y revise el resultado. | Una copia idéntica no crea una segunda factura. Un conflicto requiere revisar los datos, no reemplazar automáticamente el documento. El original aceptado se consulta en **Repositorio**. |
| **Importar** CSV | Elija **RCV de compras** o **RCV de ventas**, descargue su plantilla, seleccione el mes y cargue el CSV correspondiente. No cambie el encabezado ni el separador `;`. | Revise registros nuevos, repetidos y errores: una carga parcial puede haber incorporado algunas filas. El perfil es académico y provisional, solo para facturas individuales tipo 33; no se acredita compatibilidad con exportaciones reales del SII. |
| **Conciliación RCV** | Seleccione el mismo mes y revise coincidencias, diferencias de monto y documentos sin pareja. | La comparación usa el **total declarado**. Igual total no prueba que coincidan neto, exento e IVA. No hay conciliación independiente de esos tres importes ni corrección automática. |
| **Exportación tributaria del período** | Revise el detalle del mes antes de descargar el CSV. Si los desgloses difieren, lea las columnas separadas de cada fuente. | No sume ambos lados como si fueran dos operaciones. Es un archivo de apoyo, no una declaración oficial ni una integración certificada con un programa contable. |

Las importaciones no son compras ni ventas del negocio y no mueven su inventario. Para preparar los archivos, consulte el [perfil XML](formato-factura33.md) y la [plantilla CSV](perfil-rcv-provisional.md).

## Revisar el negocio y cerrar el día

- **Panel:** consulte los indicadores habilitados para su cuenta. Use **Actualizar panel** después de registrar operaciones. Un indicador no disponible por permiso no significa que las ventas o compras sean cero.
- **Reportes:** elija **Ventas**, **Compras** o **Inventario actual**. Para ventas y compras indique **Desde** y **Hasta**; para inventario se muestra el saldo vigente, no una fotografía histórica. Revise la tabla y descargue el CSV. El resumen diario de cobros permite distinguir el total comercial de lo efectivamente cobrado cuando existe ese detalle.
- **Administración → Parámetros:** esta opción requiere el rol administrador (`ADMIN`). Con permiso de lectura revise los datos del negocio; con permiso de edición ajuste los días de anticipación del aviso de vencimiento. Guarde y vuelva a consultar **Alertas** para ver el efecto.
- Los registros de **órdenes históricas**, cotizaciones o cuentas por cobrar que aparezcan como archivo son consultas. No habilitan conversión de cotización, venta a crédito, cobranza o un circuito formal de órdenes.

**Si algo no coincide:** conserve el folio o referencia, el módulo y el mensaje que vio. Antes de volver a confirmar una compra, venta o pago, compruebe su historial y pida a un administrador autorizado que consulte la bitácora. No comparta contraseñas ni datos personales.
