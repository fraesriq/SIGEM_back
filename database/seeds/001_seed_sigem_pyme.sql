-- =====================================================================
-- SIGEM PyME · Datos de prueba para la base sigem_pyme (MySQL 8)
-- Generado el 2026-12-02. Empresa demo: Minimarket Don Lucho SpA (RUT 76812345-4), Maipú.
--
-- QUÉ TRAE
--   * 1 empresa, 2 bodegas, 10 categorías, 26 productos (6 perecibles con lotes).
--   * 7 usuarios (5 roles). Contraseña de todos: demo1234 (bcrypt cost 12).
--     Jorge Fuentes está BLOQUEADO (3 intentos) y Rosa Pizarro INACTIVA.
--   * 8 clientes y 6 proveedores con RUT válidos (módulo 11, formato SII sin puntos).
--   * 11 órdenes de compra en todos los estados, 8 recepciones, 110 ventas
--     (7 a crédito con factura, 1 anulada), 5 cotizaciones,
--     cuentas por cobrar/pagar con cobros y pagos parciales, 2 conteos físicos.
--   * Kardex completo (331 movimientos) que cuadra con stock_bodega y lotes.
--   * Documentos tributarios (facturas, NC, guía), importaciones, RCV oct/nov 2026
--     con casos CONCILIADO / DIFERENCIA_MONTO / SIN_DOCUMENTO / PENDIENTE.
--   * Alertas, bitácora y parámetros.
--
-- CASOS DE PRUEBA QUE QUEDAN ARMADOS (al 2026-12-02)
--   * Bajo mínimo: Arroz grado 1 1kg (18/25), Pan de molde blanco 600g (9/12), Mantequilla con sal 250g (3/15), Queso gauda laminado 250g (4/10), Lavalozas concentrado 750ml (6/10), Cerveza lager lata 470ml (0/48).
--   * Sobrestock: Bebida cola 2L (210 vs máx 150).
--   * Por vencer: Pan de molde (08-12), Yogurt (12-12), Huevos (05-12 y 18-12).
--   * OC-0045 RECIBIDA_PARCIAL → es la "recepción pendiente".
--   * CxC vencidas: Almacén Don Pepe y Panadería Sol. CxP vencida: Limpiomax.
--
-- CÓMO CORRERLO
--   Pensado para tablas VACÍAS (usa ids explícitos). Revisa primero con:
--     SELECT COUNT(*) FROM empresa; SELECT COUNT(*) FROM producto; SELECT COUNT(*) FROM venta;
--   Los catálogos (rol, permiso, rol_permiso, tipo_documento) usan INSERT IGNORE,
--   así que no chocan si ya estaban cargados.
--   En DBeaver: Alt+X (ejecutar script). Todo va en una transacción.
--
-- CONVENCIONES
--   * Montos en CLP sin decimales. precio_venta y venta.total incluyen IVA;
--     costos y OC son netos (IVA 19% aparte).
--   * Stock de venta en bodega 1 (Sala de ventas); bodega 2 es la bodega trasera.
-- =====================================================================

SET NAMES utf8mb4;
START TRANSACTION;

-- 1. Empresa
INSERT INTO empresa (id, rut, razon_social, nombre_fantasia, giro, direccion, comuna, telefono, email, activa) VALUES
  (1, '76812345-4', 'Minimarket Don Lucho SpA', 'Minimarket Don Lucho', 'Venta al por menor en comercios de alimentos (minimarket)', 'Av. Los Pajaritos 2450', 'Maipú', '+56 2 2531 4870', 'contacto@minimarket.cl', 1);

-- 2. Catálogos: roles, permisos y tipos de documento SII
INSERT IGNORE INTO rol (codigo, nombre, descripcion) VALUES
  ('ADMIN', 'Administrador', 'Acceso total al sistema'),
  ('ADMINISTRATIVO', 'Administrativo', 'Compras y documentos tributarios'),
  ('BODEGA', 'Bodega', 'Recepción, conteos y control de inventario'),
  ('VENTAS', 'Ventas', 'Punto de venta, cotizaciones y cobranza'),
  ('CONTADOR', 'Contador', 'Documentos, RCV y reportes contables');

INSERT IGNORE INTO permiso (id, modulo, accion) VALUES
  (1, 'usuarios', 'ver'),
  (2, 'usuarios', 'crear'),
  (3, 'usuarios', 'editar'),
  (4, 'usuarios', 'eliminar'),
  (5, 'compras', 'ver'),
  (6, 'compras', 'crear'),
  (7, 'compras', 'editar'),
  (8, 'compras', 'eliminar'),
  (9, 'inventario', 'ver'),
  (10, 'inventario', 'crear'),
  (11, 'inventario', 'editar'),
  (12, 'inventario', 'eliminar'),
  (13, 'ventas', 'ver'),
  (14, 'ventas', 'crear'),
  (15, 'ventas', 'editar'),
  (16, 'ventas', 'eliminar'),
  (17, 'documentos', 'ver'),
  (18, 'documentos', 'crear'),
  (19, 'documentos', 'editar'),
  (20, 'documentos', 'eliminar'),
  (21, 'reportes', 'ver'),
  (22, 'reportes', 'crear'),
  (23, 'reportes', 'editar'),
  (24, 'reportes', 'eliminar'),
  (25, 'parametros', 'ver'),
  (26, 'parametros', 'crear'),
  (27, 'parametros', 'editar'),
  (28, 'parametros', 'eliminar');

INSERT IGNORE INTO rol_permiso (rol_id, permiso_id)
SELECT r.id, p.id FROM rol r JOIN permiso p
WHERE (r.codigo = 'ADMIN' AND p.modulo = 'usuarios' AND p.accion = 'ver')
   OR (r.codigo = 'ADMIN' AND p.modulo = 'usuarios' AND p.accion = 'crear')
   OR (r.codigo = 'ADMIN' AND p.modulo = 'usuarios' AND p.accion = 'editar')
   OR (r.codigo = 'ADMIN' AND p.modulo = 'usuarios' AND p.accion = 'eliminar')
   OR (r.codigo = 'ADMIN' AND p.modulo = 'compras' AND p.accion = 'ver')
   OR (r.codigo = 'ADMIN' AND p.modulo = 'compras' AND p.accion = 'crear')
   OR (r.codigo = 'ADMIN' AND p.modulo = 'compras' AND p.accion = 'editar')
   OR (r.codigo = 'ADMIN' AND p.modulo = 'compras' AND p.accion = 'eliminar')
   OR (r.codigo = 'ADMIN' AND p.modulo = 'inventario' AND p.accion = 'ver')
   OR (r.codigo = 'ADMIN' AND p.modulo = 'inventario' AND p.accion = 'crear')
   OR (r.codigo = 'ADMIN' AND p.modulo = 'inventario' AND p.accion = 'editar')
   OR (r.codigo = 'ADMIN' AND p.modulo = 'inventario' AND p.accion = 'eliminar')
   OR (r.codigo = 'ADMIN' AND p.modulo = 'ventas' AND p.accion = 'ver')
   OR (r.codigo = 'ADMIN' AND p.modulo = 'ventas' AND p.accion = 'crear')
   OR (r.codigo = 'ADMIN' AND p.modulo = 'ventas' AND p.accion = 'editar')
   OR (r.codigo = 'ADMIN' AND p.modulo = 'ventas' AND p.accion = 'eliminar')
   OR (r.codigo = 'ADMIN' AND p.modulo = 'documentos' AND p.accion = 'ver')
   OR (r.codigo = 'ADMIN' AND p.modulo = 'documentos' AND p.accion = 'crear')
   OR (r.codigo = 'ADMIN' AND p.modulo = 'documentos' AND p.accion = 'editar')
   OR (r.codigo = 'ADMIN' AND p.modulo = 'documentos' AND p.accion = 'eliminar')
   OR (r.codigo = 'ADMIN' AND p.modulo = 'reportes' AND p.accion = 'ver')
   OR (r.codigo = 'ADMIN' AND p.modulo = 'reportes' AND p.accion = 'crear')
   OR (r.codigo = 'ADMIN' AND p.modulo = 'reportes' AND p.accion = 'editar')
   OR (r.codigo = 'ADMIN' AND p.modulo = 'reportes' AND p.accion = 'eliminar')
   OR (r.codigo = 'ADMIN' AND p.modulo = 'parametros' AND p.accion = 'ver')
   OR (r.codigo = 'ADMIN' AND p.modulo = 'parametros' AND p.accion = 'crear')
   OR (r.codigo = 'ADMIN' AND p.modulo = 'parametros' AND p.accion = 'editar')
   OR (r.codigo = 'ADMIN' AND p.modulo = 'parametros' AND p.accion = 'eliminar')
   OR (r.codigo = 'ADMINISTRATIVO' AND p.modulo = 'compras' AND p.accion = 'ver')
   OR (r.codigo = 'ADMINISTRATIVO' AND p.modulo = 'compras' AND p.accion = 'crear')
   OR (r.codigo = 'ADMINISTRATIVO' AND p.modulo = 'compras' AND p.accion = 'editar')
   OR (r.codigo = 'ADMINISTRATIVO' AND p.modulo = 'inventario' AND p.accion = 'ver')
   OR (r.codigo = 'ADMINISTRATIVO' AND p.modulo = 'ventas' AND p.accion = 'ver')
   OR (r.codigo = 'ADMINISTRATIVO' AND p.modulo = 'documentos' AND p.accion = 'ver')
   OR (r.codigo = 'ADMINISTRATIVO' AND p.modulo = 'documentos' AND p.accion = 'crear')
   OR (r.codigo = 'ADMINISTRATIVO' AND p.modulo = 'documentos' AND p.accion = 'editar')
   OR (r.codigo = 'ADMINISTRATIVO' AND p.modulo = 'reportes' AND p.accion = 'ver')
   OR (r.codigo = 'BODEGA' AND p.modulo = 'compras' AND p.accion = 'ver')
   OR (r.codigo = 'BODEGA' AND p.modulo = 'inventario' AND p.accion = 'ver')
   OR (r.codigo = 'BODEGA' AND p.modulo = 'inventario' AND p.accion = 'crear')
   OR (r.codigo = 'BODEGA' AND p.modulo = 'inventario' AND p.accion = 'editar')
   OR (r.codigo = 'BODEGA' AND p.modulo = 'reportes' AND p.accion = 'ver')
   OR (r.codigo = 'VENTAS' AND p.modulo = 'inventario' AND p.accion = 'ver')
   OR (r.codigo = 'VENTAS' AND p.modulo = 'ventas' AND p.accion = 'ver')
   OR (r.codigo = 'VENTAS' AND p.modulo = 'ventas' AND p.accion = 'crear')
   OR (r.codigo = 'VENTAS' AND p.modulo = 'ventas' AND p.accion = 'editar')
   OR (r.codigo = 'VENTAS' AND p.modulo = 'reportes' AND p.accion = 'ver')
   OR (r.codigo = 'CONTADOR' AND p.modulo = 'compras' AND p.accion = 'ver')
   OR (r.codigo = 'CONTADOR' AND p.modulo = 'inventario' AND p.accion = 'ver')
   OR (r.codigo = 'CONTADOR' AND p.modulo = 'ventas' AND p.accion = 'ver')
   OR (r.codigo = 'CONTADOR' AND p.modulo = 'documentos' AND p.accion = 'ver')
   OR (r.codigo = 'CONTADOR' AND p.modulo = 'documentos' AND p.accion = 'crear')
   OR (r.codigo = 'CONTADOR' AND p.modulo = 'documentos' AND p.accion = 'editar')
   OR (r.codigo = 'CONTADOR' AND p.modulo = 'reportes' AND p.accion = 'ver')
   OR (r.codigo = 'CONTADOR' AND p.modulo = 'reportes' AND p.accion = 'crear')
   OR (r.codigo = 'CONTADOR' AND p.modulo = 'reportes' AND p.accion = 'editar');

INSERT IGNORE INTO tipo_documento (codigo, nombre, afecto_iva) VALUES
  (33, 'Factura electrónica', 1),
  (34, 'Factura no afecta o exenta electrónica', 0),
  (39, 'Boleta electrónica', 1),
  (41, 'Boleta exenta electrónica', 0),
  (46, 'Factura de compra electrónica', 1),
  (52, 'Guía de despacho electrónica', 1),
  (56, 'Nota de débito electrónica', 1),
  (61, 'Nota de crédito electrónica', 1);

-- 3. Usuarios (contraseña demo1234)
INSERT INTO usuario (id, empresa_id, rol_id, nombre, email, password_hash, activo, intentos_fallidos, bloqueado_hasta, ultimo_login, creado_en) VALUES
  (1, 1, (SELECT id FROM rol WHERE codigo = 'ADMIN'), 'Camila Rojas', 'admin@minimarket.cl', '$2a$12$4TjlLwDejGzanKKHkdzgTuNXR5uFyRZC4PbN9AitP9QRHmtxzeKoG', 1, 0, NULL, '2026-12-02 08:47:12', '2026-09-28 10:00:00'),
  (2, 1, (SELECT id FROM rol WHERE codigo = 'ADMINISTRATIVO'), 'Pedro Soto', 'administrativo@minimarket.cl', '$2a$12$4TjlLwDejGzanKKHkdzgTuNXR5uFyRZC4PbN9AitP9QRHmtxzeKoG', 1, 0, NULL, '2026-12-02 09:05:40', '2026-09-28 10:00:00'),
  (3, 1, (SELECT id FROM rol WHERE codigo = 'BODEGA'), 'Luis Araya', 'bodega@minimarket.cl', '$2a$12$4TjlLwDejGzanKKHkdzgTuNXR5uFyRZC4PbN9AitP9QRHmtxzeKoG', 1, 0, NULL, '2026-12-02 07:58:03', '2026-09-28 10:00:00'),
  (4, 1, (SELECT id FROM rol WHERE codigo = 'VENTAS'), 'Ana Muñoz', 'ventas@minimarket.cl', '$2a$12$4TjlLwDejGzanKKHkdzgTuNXR5uFyRZC4PbN9AitP9QRHmtxzeKoG', 1, 0, NULL, '2026-12-02 08:55:21', '2026-09-28 10:00:00'),
  (5, 1, (SELECT id FROM rol WHERE codigo = 'CONTADOR'), 'Marta Vera', 'contador@minimarket.cl', '$2a$12$4TjlLwDejGzanKKHkdzgTuNXR5uFyRZC4PbN9AitP9QRHmtxzeKoG', 1, 0, NULL, '2026-12-01 18:10:44', '2026-09-28 10:00:00'),
  (6, 1, (SELECT id FROM rol WHERE codigo = 'VENTAS'), 'Jorge Fuentes', 'jorge.fuentes@minimarket.cl', '$2a$12$4TjlLwDejGzanKKHkdzgTuNXR5uFyRZC4PbN9AitP9QRHmtxzeKoG', 1, 3, '2026-12-31 23:59:59', '2026-11-29 19:02:10', '2026-09-28 10:00:00'),
  (7, 1, (SELECT id FROM rol WHERE codigo = 'BODEGA'), 'Rosa Pizarro', 'rosa.pizarro@minimarket.cl', '$2a$12$4TjlLwDejGzanKKHkdzgTuNXR5uFyRZC4PbN9AitP9QRHmtxzeKoG', 0, 0, NULL, '2026-10-30 17:45:00', '2026-09-28 10:00:00');

-- 4. Bodegas, categorías y parámetros
INSERT INTO bodega (id, empresa_id, nombre, ubicacion, activa) VALUES
  (1, 1, 'Sala de ventas', 'Local, Av. Los Pajaritos 2450, Maipú', 1),
  (2, 1, 'Bodega trasera', 'Patio posterior del local', 1);

INSERT INTO categoria (id, empresa_id, nombre) VALUES
  (1, 1, 'Lácteos'),
  (2, 1, 'Abarrotes'),
  (3, 1, 'Bebidas'),
  (4, 1, 'Panadería'),
  (5, 1, 'Limpieza'),
  (6, 1, 'Conservas'),
  (7, 1, 'Snacks'),
  (8, 1, 'Legumbres'),
  (9, 1, 'Huevos'),
  (10, 1, 'Bebidas alcohólicas');

INSERT INTO parametro_empresa (id, empresa_id, clave, valor, descripcion) VALUES
  (1, 1, 'dias_alerta_vencimiento', '7', 'Días de anticipación para avisar productos por vencer'),
  (2, 1, 'umbral_sobrestock_pct', '120', 'Porcentaje sobre el stock máximo para alertar sobrestock'),
  (3, 1, 'nombre_fantasia', 'Minimarket Don Lucho', 'Nombre comercial que se muestra en reportes'),
  (4, 1, 'tasa_iva_pct', '19', 'Tasa de IVA vigente'),
  (5, 1, 'max_intentos_login', '3', 'Intentos fallidos antes de bloquear la cuenta'),
  (6, 1, 'minutos_bloqueo', '15', 'Minutos que dura el bloqueo por intentos fallidos'),
  (7, 1, 'dias_vigencia_cotizacion', '15', 'Vigencia por defecto de una cotización'),
  (8, 1, 'bodega_venta_id', '1', 'Bodega desde la que descuenta stock el punto de venta');

-- 5. Productos
INSERT INTO producto (id, empresa_id, categoria_id, codigo, codigo_barras, nombre, descripcion, unidad_medida, costo_promedio, precio_venta, afecto_iva, stock_minimo, stock_maximo, controla_vencimiento, activo, creado_en) VALUES
  (1, 1, 1, 'P0001', '7801234000018', 'Leche entera 1L', NULL, 'UN', 780, 1090, 1, 30, 120, 1, 1, '2026-09-30 15:00:00'),
  (2, 1, 2, 'P0002', '7801234000025', 'Arroz grado 1 1kg', NULL, 'UN', 1050, 1490, 1, 25, 200, 0, 1, '2026-09-30 15:00:00'),
  (3, 1, 2, 'P0003', '7801234000032', 'Aceite maravilla 900ml', NULL, 'UN', 1900, 2590, 1, 20, 100, 0, 1, '2026-09-30 15:00:00'),
  (4, 1, 3, 'P0004', '7801234000049', 'Bebida cola 2L', NULL, 'UN', 1600, 2290, 1, 40, 150, 0, 1, '2026-09-30 15:00:00'),
  (5, 1, 4, 'P0005', '7801234000056', 'Pan de molde blanco 600g', NULL, 'UN', 1500, 2190, 1, 12, 50, 1, 1, '2026-09-30 15:00:00'),
  (6, 1, 1, 'P0006', '7801234000063', 'Yogurt batido frutilla 150g', NULL, 'UN', 320, 490, 1, 20, 80, 1, 1, '2026-09-30 15:00:00'),
  (7, 1, 2, 'P0007', '7801234000070', 'Fideos espagueti 400g', NULL, 'UN', 600, 890, 1, 30, 150, 0, 1, '2026-09-30 15:00:00'),
  (8, 1, 5, 'P0008', '7801234000087', 'Detergente líquido 3L', NULL, 'UN', 4800, 6990, 1, 10, 60, 0, 1, '2026-09-30 15:00:00'),
  (9, 1, 2, 'P0009', '7801234000094', 'Azúcar granulada 1kg', NULL, 'UN', 900, 1290, 1, 30, 150, 0, 1, '2026-09-30 15:00:00'),
  (10, 1, 2, 'P0010', '7801234000100', 'Harina sin polvos de hornear 1kg', NULL, 'UN', 750, 1090, 1, 20, 100, 0, 1, '2026-09-30 15:00:00'),
  (11, 1, 2, 'P0011', '7801234000117', 'Té negro 100 bolsitas', NULL, 'UN', 1700, 2490, 1, 10, 60, 0, 1, '2026-09-30 15:00:00'),
  (12, 1, 2, 'P0012', '7801234000124', 'Café instantáneo 170g', NULL, 'UN', 3900, 5490, 1, 8, 40, 0, 1, '2026-09-30 15:00:00'),
  (13, 1, 1, 'P0013', '7801234000131', 'Mantequilla con sal 250g', NULL, 'UN', 1800, 2590, 1, 15, 60, 1, 1, '2026-09-30 15:00:00'),
  (14, 1, 1, 'P0014', '7801234000148', 'Queso gauda laminado 250g', NULL, 'UN', 2600, 3690, 1, 10, 40, 1, 1, '2026-09-30 15:00:00'),
  (15, 1, 9, 'P0015', '7801234000155', 'Huevos color 12 unidades', NULL, 'UN', 2900, 3990, 1, 20, 80, 1, 1, '2026-09-30 15:00:00'),
  (16, 1, 3, 'P0016', '7801234000162', 'Agua mineral sin gas 1,6L', NULL, 'UN', 550, 890, 1, 30, 150, 0, 1, '2026-09-30 15:00:00'),
  (17, 1, 3, 'P0017', '7801234000179', 'Néctar durazno 1,5L', NULL, 'UN', 900, 1390, 1, 20, 100, 0, 1, '2026-09-30 15:00:00'),
  (18, 1, 5, 'P0018', '7801234000186', 'Papel higiénico doble hoja 4 rollos', NULL, 'UN', 1900, 2790, 1, 15, 80, 0, 1, '2026-09-30 15:00:00'),
  (19, 1, 5, 'P0019', '7801234000193', 'Lavalozas concentrado 750ml', NULL, 'UN', 1200, 1890, 1, 10, 60, 0, 1, '2026-09-30 15:00:00'),
  (20, 1, 6, 'P0020', '7801234000209', 'Atún lomitos en agua 160g', NULL, 'UN', 1300, 1890, 1, 20, 100, 0, 1, '2026-09-30 15:00:00'),
  (21, 1, 8, 'P0021', '7801234000216', 'Porotos negros 1kg', NULL, 'UN', 1600, 2390, 1, 10, 50, 0, 1, '2026-09-30 15:00:00'),
  (22, 1, 8, 'P0022', '7801234000223', 'Lentejas 6mm 1kg', NULL, 'UN', 1500, 2190, 1, 10, 50, 0, 1, '2026-09-30 15:00:00'),
  (23, 1, 7, 'P0023', '7801234000230', 'Galletas de vino 150g', NULL, 'UN', 450, 690, 1, 30, 120, 0, 1, '2026-09-30 15:00:00'),
  (24, 1, 7, 'P0024', '7801234000247', 'Papas fritas corte americano 230g', NULL, 'UN', 1500, 2290, 1, 20, 80, 0, 1, '2026-09-30 15:00:00'),
  (25, 1, 10, 'P0025', '7801234000254', 'Cerveza lager lata 470ml', NULL, 'UN', 750, 1190, 1, 48, 240, 0, 1, '2026-09-30 15:00:00'),
  (26, 1, 3, 'P0026', '7801234000261', 'Jugo en polvo naranja 35g (descontinuado)', NULL, 'UN', 150, 250, 1, 0, NULL, 0, 0, '2026-09-30 15:00:00');

-- 6. Clientes y proveedores
INSERT INTO cliente (id, empresa_id, rut, razon_social, email, telefono, direccion, activo, creado_en) VALUES
  (1, 1, '76123456-0', 'Almacén Don Pepe Ltda.', 'compras@almacendonpepe.cl', '+56 9 8123 4567', 'Calle Esquina Blanca 455, Maipú', 1, '2026-10-01 10:00:00'),
  (2, 1, '77555222-0', 'Panadería Sol Ltda.', 'pedidos@panaderiasol.cl', '+56 2 2557 1120', 'Av. 5 de Abril 3120, Estación Central', 1, '2026-10-01 10:00:00'),
  (3, 1, '65100200-1', 'Corporación Educacional Los Aromos (Casino)', 'casino@colegiolosaromos.cl', '+56 2 2744 9010', 'Av. Lo Errázuriz 1800, Cerrillos', 1, '2026-10-01 10:00:00'),
  (4, 1, '76345678-1', 'Restaurante El Fogón SpA', 'administracion@elfogon.cl', '+56 9 7654 3210', 'Av. Pajaritos 1987, Maipú', 1, '2026-10-01 10:00:00'),
  (5, 1, '76234567-6', 'Jardín Infantil Pequeños Pasos SpA', 'direccion@pequenospasos.cl', '+56 2 2531 7788', 'Pasaje Los Talaveras 233, Maipú', 1, '2026-10-01 10:00:00'),
  (6, 1, '77012345-3', 'Botillería La Esquina Ltda.', 'botilleria.laesquina@gmail.com', '+56 9 6611 2233', 'Av. Américo Vespucio 1450, Pudahuel', 1, '2026-10-01 10:00:00'),
  (7, 1, '76458901-7', 'Comercial Santa Rosa Ltda.', 'contacto@comsantarosa.cl', '+56 2 2638 4400', 'Santa Rosa 2201, Santiago', 1, '2026-10-01 10:00:00'),
  (8, 1, '15876432-6', 'María José González Tapia', 'mjgonzalez.t@gmail.com', '+56 9 9345 1276', 'Los Aromos 1180, Maipú', 1, '2026-10-01 10:00:00');

INSERT INTO proveedor (id, empresa_id, rut, razon_social, contacto_nombre, email, telefono, direccion, dias_pago, activo, creado_en) VALUES
  (1, 1, '76555123-4', 'Lácteos del Sur S.A.', 'Rodrigo Henríquez', 'ventas@lacteosdelsur.cl', '+56 64 223 4410', 'Ruta U-55 km 3, Osorno', 30, 1, '2026-10-01 10:00:00'),
  (2, 1, '77123456-9', 'Distribuidora Andina Ltda.', 'Paola Cárdenas', 'pcardenas@distandina.cl', '+56 2 2948 1200', 'Av. Presidente Eduardo Frei Montalva 9950, Quilicura', 45, 1, '2026-10-01 10:00:00'),
  (3, 1, '78111222-4', 'Bebidas Pacífico S.A.', 'Mauricio Lagos', 'mlagos@bebidaspacifico.cl', '+56 2 2641 7000', 'Camino Lo Boza 120, Pudahuel', 30, 1, '2026-10-01 10:00:00'),
  (4, 1, '76987654-5', 'Panificadora Trigal SpA', 'Hernán Olivares', 'pedidos@trigal.cl', '+56 2 2859 3344', 'Av. Portales 655, San Bernardo', 15, 1, '2026-10-01 10:00:00'),
  (5, 1, '77890123-4', 'Comercial Limpiomax Ltda.', 'Carolina Ríos', 'ventas@limpiomax.cl', '+56 2 2738 5520', 'Camino a Noviciado 4300, Lampa', 30, 1, '2026-10-01 10:00:00'),
  (6, 1, '77654321-7', 'Importadora del Mar SpA', 'Felipe Navarro', 'fnavarro@importadoradelmar.cl', '+56 35 221 8890', 'Av. Barros Luco 1890, San Antonio', 60, 1, '2026-10-01 10:00:00');

-- 7. Importaciones de archivos (XML DTE y RCV)
INSERT INTO importacion_archivo (id, empresa_id, usuario_id, tipo, nombre_archivo, hash_sha256, periodo, registros_total, registros_ok, registros_error, fecha) VALUES
  (1, 1, 2, 'XML_DTE', 'dte_compras_2026-10.zip', 'cf83b79bf604c82739acd9d1b3fcbe6ae5f5166d8b7a543fe12b46241cb3cf33', '2026-10', 3, 3, 0, '2026-11-03 10:12:00'),
  (2, 1, 2, 'XML_DTE', 'dte_compras_2026-11.zip', '816e35ddee25384a845c6373ea267cdea6ffb08f27be295a64b26a2f00bcbc39', '2026-11', 9, 8, 1, '2026-12-01 16:40:00'),
  (3, 1, 5, 'RCV_COMPRAS', 'rcv_compras_2026-10.csv', '24096232ba8dd58ad269f1be19772f2f5353e04d58dc57911557df1895ec8adb', '2026-10', 2, 2, 0, '2026-11-05 09:30:00'),
  (4, 1, 5, 'RCV_COMPRAS', 'rcv_compras_2026-11.csv', 'b5963237b47666f4bb0c3231508b8fc69e696556c83b88bbf6f15cb45ed9677f', '2026-11', 11, 9, 2, '2026-12-02 10:05:00'),
  (5, 1, 5, 'RCV_VENTAS', 'rcv_ventas_2026-11.csv', 'cd1caaccc4173d3c67f6bd6e5ab937afde89b3d733ceeb310c25bf99bc578865', '2026-11', 5, 5, 0, '2026-12-02 10:07:00'),
  (6, 1, 2, 'XML_DTE', 'dte_ventas_emitidas_2026-10_2026-12.zip', '38325c6226dfe9a6fc3055318afb7113e17463215025f67ba43dad1127147919', NULL, 7, 7, 0, '2026-12-01 17:00:00'),
  (7, 1, 5, 'RCV_VENTAS', 'rcv_ventas_2026-10.csv', '76cb8745822ee77e5b2537ce0ce3136160c0b714c7a7af9111e9bff64e471160', '2026-10', 1, 1, 0, '2026-11-05 09:35:00');

INSERT INTO importacion_error (id, importacion_id, linea, codigo_error, mensaje) VALUES
  (1, 2, NULL, 'FOLIO_DUPLICADO', 'El folio 8841 (tipo 33) de 77123456-9 ya fue importado'),
  (2, 4, 7, 'RUT_INVALIDO', 'El RUT 76123450-K no cumple el dígito verificador'),
  (3, 4, 11, 'FORMATO', 'Falta el monto neto');

-- 8. Documentos tributarios
INSERT INTO documento_tributario (id, empresa_id, origen, tipo_documento, folio, rut_emisor, rut_receptor, proveedor_id, cliente_id, fecha_emision, monto_neto, monto_exento, monto_iva, monto_total, xml_contenido, estado, importacion_id, creado_en) VALUES
  (1, 1, 'COMPRA', 33, 20118, '76555123-4', '76812345-4', 1, NULL, '2026-10-22', 199680, 0, 37939, 237619, '<?xml version="1.0" encoding="UTF-8"?>
<DTE version="1.0"><Documento ID="T33F20118"><Encabezado><IdDoc><TipoDTE>33</TipoDTE><Folio>20118</Folio><FchEmis>2026-10-22</FchEmis></IdDoc><Emisor><RUTEmisor>76555123-4</RUTEmisor><RznSoc>Lácteos del Sur S.A.</RznSoc></Emisor><Receptor><RUTRecep>76812345-4</RUTRecep><RznSocRecep>Minimarket Don Lucho SpA</RznSocRecep></Receptor><Totales><MntNeto>199680</MntNeto><TasaIVA>19</TasaIVA><IVA>37939</IVA><MntTotal>237619</MntTotal></Totales></Encabezado><Detalle><NroLinDet>1</NroLinDet><NmbItem>Leche entera 1L</NmbItem><QtyItem>96</QtyItem><PrcItem>780</PrcItem><MontoItem>74880</MontoItem></Detalle><Detalle><NroLinDet>2</NroLinDet><NmbItem>Yogurt batido frutilla 150g</NmbItem><QtyItem>60</QtyItem><PrcItem>320</PrcItem><MontoItem>19200</MontoItem></Detalle><Detalle><NroLinDet>3</NroLinDet><NmbItem>Mantequilla con sal 250g</NmbItem><QtyItem>24</QtyItem><PrcItem>1800</PrcItem><MontoItem>43200</MontoItem></Detalle><Detalle><NroLinDet>4</NroLinDet><NmbItem>Queso gauda laminado 250g</NmbItem><QtyItem>24</QtyItem><PrcItem>2600</PrcItem><MontoItem>62400</MontoItem></Detalle></Documento></DTE>', 'VINCULADO', 1, '2026-11-03 10:12:00'),
  (2, 1, 'COMPRA', 33, 5521, '77890123-4', '76812345-4', 5, NULL, '2026-10-27', 212400, 0, 40356, 252756, '<?xml version="1.0" encoding="UTF-8"?>
<DTE version="1.0"><Documento ID="T33F5521"><Encabezado><IdDoc><TipoDTE>33</TipoDTE><Folio>5521</Folio><FchEmis>2026-10-27</FchEmis></IdDoc><Emisor><RUTEmisor>77890123-4</RUTEmisor><RznSoc>Comercial Limpiomax Ltda.</RznSoc></Emisor><Receptor><RUTRecep>76812345-4</RUTRecep><RznSocRecep>Minimarket Don Lucho SpA</RznSocRecep></Receptor><Totales><MntNeto>212400</MntNeto><TasaIVA>19</TasaIVA><IVA>40356</IVA><MntTotal>252756</MntTotal></Totales></Encabezado><Detalle><NroLinDet>1</NroLinDet><NmbItem>Detergente líquido 3L</NmbItem><QtyItem>24</QtyItem><PrcItem>4800</PrcItem><MontoItem>115200</MontoItem></Detalle><Detalle><NroLinDet>2</NroLinDet><NmbItem>Papel higiénico doble hoja 4 rollos</NmbItem><QtyItem>36</QtyItem><PrcItem>1900</PrcItem><MontoItem>68400</MontoItem></Detalle><Detalle><NroLinDet>3</NroLinDet><NmbItem>Lavalozas concentrado 750ml</NmbItem><QtyItem>24</QtyItem><PrcItem>1200</PrcItem><MontoItem>28800</MontoItem></Detalle></Documento></DTE>', 'VINCULADO', 1, '2026-11-03 10:12:00'),
  (3, 1, 'COMPRA', 33, 1290, '78111222-4', '76812345-4', 3, NULL, '2026-11-04', 268200, 0, 50958, 319158, '<?xml version="1.0" encoding="UTF-8"?>
<DTE version="1.0"><Documento ID="T33F1290"><Encabezado><IdDoc><TipoDTE>33</TipoDTE><Folio>1290</Folio><FchEmis>2026-11-04</FchEmis></IdDoc><Emisor><RUTEmisor>78111222-4</RUTEmisor><RznSoc>Bebidas Pacífico S.A.</RznSoc></Emisor><Receptor><RUTRecep>76812345-4</RUTRecep><RznSocRecep>Minimarket Don Lucho SpA</RznSocRecep></Receptor><Totales><MntNeto>268200</MntNeto><TasaIVA>19</TasaIVA><IVA>50958</IVA><MntTotal>319158</MntTotal></Totales></Encabezado><Detalle><NroLinDet>1</NroLinDet><NmbItem>Bebida cola 2L</NmbItem><QtyItem>120</QtyItem><PrcItem>1600</PrcItem><MontoItem>192000</MontoItem></Detalle><Detalle><NroLinDet>2</NroLinDet><NmbItem>Agua mineral sin gas 1,6L</NmbItem><QtyItem>60</QtyItem><PrcItem>550</PrcItem><MontoItem>33000</MontoItem></Detalle><Detalle><NroLinDet>3</NroLinDet><NmbItem>Néctar durazno 1,5L</NmbItem><QtyItem>48</QtyItem><PrcItem>900</PrcItem><MontoItem>43200</MontoItem></Detalle></Documento></DTE>', 'VINCULADO', 2, '2026-12-01 16:40:00'),
  (4, 1, 'COMPRA', 33, 8841, '77123456-9', '76812345-4', 2, NULL, '2026-11-10', 90000, 0, 17100, 107100, '<?xml version="1.0" encoding="UTF-8"?>
<DTE version="1.0"><Documento ID="T33F8841"><Encabezado><IdDoc><TipoDTE>33</TipoDTE><Folio>8841</Folio><FchEmis>2026-11-10</FchEmis></IdDoc><Emisor><RUTEmisor>77123456-9</RUTEmisor><RznSoc>Distribuidora Andina Ltda.</RznSoc></Emisor><Receptor><RUTRecep>76812345-4</RUTRecep><RznSocRecep>Minimarket Don Lucho SpA</RznSocRecep></Receptor><Totales><MntNeto>90000</MntNeto><TasaIVA>19</TasaIVA><IVA>17100</IVA><MntTotal>107100</MntTotal></Totales></Encabezado><Detalle><NroLinDet>1</NroLinDet><NmbItem>Arroz grado 1 1kg</NmbItem><QtyItem>20</QtyItem><PrcItem>1050</PrcItem><MontoItem>21000</MontoItem></Detalle><Detalle><NroLinDet>2</NroLinDet><NmbItem>Fideos espagueti 400g</NmbItem><QtyItem>40</QtyItem><PrcItem>600</PrcItem><MontoItem>24000</MontoItem></Detalle><Detalle><NroLinDet>3</NroLinDet><NmbItem>Azúcar granulada 1kg</NmbItem><QtyItem>50</QtyItem><PrcItem>900</PrcItem><MontoItem>45000</MontoItem></Detalle></Documento></DTE>', 'VINCULADO', 2, '2026-12-01 16:40:00'),
  (5, 1, 'COMPRA', 33, 3307, '76987654-5', '76812345-4', 4, NULL, '2026-11-10', 132000, 0, 25080, 157080, '<?xml version="1.0" encoding="UTF-8"?>
<DTE version="1.0"><Documento ID="T33F3307"><Encabezado><IdDoc><TipoDTE>33</TipoDTE><Folio>3307</Folio><FchEmis>2026-11-10</FchEmis></IdDoc><Emisor><RUTEmisor>76987654-5</RUTEmisor><RznSoc>Panificadora Trigal SpA</RznSoc></Emisor><Receptor><RUTRecep>76812345-4</RUTRecep><RznSocRecep>Minimarket Don Lucho SpA</RznSocRecep></Receptor><Totales><MntNeto>132000</MntNeto><TasaIVA>19</TasaIVA><IVA>25080</IVA><MntTotal>157080</MntTotal></Totales></Encabezado><Detalle><NroLinDet>1</NroLinDet><NmbItem>Pan de molde blanco 600g</NmbItem><QtyItem>30</QtyItem><PrcItem>1500</PrcItem><MontoItem>45000</MontoItem></Detalle><Detalle><NroLinDet>2</NroLinDet><NmbItem>Huevos color 12 unidades</NmbItem><QtyItem>30</QtyItem><PrcItem>2900</PrcItem><MontoItem>87000</MontoItem></Detalle></Documento></DTE>', 'VINCULADO', 2, '2026-12-01 16:40:00'),
  (6, 1, 'COMPRA', 33, 20342, '76555123-4', '76812345-4', 1, NULL, '2026-11-24', 52800, 0, 10032, 62832, '<?xml version="1.0" encoding="UTF-8"?>
<DTE version="1.0"><Documento ID="T33F20342"><Encabezado><IdDoc><TipoDTE>33</TipoDTE><Folio>20342</Folio><FchEmis>2026-11-24</FchEmis></IdDoc><Emisor><RUTEmisor>76555123-4</RUTEmisor><RznSoc>Lácteos del Sur S.A.</RznSoc></Emisor><Receptor><RUTRecep>76812345-4</RUTRecep><RznSocRecep>Minimarket Don Lucho SpA</RznSocRecep></Receptor><Totales><MntNeto>52800</MntNeto><TasaIVA>19</TasaIVA><IVA>10032</IVA><MntTotal>62832</MntTotal></Totales></Encabezado><Detalle><NroLinDet>1</NroLinDet><NmbItem>Leche entera 1L</NmbItem><QtyItem>48</QtyItem><PrcItem>780</PrcItem><MontoItem>37440</MontoItem></Detalle><Detalle><NroLinDet>2</NroLinDet><NmbItem>Yogurt batido frutilla 150g</NmbItem><QtyItem>48</QtyItem><PrcItem>320</PrcItem><MontoItem>15360</MontoItem></Detalle></Documento></DTE>', 'VINCULADO', 2, '2026-12-01 16:40:00'),
  (7, 1, 'COMPRA', 33, 8902, '77123456-9', '76812345-4', 2, NULL, '2026-11-26', 138900, 0, 26391, 165291, '<?xml version="1.0" encoding="UTF-8"?>
<DTE version="1.0"><Documento ID="T33F8902"><Encabezado><IdDoc><TipoDTE>33</TipoDTE><Folio>8902</Folio><FchEmis>2026-11-26</FchEmis></IdDoc><Emisor><RUTEmisor>77123456-9</RUTEmisor><RznSoc>Distribuidora Andina Ltda.</RznSoc></Emisor><Receptor><RUTRecep>76812345-4</RUTRecep><RznSocRecep>Minimarket Don Lucho SpA</RznSocRecep></Receptor><Totales><MntNeto>138900</MntNeto><TasaIVA>19</TasaIVA><IVA>26391</IVA><MntTotal>165291</MntTotal></Totales></Encabezado><Detalle><NroLinDet>1</NroLinDet><NmbItem>Porotos negros 1kg</NmbItem><QtyItem>12</QtyItem><PrcItem>1600</PrcItem><MontoItem>19200</MontoItem></Detalle><Detalle><NroLinDet>2</NroLinDet><NmbItem>Lentejas 6mm 1kg</NmbItem><QtyItem>20</QtyItem><PrcItem>1500</PrcItem><MontoItem>30000</MontoItem></Detalle><Detalle><NroLinDet>3</NroLinDet><NmbItem>Café instantáneo 170g</NmbItem><QtyItem>12</QtyItem><PrcItem>3900</PrcItem><MontoItem>46800</MontoItem></Detalle><Detalle><NroLinDet>4</NroLinDet><NmbItem>Té negro 100 bolsitas</NmbItem><QtyItem>12</QtyItem><PrcItem>1700</PrcItem><MontoItem>20400</MontoItem></Detalle><Detalle><NroLinDet>5</NroLinDet><NmbItem>Harina sin polvos de hornear 1kg</NmbItem><QtyItem>30</QtyItem><PrcItem>750</PrcItem><MontoItem>22500</MontoItem></Detalle></Documento></DTE>', 'VINCULADO', 2, '2026-12-01 16:40:00'),
  (8, 1, 'COMPRA', 33, 3398, '76987654-5', '76812345-4', 4, NULL, '2026-11-28', 109500, 0, 20805, 130305, '<?xml version="1.0" encoding="UTF-8"?>
<DTE version="1.0"><Documento ID="T33F3398"><Encabezado><IdDoc><TipoDTE>33</TipoDTE><Folio>3398</Folio><FchEmis>2026-11-28</FchEmis></IdDoc><Emisor><RUTEmisor>76987654-5</RUTEmisor><RznSoc>Panificadora Trigal SpA</RznSoc></Emisor><Receptor><RUTRecep>76812345-4</RUTRecep><RznSocRecep>Minimarket Don Lucho SpA</RznSocRecep></Receptor><Totales><MntNeto>109500</MntNeto><TasaIVA>19</TasaIVA><IVA>20805</IVA><MntTotal>130305</MntTotal></Totales></Encabezado><Detalle><NroLinDet>1</NroLinDet><NmbItem>Pan de molde blanco 600g</NmbItem><QtyItem>15</QtyItem><PrcItem>1500</PrcItem><MontoItem>22500</MontoItem></Detalle><Detalle><NroLinDet>2</NroLinDet><NmbItem>Huevos color 12 unidades</NmbItem><QtyItem>30</QtyItem><PrcItem>2900</PrcItem><MontoItem>87000</MontoItem></Detalle></Documento></DTE>', 'VINCULADO', 2, '2026-12-01 16:40:00'),
  (9, 1, 'COMPRA', 61, 441, '78111222-4', '76812345-4', 3, NULL, '2026-11-06', 9600, 0, 1824, 11424, '<?xml version="1.0" encoding="UTF-8"?>
<DTE version="1.0"><Documento ID="T61F441"><Encabezado><IdDoc><TipoDTE>61</TipoDTE><Folio>441</Folio><FchEmis>2026-11-06</FchEmis></IdDoc><Emisor><RUTEmisor>78111222-4</RUTEmisor><RznSoc>Bebidas Pacífico S.A.</RznSoc></Emisor><Receptor><RUTRecep>76812345-4</RUTRecep><RznSocRecep>Minimarket Don Lucho SpA</RznSocRecep></Receptor><Totales><MntNeto>9600</MntNeto><TasaIVA>19</TasaIVA><IVA>1824</IVA><MntTotal>11424</MntTotal></Totales></Encabezado><Detalle><NroLinDet>1</NroLinDet><NmbItem>Bebida cola 2L (devolución por daño)</NmbItem><QtyItem>6</QtyItem><PrcItem>1600</PrcItem><MontoItem>9600</MontoItem></Detalle></Documento></DTE>', 'VINCULADO', 2, '2026-12-01 16:40:00'),
  (10, 1, 'COMPRA', 52, 20331, '76555123-4', '76812345-4', 1, NULL, '2026-11-24', 52800, 0, 10032, 62832, '<?xml version="1.0" encoding="UTF-8"?>
<DTE version="1.0"><Documento ID="T52F20331"><Encabezado><IdDoc><TipoDTE>52</TipoDTE><Folio>20331</Folio><FchEmis>2026-11-24</FchEmis></IdDoc><Emisor><RUTEmisor>76555123-4</RUTEmisor><RznSoc>Lácteos del Sur S.A.</RznSoc></Emisor><Receptor><RUTRecep>76812345-4</RUTRecep><RznSocRecep>Minimarket Don Lucho SpA</RznSocRecep></Receptor><Totales><MntNeto>52800</MntNeto><TasaIVA>19</TasaIVA><IVA>10032</IVA><MntTotal>62832</MntTotal></Totales></Encabezado><Detalle><NroLinDet>1</NroLinDet><NmbItem>Leche entera 1L</NmbItem><QtyItem>48</QtyItem><PrcItem>780</PrcItem><MontoItem>37440</MontoItem></Detalle><Detalle><NroLinDet>2</NroLinDet><NmbItem>Yogurt batido frutilla 150g</NmbItem><QtyItem>48</QtyItem><PrcItem>320</PrcItem><MontoItem>15360</MontoItem></Detalle></Documento></DTE>', 'IMPORTADO', 2, '2026-12-01 16:40:00');

INSERT INTO documento_tributario (id, empresa_id, origen, tipo_documento, folio, rut_emisor, rut_receptor, proveedor_id, cliente_id, fecha_emision, monto_neto, monto_exento, monto_iva, monto_total, xml_contenido, estado, importacion_id, creado_en) VALUES
  (11, 1, 'COMPRA', 33, 5530, '77890123-4', '76812345-4', 5, NULL, '2026-10-28', 57600, 0, 10944, 68544, '<?xml version="1.0" encoding="UTF-8"?>
<DTE version="1.0"><Documento ID="T33F5530"><Encabezado><IdDoc><TipoDTE>33</TipoDTE><Folio>5530</Folio><FchEmis>2026-10-28</FchEmis></IdDoc><Emisor><RUTEmisor>77890123-4</RUTEmisor><RznSoc>Comercial Limpiomax Ltda.</RznSoc></Emisor><Receptor><RUTRecep>76812345-4</RUTRecep><RznSocRecep>Minimarket Don Lucho SpA</RznSocRecep></Receptor><Totales><MntNeto>57600</MntNeto><TasaIVA>19</TasaIVA><IVA>10944</IVA><MntTotal>68544</MntTotal></Totales></Encabezado><Detalle><NroLinDet>1</NroLinDet><NmbItem>Detergente líquido 3L</NmbItem><QtyItem>12</QtyItem><PrcItem>4800</PrcItem><MontoItem>57600</MontoItem></Detalle></Documento></DTE>', 'ANULADO', 1, '2026-11-03 10:12:00'),
  (12, 1, 'VENTA', 33, 1501, '76812345-4', '76123456-0', NULL, 1, '2026-10-27', 43899, 0, 8341, 52240, '<?xml version="1.0" encoding="UTF-8"?>
<DTE version="1.0"><Documento ID="T33F1501"><Encabezado><IdDoc><TipoDTE>33</TipoDTE><Folio>1501</Folio><FchEmis>2026-10-27</FchEmis></IdDoc><Emisor><RUTEmisor>76812345-4</RUTEmisor><RznSoc>Minimarket Don Lucho SpA</RznSoc></Emisor><Receptor><RUTRecep>76123456-0</RUTRecep><RznSocRecep>Almacén Don Pepe Ltda.</RznSocRecep></Receptor><Totales><MntNeto>43899</MntNeto><TasaIVA>19</TasaIVA><IVA>8341</IVA><MntTotal>52240</MntTotal></Totales></Encabezado><Detalle><NroLinDet>1</NroLinDet><NmbItem>Leche entera 1L</NmbItem><QtyItem>20</QtyItem><PrcItem>916</PrcItem><MontoItem>18320</MontoItem></Detalle><Detalle><NroLinDet>2</NroLinDet><NmbItem>Arroz grado 1 1kg</NmbItem><QtyItem>10</QtyItem><PrcItem>1252</PrcItem><MontoItem>12520</MontoItem></Detalle><Detalle><NroLinDet>3</NroLinDet><NmbItem>Aceite maravilla 900ml</NmbItem><QtyItem>6</QtyItem><PrcItem>2176</PrcItem><MontoItem>13056</MontoItem></Detalle></Documento></DTE>', 'VINCULADO', 6, '2026-12-01 17:00:00'),
  (13, 1, 'VENTA', 33, 1502, '76812345-4', '77555222-0', NULL, 2, '2026-11-05', 53059, 0, 10081, 63140, '<?xml version="1.0" encoding="UTF-8"?>
<DTE version="1.0"><Documento ID="T33F1502"><Encabezado><IdDoc><TipoDTE>33</TipoDTE><Folio>1502</Folio><FchEmis>2026-11-05</FchEmis></IdDoc><Emisor><RUTEmisor>76812345-4</RUTEmisor><RznSoc>Minimarket Don Lucho SpA</RznSoc></Emisor><Receptor><RUTRecep>77555222-0</RUTRecep><RznSocRecep>Panadería Sol Ltda.</RznSocRecep></Receptor><Totales><MntNeto>53059</MntNeto><TasaIVA>19</TasaIVA><IVA>10081</IVA><MntTotal>63140</MntTotal></Totales></Encabezado><Detalle><NroLinDet>1</NroLinDet><NmbItem>Azúcar granulada 1kg</NmbItem><QtyItem>20</QtyItem><PrcItem>1084</PrcItem><MontoItem>21680</MontoItem></Detalle><Detalle><NroLinDet>2</NroLinDet><NmbItem>Harina sin polvos de hornear 1kg</NmbItem><QtyItem>20</QtyItem><PrcItem>916</PrcItem><MontoItem>18320</MontoItem></Detalle><Detalle><NroLinDet>3</NroLinDet><NmbItem>Mantequilla con sal 250g</NmbItem><QtyItem>6</QtyItem><PrcItem>2176</PrcItem><MontoItem>13056</MontoItem></Detalle></Documento></DTE>', 'VINCULADO', 6, '2026-12-01 17:00:00'),
  (14, 1, 'VENTA', 33, 1503, '76812345-4', '76345678-1', NULL, 4, '2026-11-10', 57378, 0, 10902, 68280, '<?xml version="1.0" encoding="UTF-8"?>
<DTE version="1.0"><Documento ID="T33F1503"><Encabezado><IdDoc><TipoDTE>33</TipoDTE><Folio>1503</Folio><FchEmis>2026-11-10</FchEmis></IdDoc><Emisor><RUTEmisor>76812345-4</RUTEmisor><RznSoc>Minimarket Don Lucho SpA</RznSoc></Emisor><Receptor><RUTRecep>76345678-1</RUTRecep><RznSocRecep>Restaurante El Fogón SpA</RznSocRecep></Receptor><Totales><MntNeto>57378</MntNeto><TasaIVA>19</TasaIVA><IVA>10902</IVA><MntTotal>68280</MntTotal></Totales></Encabezado><Detalle><NroLinDet>1</NroLinDet><NmbItem>Aceite maravilla 900ml</NmbItem><QtyItem>10</QtyItem><PrcItem>2176</PrcItem><MontoItem>21760</MontoItem></Detalle><Detalle><NroLinDet>2</NroLinDet><NmbItem>Arroz grado 1 1kg</NmbItem><QtyItem>10</QtyItem><PrcItem>1252</PrcItem><MontoItem>12520</MontoItem></Detalle><Detalle><NroLinDet>3</NroLinDet><NmbItem>Bebida cola 2L</NmbItem><QtyItem>12</QtyItem><PrcItem>1924</PrcItem><MontoItem>23088</MontoItem></Detalle></Documento></DTE>', 'VINCULADO', 6, '2026-12-01 17:00:00'),
  (15, 1, 'VENTA', 33, 1504, '76812345-4', '77012345-3', NULL, 6, '2026-11-18', 37109, 0, 7051, 44160, '<?xml version="1.0" encoding="UTF-8"?>
<DTE version="1.0"><Documento ID="T33F1504"><Encabezado><IdDoc><TipoDTE>33</TipoDTE><Folio>1504</Folio><FchEmis>2026-11-18</FchEmis></IdDoc><Emisor><RUTEmisor>76812345-4</RUTEmisor><RznSoc>Minimarket Don Lucho SpA</RznSoc></Emisor><Receptor><RUTRecep>77012345-3</RUTRecep><RznSocRecep>Botillería La Esquina Ltda.</RznSocRecep></Receptor><Totales><MntNeto>37109</MntNeto><TasaIVA>19</TasaIVA><IVA>7051</IVA><MntTotal>44160</MntTotal></Totales></Encabezado><Detalle><NroLinDet>1</NroLinDet><NmbItem>Bebida cola 2L</NmbItem><QtyItem>12</QtyItem><PrcItem>1924</PrcItem><MontoItem>23088</MontoItem></Detalle><Detalle><NroLinDet>2</NroLinDet><NmbItem>Néctar durazno 1,5L</NmbItem><QtyItem>12</QtyItem><PrcItem>1168</PrcItem><MontoItem>14016</MontoItem></Detalle></Documento></DTE>', 'ANULADO', 6, '2026-12-01 17:00:00'),
  (16, 1, 'VENTA', 33, 1505, '76812345-4', '65100200-1', NULL, 3, '2026-11-20', 122866, 0, 23344, 146210, '<?xml version="1.0" encoding="UTF-8"?>
<DTE version="1.0"><Documento ID="T33F1505"><Encabezado><IdDoc><TipoDTE>33</TipoDTE><Folio>1505</Folio><FchEmis>2026-11-20</FchEmis></IdDoc><Emisor><RUTEmisor>76812345-4</RUTEmisor><RznSoc>Minimarket Don Lucho SpA</RznSoc></Emisor><Receptor><RUTRecep>65100200-1</RUTRecep><RznSocRecep>Corporación Educacional Los Aromos (Casino)</RznSocRecep></Receptor><Totales><MntNeto>122866</MntNeto><TasaIVA>19</TasaIVA><IVA>23344</IVA><MntTotal>146210</MntTotal></Totales></Encabezado><Detalle><NroLinDet>1</NroLinDet><NmbItem>Aceite maravilla 900ml</NmbItem><QtyItem>20</QtyItem><PrcItem>2176</PrcItem><MontoItem>43520</MontoItem></Detalle><Detalle><NroLinDet>2</NroLinDet><NmbItem>Fideos espagueti 400g</NmbItem><QtyItem>30</QtyItem><PrcItem>748</PrcItem><MontoItem>22440</MontoItem></Detalle><Detalle><NroLinDet>3</NroLinDet><NmbItem>Arroz grado 1 1kg</NmbItem><QtyItem>15</QtyItem><PrcItem>1252</PrcItem><MontoItem>18780</MontoItem></Detalle><Detalle><NroLinDet>4</NroLinDet><NmbItem>Atún lomitos en agua 160g</NmbItem><QtyItem>24</QtyItem><PrcItem>1588</PrcItem><MontoItem>38112</MontoItem></Detalle></Documento></DTE>', 'VINCULADO', 6, '2026-12-01 17:00:00'),
  (17, 1, 'VENTA', 33, 1506, '76812345-4', '76458901-7', NULL, 7, '2026-11-28', 72908, 0, 13852, 86760, '<?xml version="1.0" encoding="UTF-8"?>
<DTE version="1.0"><Documento ID="T33F1506"><Encabezado><IdDoc><TipoDTE>33</TipoDTE><Folio>1506</Folio><FchEmis>2026-11-28</FchEmis></IdDoc><Emisor><RUTEmisor>76812345-4</RUTEmisor><RznSoc>Minimarket Don Lucho SpA</RznSoc></Emisor><Receptor><RUTRecep>76458901-7</RUTRecep><RznSocRecep>Comercial Santa Rosa Ltda.</RznSocRecep></Receptor><Totales><MntNeto>72908</MntNeto><TasaIVA>19</TasaIVA><IVA>13852</IVA><MntTotal>86760</MntTotal></Totales></Encabezado><Detalle><NroLinDet>1</NroLinDet><NmbItem>Detergente líquido 3L</NmbItem><QtyItem>6</QtyItem><PrcItem>5874</PrcItem><MontoItem>35244</MontoItem></Detalle><Detalle><NroLinDet>2</NroLinDet><NmbItem>Papel higiénico doble hoja 4 rollos</NmbItem><QtyItem>12</QtyItem><PrcItem>2345</PrcItem><MontoItem>28140</MontoItem></Detalle><Detalle><NroLinDet>3</NroLinDet><NmbItem>Lavalozas concentrado 750ml</NmbItem><QtyItem>6</QtyItem><PrcItem>1588</PrcItem><MontoItem>9528</MontoItem></Detalle></Documento></DTE>', 'VINCULADO', 6, '2026-12-01 17:00:00'),
  (18, 1, 'VENTA', 33, 1507, '76812345-4', '76123456-0', NULL, 1, '2026-12-01', 45966, 0, 8734, 54700, '<?xml version="1.0" encoding="UTF-8"?>
<DTE version="1.0"><Documento ID="T33F1507"><Encabezado><IdDoc><TipoDTE>33</TipoDTE><Folio>1507</Folio><FchEmis>2026-12-01</FchEmis></IdDoc><Emisor><RUTEmisor>76812345-4</RUTEmisor><RznSoc>Minimarket Don Lucho SpA</RznSoc></Emisor><Receptor><RUTRecep>76123456-0</RUTRecep><RznSocRecep>Almacén Don Pepe Ltda.</RznSocRecep></Receptor><Totales><MntNeto>45966</MntNeto><TasaIVA>19</TasaIVA><IVA>8734</IVA><MntTotal>54700</MntTotal></Totales></Encabezado><Detalle><NroLinDet>1</NroLinDet><NmbItem>Fideos espagueti 400g</NmbItem><QtyItem>20</QtyItem><PrcItem>748</PrcItem><MontoItem>14960</MontoItem></Detalle><Detalle><NroLinDet>2</NroLinDet><NmbItem>Té negro 100 bolsitas</NmbItem><QtyItem>6</QtyItem><PrcItem>2092</PrcItem><MontoItem>12552</MontoItem></Detalle><Detalle><NroLinDet>3</NroLinDet><NmbItem>Café instantáneo 170g</NmbItem><QtyItem>4</QtyItem><PrcItem>4613</PrcItem><MontoItem>18452</MontoItem></Detalle></Documento></DTE>', 'VINCULADO', 6, '2026-12-01 17:00:00');

INSERT INTO documento_tributario_detalle (id, documento_id, linea, producto_id, descripcion, cantidad, precio_unitario, monto_linea) VALUES
  (1, 1, 1, 1, 'Leche entera 1L', 96, 780, 74880),
  (2, 1, 2, 6, 'Yogurt batido frutilla 150g', 60, 320, 19200),
  (3, 1, 3, 13, 'Mantequilla con sal 250g', 24, 1800, 43200),
  (4, 1, 4, 14, 'Queso gauda laminado 250g', 24, 2600, 62400),
  (5, 2, 1, 8, 'Detergente líquido 3L', 24, 4800, 115200),
  (6, 2, 2, 18, 'Papel higiénico doble hoja 4 rollos', 36, 1900, 68400),
  (7, 2, 3, 19, 'Lavalozas concentrado 750ml', 24, 1200, 28800),
  (8, 3, 1, 4, 'Bebida cola 2L', 120, 1600, 192000),
  (9, 3, 2, 16, 'Agua mineral sin gas 1,6L', 60, 550, 33000),
  (10, 3, 3, 17, 'Néctar durazno 1,5L', 48, 900, 43200),
  (11, 4, 1, 2, 'Arroz grado 1 1kg', 20, 1050, 21000),
  (12, 4, 2, 7, 'Fideos espagueti 400g', 40, 600, 24000),
  (13, 4, 3, 9, 'Azúcar granulada 1kg', 50, 900, 45000),
  (14, 5, 1, 5, 'Pan de molde blanco 600g', 30, 1500, 45000),
  (15, 5, 2, 15, 'Huevos color 12 unidades', 30, 2900, 87000),
  (16, 6, 1, 1, 'Leche entera 1L', 48, 780, 37440),
  (17, 6, 2, 6, 'Yogurt batido frutilla 150g', 48, 320, 15360),
  (18, 7, 1, 21, 'Porotos negros 1kg', 12, 1600, 19200),
  (19, 7, 2, 22, 'Lentejas 6mm 1kg', 20, 1500, 30000),
  (20, 7, 3, 12, 'Café instantáneo 170g', 12, 3900, 46800),
  (21, 7, 4, 11, 'Té negro 100 bolsitas', 12, 1700, 20400),
  (22, 7, 5, 10, 'Harina sin polvos de hornear 1kg', 30, 750, 22500),
  (23, 8, 1, 5, 'Pan de molde blanco 600g', 15, 1500, 22500),
  (24, 8, 2, 15, 'Huevos color 12 unidades', 30, 2900, 87000),
  (25, 9, 1, 4, 'Bebida cola 2L (devolución por daño)', 6, 1600, 9600),
  (26, 10, 1, 1, 'Leche entera 1L', 48, 780, 37440),
  (27, 10, 2, 6, 'Yogurt batido frutilla 150g', 48, 320, 15360),
  (28, 11, 1, 8, 'Detergente líquido 3L', 12, 4800, 57600),
  (29, 12, 1, 1, 'Leche entera 1L', 20, 916, 18320),
  (30, 12, 2, 2, 'Arroz grado 1 1kg', 10, 1252, 12520),
  (31, 12, 3, 3, 'Aceite maravilla 900ml', 6, 2176, 13056),
  (32, 13, 1, 9, 'Azúcar granulada 1kg', 20, 1084, 21680),
  (33, 13, 2, 10, 'Harina sin polvos de hornear 1kg', 20, 916, 18320),
  (34, 13, 3, 13, 'Mantequilla con sal 250g', 6, 2176, 13056),
  (35, 14, 1, 3, 'Aceite maravilla 900ml', 10, 2176, 21760),
  (36, 14, 2, 2, 'Arroz grado 1 1kg', 10, 1252, 12520),
  (37, 14, 3, 4, 'Bebida cola 2L', 12, 1924, 23088),
  (38, 15, 1, 4, 'Bebida cola 2L', 12, 1924, 23088),
  (39, 15, 2, 17, 'Néctar durazno 1,5L', 12, 1168, 14016),
  (40, 16, 1, 3, 'Aceite maravilla 900ml', 20, 2176, 43520);

INSERT INTO documento_tributario_detalle (id, documento_id, linea, producto_id, descripcion, cantidad, precio_unitario, monto_linea) VALUES
  (41, 16, 2, 7, 'Fideos espagueti 400g', 30, 748, 22440),
  (42, 16, 3, 2, 'Arroz grado 1 1kg', 15, 1252, 18780),
  (43, 16, 4, 20, 'Atún lomitos en agua 160g', 24, 1588, 38112),
  (44, 17, 1, 8, 'Detergente líquido 3L', 6, 5874, 35244),
  (45, 17, 2, 18, 'Papel higiénico doble hoja 4 rollos', 12, 2345, 28140),
  (46, 17, 3, 19, 'Lavalozas concentrado 750ml', 6, 1588, 9528),
  (47, 18, 1, 7, 'Fideos espagueti 400g', 20, 748, 14960),
  (48, 18, 2, 11, 'Té negro 100 bolsitas', 6, 2092, 12552),
  (49, 18, 3, 12, 'Café instantáneo 170g', 4, 4613, 18452);

-- 9. Órdenes de compra
INSERT INTO orden_compra (id, empresa_id, numero, proveedor_id, usuario_id, fecha, estado, total_neto, total_iva, total, observacion, creado_en) VALUES
  (1, 1, 42, 1, 2, '2026-10-20', 'RECIBIDA', 199680, 37939, 237619, NULL, '2026-10-20 10:00:00'),
  (2, 1, 43, 5, 2, '2026-10-24', 'RECIBIDA', 212400, 40356, 252756, NULL, '2026-10-24 10:00:00'),
  (3, 1, 44, 3, 2, '2026-11-02', 'RECIBIDA', 268200, 50958, 319158, NULL, '2026-11-02 10:00:00'),
  (4, 1, 45, 2, 2, '2026-11-06', 'RECIBIDA_PARCIAL', 177600, 33744, 211344, 'Proveedor despachó arroz parcial; aceite queda pendiente', '2026-11-06 10:00:00'),
  (5, 1, 46, 4, 2, '2026-11-08', 'RECIBIDA', 132000, 25080, 157080, NULL, '2026-11-08 10:00:00'),
  (6, 1, 47, 1, 2, '2026-11-22', 'RECIBIDA', 52800, 10032, 62832, NULL, '2026-11-22 10:00:00'),
  (7, 1, 48, 2, 2, '2026-11-24', 'RECIBIDA', 138900, 26391, 165291, NULL, '2026-11-24 10:00:00'),
  (8, 1, 49, 4, 2, '2026-11-26', 'RECIBIDA', 109500, 20805, 130305, NULL, '2026-11-26 10:00:00'),
  (9, 1, 50, 3, 2, '2026-11-28', 'ANULADA', 72000, 13680, 85680, 'Anulada: el proveedor informó quiebre de stock', '2026-11-28 10:00:00'),
  (10, 1, 51, 1, 2, '2026-12-01', 'EMITIDA', 192200, 36518, 228718, NULL, '2026-12-01 10:00:00'),
  (11, 1, 52, 6, 1, '2026-12-02', 'BORRADOR', 125400, 23826, 149226, 'Revisar precios antes de emitir', '2026-12-02 10:00:00');

INSERT INTO orden_compra_detalle (id, orden_compra_id, producto_id, cantidad, cantidad_recibida, costo_unitario) VALUES
  (1, 1, 1, 96, 96, 780),
  (2, 1, 6, 60, 60, 320),
  (3, 1, 13, 24, 24, 1800),
  (4, 1, 14, 24, 24, 2600),
  (5, 2, 8, 24, 24, 4800),
  (6, 2, 18, 36, 36, 1900),
  (7, 2, 19, 24, 24, 1200),
  (8, 3, 4, 120, 120, 1600),
  (9, 3, 16, 60, 60, 550),
  (10, 3, 17, 48, 48, 900),
  (11, 4, 2, 60, 20, 1050),
  (12, 4, 3, 24, 0, 1900),
  (13, 4, 7, 40, 40, 600),
  (14, 4, 9, 50, 50, 900),
  (15, 5, 5, 30, 30, 1500),
  (16, 5, 15, 30, 30, 2900),
  (17, 6, 1, 48, 48, 780),
  (18, 6, 6, 48, 48, 320),
  (19, 7, 21, 12, 12, 1600),
  (20, 7, 22, 20, 20, 1500),
  (21, 7, 12, 12, 12, 3900),
  (22, 7, 11, 12, 12, 1700),
  (23, 7, 10, 30, 30, 750),
  (24, 8, 5, 15, 15, 1500),
  (25, 8, 15, 30, 30, 2900),
  (26, 9, 25, 96, 0, 750),
  (27, 10, 1, 150, 0, 780),
  (28, 10, 6, 100, 0, 320),
  (29, 10, 13, 24, 0, 1800),
  (30, 11, 20, 48, 0, 1300),
  (31, 11, 24, 24, 0, 1500),
  (32, 11, 23, 60, 0, 450);

-- 10. Lotes (productos perecibles)
INSERT INTO lote (id, producto_id, bodega_id, codigo_lote, fecha_vencimiento, cantidad_actual) VALUES
  (1, 1, 1, 'L261022-001', '2026-12-20', 49),
  (2, 6, 1, 'L261022-006', '2026-11-25', 0),
  (3, 13, 1, 'L261022-013', '2027-01-15', 3),
  (4, 14, 1, 'L261022-014', '2026-12-28', 4),
  (5, 5, 1, 'L261110-005', '2026-11-20', 0),
  (6, 15, 1, 'L261110-015', '2026-12-05', 20),
  (7, 1, 1, 'L261124-001', '2027-01-05', 48),
  (8, 6, 1, 'L261124-006', '2026-12-12', 47),
  (9, 5, 1, 'L261128-005', '2026-12-08', 9),
  (10, 15, 1, 'L261128-015', '2026-12-18', 30);

-- 11. Recepciones de mercadería
INSERT INTO recepcion_mercaderia (id, empresa_id, orden_compra_id, bodega_id, usuario_id, documento_id, fecha, observacion) VALUES
  (1, 1, 1, 1, 3, 1, '2026-10-22 09:30:00', NULL),
  (2, 1, 2, 2, 3, 2, '2026-10-27 10:15:00', NULL),
  (3, 1, 3, 2, 3, 3, '2026-11-04 08:40:00', NULL),
  (4, 1, 4, 2, 3, 4, '2026-11-10 11:20:00', 'Recepción parcial: faltó aceite y parte del arroz'),
  (5, 1, 5, 1, 3, 5, '2026-11-10 07:50:00', NULL),
  (6, 1, 6, 1, 3, 6, '2026-11-24 09:10:00', NULL),
  (7, 1, 7, 2, 3, 7, '2026-11-26 10:05:00', NULL),
  (8, 1, 8, 1, 3, 8, '2026-11-28 07:45:00', NULL);

INSERT INTO recepcion_detalle (id, recepcion_id, producto_id, cantidad, costo_unitario, lote_id) VALUES
  (1, 1, 1, 96, 780, 1),
  (2, 1, 6, 60, 320, 2),
  (3, 1, 13, 24, 1800, 3),
  (4, 1, 14, 24, 2600, 4),
  (5, 2, 8, 24, 4800, NULL),
  (6, 2, 18, 36, 1900, NULL),
  (7, 2, 19, 24, 1200, NULL),
  (8, 3, 4, 120, 1600, NULL),
  (9, 3, 16, 60, 550, NULL),
  (10, 3, 17, 48, 900, NULL),
  (11, 5, 5, 30, 1500, 5),
  (12, 5, 15, 30, 2900, 6),
  (13, 4, 2, 20, 1050, NULL),
  (14, 4, 7, 40, 600, NULL),
  (15, 4, 9, 50, 900, NULL),
  (16, 6, 1, 48, 780, 7),
  (17, 6, 6, 48, 320, 8),
  (18, 7, 21, 12, 1600, NULL),
  (19, 7, 22, 20, 1500, NULL),
  (20, 7, 12, 12, 3900, NULL),
  (21, 7, 11, 12, 1700, NULL),
  (22, 7, 10, 30, 750, NULL),
  (23, 8, 5, 15, 1500, 9),
  (24, 8, 15, 30, 2900, 10);

-- 12. Ventas
INSERT INTO venta (id, empresa_id, numero, cliente_id, usuario_id, bodega_id, documento_id, folio_externo, fecha, forma_pago, medio_pago, estado, total_neto, total_iva, total) VALUES
  (1, 1, 1001, 1, 4, 1, 12, 'F-1501', '2026-10-27 11:15:00', 'CREDITO', NULL, 'CONFIRMADA', 43899, 8341, 52240),
  (2, 1, 1002, NULL, 4, 1, NULL, 'B-52001', '2026-11-01 09:09:42', 'CONTADO', 'EFECTIVO', 'CONFIRMADA', 4185, 795, 4980),
  (3, 1, 1003, NULL, 4, 1, NULL, 'B-52002', '2026-11-01 15:51:47', 'CONTADO', 'TARJETA', 'CONFIRMADA', 7866, 1494, 9360),
  (4, 1, 1004, NULL, 4, 1, NULL, 'B-52003', '2026-11-01 16:55:59', 'CONTADO', 'TARJETA', 'CONFIRMADA', 20798, 3952, 24750),
  (5, 1, 1005, NULL, 6, 1, NULL, 'B-52004', '2026-11-01 17:00:03', 'CONTADO', 'EFECTIVO', 'CONFIRMADA', 7521, 1429, 8950),
  (6, 1, 1006, NULL, 4, 1, NULL, 'B-52005', '2026-11-01 20:22:06', 'CONTADO', 'TARJETA', 'CONFIRMADA', 17622, 3348, 20970),
  (7, 1, 1007, 8, 4, 1, NULL, 'B-52006', '2026-11-02 09:11:34', 'CONTADO', 'TARJETA', 'CONFIRMADA', 15748, 2992, 18740),
  (8, 1, 1008, NULL, 4, 1, NULL, 'B-52007', '2026-11-02 15:58:54', 'CONTADO', 'TARJETA', 'CONFIRMADA', 2504, 476, 2980),
  (9, 1, 1009, NULL, 4, 1, NULL, 'B-52008', '2026-11-03 10:49:14', 'CONTADO', 'EFECTIVO', 'CONFIRMADA', 14286, 2714, 17000),
  (10, 1, 1010, NULL, 4, 1, NULL, 'B-52009', '2026-11-03 13:13:25', 'CONTADO', 'TARJETA', 'CONFIRMADA', 6496, 1234, 7730),
  (11, 1, 1011, NULL, 4, 1, NULL, 'B-52010', '2026-11-04 10:29:49', 'CONTADO', 'TARJETA', 'CONFIRMADA', 824, 156, 980),
  (12, 1, 1012, NULL, 6, 1, NULL, 'B-52011', '2026-11-04 20:24:56', 'CONTADO', 'TARJETA', 'CONFIRMADA', 1832, 348, 2180),
  (13, 1, 1013, 2, 4, 1, 13, 'F-1502', '2026-11-05 10:30:00', 'CREDITO', NULL, 'CONFIRMADA', 53059, 10081, 63140),
  (14, 1, 1014, 8, 6, 1, NULL, 'B-52012', '2026-11-05 12:01:46', 'CONTADO', 'TARJETA', 'CONFIRMADA', 2008, 382, 2390),
  (15, 1, 1015, NULL, 4, 1, NULL, 'B-52013', '2026-11-05 17:57:07', 'CONTADO', 'TARJETA', 'CONFIRMADA', 4353, 827, 5180),
  (16, 1, 1016, NULL, 4, 1, NULL, 'B-52014', '2026-11-05 18:19:44', 'CONTADO', 'EFECTIVO', 'CONFIRMADA', 6765, 1285, 8050),
  (17, 1, 1017, NULL, 4, 1, NULL, 'B-52015', '2026-11-06 13:53:30', 'CONTADO', 'TARJETA', 'CONFIRMADA', 19429, 3691, 23120),
  (18, 1, 1018, NULL, 4, 1, NULL, 'B-52016', '2026-11-06 14:35:20', 'CONTADO', 'EFECTIVO', 'CONFIRMADA', 6529, 1241, 7770),
  (19, 1, 1019, NULL, 6, 1, NULL, 'B-52017', '2026-11-06 19:07:20', 'CONTADO', 'EFECTIVO', 'CONFIRMADA', 1588, 302, 1890),
  (20, 1, 1020, NULL, 4, 1, NULL, 'B-52018', '2026-11-06 20:20:08', 'CONTADO', 'TRANSFERENCIA', 'CONFIRMADA', 4765, 905, 5670),
  (21, 1, 1021, NULL, 6, 1, NULL, 'B-52019', '2026-11-07 11:26:13', 'CONTADO', 'TARJETA', 'CONFIRMADA', 5849, 1111, 6960),
  (22, 1, 1022, NULL, 6, 1, NULL, 'B-52020', '2026-11-07 11:57:31', 'CONTADO', 'EFECTIVO', 'CONFIRMADA', 748, 142, 890),
  (23, 1, 1023, NULL, 6, 1, NULL, 'B-52021', '2026-11-07 14:56:00', 'CONTADO', 'TARJETA', 'CONFIRMADA', 4765, 905, 5670),
  (24, 1, 1024, NULL, 6, 1, NULL, 'B-52022', '2026-11-07 15:27:38', 'CONTADO', 'EFECTIVO', 'CONFIRMADA', 21857, 4153, 26010),
  (25, 1, 1025, NULL, 4, 1, NULL, 'B-52023', '2026-11-07 18:25:38', 'CONTADO', 'TRANSFERENCIA', 'CONFIRMADA', 7681, 1459, 9140),
  (26, 1, 1026, NULL, 4, 1, NULL, 'B-52024', '2026-11-08 15:06:23', 'CONTADO', 'EFECTIVO', 'CONFIRMADA', 11202, 2128, 13330),
  (27, 1, 1027, NULL, 6, 1, NULL, 'B-52025', '2026-11-08 17:40:05', 'CONTADO', 'EFECTIVO', 'CONFIRMADA', 4664, 886, 5550),
  (28, 1, 1028, NULL, 6, 1, NULL, 'B-52026', '2026-11-08 19:40:54', 'CONTADO', 'TARJETA', 'CONFIRMADA', 5000, 950, 5950),
  (29, 1, 1029, NULL, 4, 1, NULL, 'B-52027', '2026-11-09 11:18:54', 'CONTADO', 'TARJETA', 'CONFIRMADA', 7605, 1445, 9050),
  (30, 1, 1030, NULL, 4, 1, NULL, 'B-52028', '2026-11-09 11:40:19', 'CONTADO', 'EFECTIVO', 'CONFIRMADA', 748, 142, 890),
  (31, 1, 1031, NULL, 6, 1, NULL, 'B-52029', '2026-11-09 15:04:49', 'CONTADO', 'TRANSFERENCIA', 'CONFIRMADA', 5176, 984, 6160),
  (32, 1, 1032, 4, 4, 1, 14, 'F-1503', '2026-11-10 12:00:00', 'CREDITO', NULL, 'CONFIRMADA', 57378, 10902, 68280),
  (33, 1, 1033, NULL, 4, 1, NULL, 'B-52030', '2026-11-10 20:29:30', 'CONTADO', 'EFECTIVO', 'CONFIRMADA', 2008, 382, 2390),
  (34, 1, 1034, NULL, 4, 1, NULL, 'B-52031', '2026-11-10 20:33:58', 'CONTADO', 'TARJETA', 'CONFIRMADA', 9370, 1780, 11150),
  (35, 1, 1035, NULL, 4, 1, NULL, 'B-52032', '2026-11-11 09:23:07', 'CONTADO', 'EFECTIVO', 'CONFIRMADA', 8689, 1651, 10340),
  (36, 1, 1036, NULL, 4, 1, NULL, 'B-52033', '2026-11-11 19:05:07', 'CONTADO', 'TRANSFERENCIA', 'CONFIRMADA', 19866, 3774, 23640),
  (37, 1, 1037, NULL, 4, 1, NULL, 'B-52034', '2026-11-11 19:23:30', 'CONTADO', 'TARJETA', 'CONFIRMADA', 3168, 602, 3770),
  (38, 1, 1038, NULL, 4, 1, NULL, 'B-52035', '2026-11-11 19:45:21', 'CONTADO', 'EFECTIVO', 'CONFIRMADA', 17924, 3406, 21330),
  (39, 1, 1039, NULL, 4, 1, NULL, 'B-52036', '2026-11-12 14:34:27', 'CONTADO', 'TARJETA', 'CONFIRMADA', 4689, 891, 5580),
  (40, 1, 1040, NULL, 4, 1, NULL, 'B-52037', '2026-11-12 14:40:51', 'CONTADO', 'TARJETA', 'CONFIRMADA', 1840, 350, 2190);

INSERT INTO venta (id, empresa_id, numero, cliente_id, usuario_id, bodega_id, documento_id, folio_externo, fecha, forma_pago, medio_pago, estado, total_neto, total_iva, total) VALUES
  (41, 1, 1041, NULL, 4, 1, NULL, 'B-52038', '2026-11-13 10:30:26', 'CONTADO', 'TRANSFERENCIA', 'CONFIRMADA', 2748, 522, 3270),
  (42, 1, 1042, NULL, 4, 1, NULL, 'B-52039', '2026-11-13 13:27:39', 'CONTADO', 'EFECTIVO', 'CONFIRMADA', 13807, 2623, 16430),
  (43, 1, 1043, NULL, 4, 1, NULL, 'B-52040', '2026-11-14 11:59:07', 'CONTADO', 'TARJETA', 'CONFIRMADA', 10723, 2037, 12760),
  (44, 1, 1044, NULL, 4, 1, NULL, 'B-52041', '2026-11-14 13:23:17', 'CONTADO', 'EFECTIVO', 'CONFIRMADA', 6017, 1143, 7160),
  (45, 1, 1045, NULL, 4, 1, NULL, 'B-52042', '2026-11-14 15:54:41', 'CONTADO', 'TARJETA', 'CONFIRMADA', 11025, 2095, 13120),
  (46, 1, 1046, NULL, 6, 1, NULL, 'B-52043', '2026-11-14 17:48:02', 'CONTADO', 'EFECTIVO', 'CONFIRMADA', 6765, 1285, 8050),
  (47, 1, 1047, NULL, 6, 1, NULL, 'B-52044', '2026-11-14 17:51:42', 'CONTADO', 'TARJETA', 'CONFIRMADA', 8706, 1654, 10360),
  (48, 1, 1048, NULL, 6, 1, NULL, 'B-52045', '2026-11-15 09:21:20', 'CONTADO', 'EFECTIVO', 'CONFIRMADA', 6429, 1221, 7650),
  (49, 1, 1049, NULL, 4, 1, NULL, 'B-52046', '2026-11-15 09:45:21', 'CONTADO', 'EFECTIVO', 'CONFIRMADA', 4992, 948, 5940),
  (50, 1, 1050, NULL, 6, 1, NULL, 'B-52047', '2026-11-15 11:45:34', 'CONTADO', 'TARJETA', 'CONFIRMADA', 16034, 3046, 19080),
  (51, 1, 1051, NULL, 4, 1, NULL, 'B-52048', '2026-11-15 19:03:53', 'CONTADO', 'EFECTIVO', 'CONFIRMADA', 5857, 1113, 6970),
  (52, 1, 1052, NULL, 6, 1, NULL, 'B-52049', '2026-11-15 20:23:52', 'CONTADO', 'EFECTIVO', 'CONFIRMADA', 7689, 1461, 9150),
  (53, 1, 1053, NULL, 6, 1, NULL, 'B-52050', '2026-11-16 11:44:31', 'CONTADO', 'TARJETA', 'CONFIRMADA', 6933, 1317, 8250),
  (54, 1, 1054, NULL, 6, 1, NULL, 'B-52051', '2026-11-16 16:57:39', 'CONTADO', 'TARJETA', 'CONFIRMADA', 24966, 4744, 29710),
  (55, 1, 1055, NULL, 6, 1, NULL, 'B-52052', '2026-11-17 12:31:55', 'CONTADO', 'EFECTIVO', 'CONFIRMADA', 15244, 2896, 18140),
  (56, 1, 1056, NULL, 4, 1, NULL, 'B-52053', '2026-11-17 14:53:26', 'CONTADO', 'TARJETA', 'CONFIRMADA', 1235, 235, 1470),
  (57, 1, 1057, NULL, 4, 1, NULL, 'B-52054', '2026-11-17 19:42:30', 'CONTADO', 'TRANSFERENCIA', 'CONFIRMADA', 4185, 795, 4980),
  (58, 1, 1058, NULL, 4, 1, NULL, 'B-52055', '2026-11-17 20:43:16', 'CONTADO', 'TARJETA', 'CONFIRMADA', 30672, 5828, 36500),
  (59, 1, 1059, NULL, 4, 1, NULL, 'B-52056', '2026-11-18 09:49:43', 'CONTADO', 'EFECTIVO', 'CONFIRMADA', 2748, 522, 3270),
  (60, 1, 1060, 6, 4, 1, 15, 'F-1504', '2026-11-18 16:00:00', 'CREDITO', NULL, 'ANULADA', 37109, 7051, 44160),
  (61, 1, 1061, NULL, 6, 1, NULL, 'B-52057', '2026-11-18 19:53:25', 'CONTADO', 'EFECTIVO', 'CONFIRMADA', 14798, 2812, 17610),
  (62, 1, 1062, 8, 4, 1, NULL, 'B-52058', '2026-11-19 12:02:27', 'CONTADO', 'EFECTIVO', 'CONFIRMADA', 3840, 730, 4570),
  (63, 1, 1063, NULL, 4, 1, NULL, 'B-52059', '2026-11-19 14:07:13', 'CONTADO', 'EFECTIVO', 'CONFIRMADA', 6941, 1319, 8260),
  (64, 1, 1064, NULL, 4, 1, NULL, 'B-52060', '2026-11-19 17:54:28', 'CONTADO', 'TARJETA', 'CONFIRMADA', 8706, 1654, 10360),
  (65, 1, 1065, 3, 4, 1, 16, 'F-1505', '2026-11-20 09:45:00', 'CREDITO', NULL, 'CONFIRMADA', 122866, 23344, 146210),
  (66, 1, 1066, NULL, 6, 1, NULL, 'B-52061', '2026-11-20 13:09:50', 'CONTADO', 'TRANSFERENCIA', 'CONFIRMADA', 3420, 650, 4070),
  (67, 1, 1067, NULL, 6, 1, NULL, 'B-52062', '2026-11-20 19:16:02', 'CONTADO', 'TARJETA', 'CONFIRMADA', 7765, 1475, 9240),
  (68, 1, 1068, NULL, 4, 1, NULL, 'B-52063', '2026-11-21 11:19:44', 'CONTADO', 'EFECTIVO', 'CONFIRMADA', 11218, 2132, 13350),
  (69, 1, 1069, NULL, 6, 1, NULL, 'B-52064', '2026-11-21 15:33:47', 'CONTADO', 'TARJETA', 'CONFIRMADA', 9303, 1767, 11070),
  (70, 1, 1070, NULL, 4, 1, NULL, 'B-52065', '2026-11-21 16:05:55', 'CONTADO', 'TARJETA', 'CONFIRMADA', 22462, 4268, 26730),
  (71, 1, 1071, NULL, 6, 1, NULL, 'B-52066', '2026-11-21 16:54:25', 'CONTADO', 'EFECTIVO', 'CONFIRMADA', 1235, 235, 1470),
  (72, 1, 1072, 8, 4, 1, NULL, 'B-52067', '2026-11-21 19:32:48', 'CONTADO', 'EFECTIVO', 'CONFIRMADA', 6773, 1287, 8060),
  (73, 1, 1073, NULL, 4, 1, NULL, 'B-52068', '2026-11-22 10:43:46', 'CONTADO', 'EFECTIVO', 'CONFIRMADA', 2000, 380, 2380),
  (74, 1, 1074, NULL, 4, 1, NULL, 'B-52069', '2026-11-22 13:22:23', 'CONTADO', 'TRANSFERENCIA', 'CONFIRMADA', 1496, 284, 1780),
  (75, 1, 1075, NULL, 4, 1, NULL, 'B-52070', '2026-11-22 13:29:18', 'CONTADO', 'TARJETA', 'CONFIRMADA', 6252, 1188, 7440),
  (76, 1, 1076, NULL, 4, 1, NULL, 'B-52071', '2026-11-22 19:42:55', 'CONTADO', 'EFECTIVO', 'CONFIRMADA', 8210, 1560, 9770),
  (77, 1, 1077, NULL, 6, 1, NULL, 'B-52072', '2026-11-23 17:55:02', 'CONTADO', 'EFECTIVO', 'CONFIRMADA', 1832, 348, 2180),
  (78, 1, 1078, NULL, 6, 1, NULL, 'B-52073', '2026-11-23 18:56:35', 'CONTADO', 'TRANSFERENCIA', 'CONFIRMADA', 3504, 666, 4170),
  (79, 1, 1079, NULL, 4, 1, NULL, 'B-52074', '2026-11-24 13:21:47', 'CONTADO', 'TARJETA', 'CONFIRMADA', 10059, 1911, 11970),
  (80, 1, 1080, NULL, 4, 1, NULL, 'B-52075', '2026-11-24 14:02:05', 'CONTADO', 'EFECTIVO', 'CONFIRMADA', 3933, 747, 4680);

INSERT INTO venta (id, empresa_id, numero, cliente_id, usuario_id, bodega_id, documento_id, folio_externo, fecha, forma_pago, medio_pago, estado, total_neto, total_iva, total) VALUES
  (81, 1, 1081, 8, 6, 1, NULL, 'B-52076', '2026-11-24 14:17:15', 'CONTADO', 'TRANSFERENCIA', 'CONFIRMADA', 4336, 824, 5160),
  (82, 1, 1082, NULL, 6, 1, NULL, 'B-52077', '2026-11-25 10:21:50', 'CONTADO', 'EFECTIVO', 'CONFIRMADA', 4353, 827, 5180),
  (83, 1, 1083, NULL, 4, 1, NULL, 'B-52078', '2026-11-25 14:13:05', 'CONTADO', 'TRANSFERENCIA', 'CONFIRMADA', 12479, 2371, 14850),
  (84, 1, 1084, NULL, 4, 1, NULL, 'B-52079', '2026-11-26 17:42:50', 'CONTADO', 'TARJETA', 'CONFIRMADA', 3504, 666, 4170),
  (85, 1, 1085, NULL, 4, 1, NULL, 'B-52080', '2026-11-26 18:56:17', 'CONTADO', 'EFECTIVO', 'CONFIRMADA', 12050, 2290, 14340),
  (86, 1, 1086, NULL, 4, 1, NULL, 'B-52081', '2026-11-27 12:37:19', 'CONTADO', 'TRANSFERENCIA', 'CONFIRMADA', 2504, 476, 2980),
  (87, 1, 1087, NULL, 6, 1, NULL, 'B-52082', '2026-11-27 18:18:09', 'CONTADO', 'TARJETA', 'CONFIRMADA', 4849, 921, 5770),
  (88, 1, 1088, NULL, 4, 1, NULL, 'B-52083', '2026-11-27 19:17:39', 'CONTADO', 'EFECTIVO', 'CONFIRMADA', 9790, 1860, 11650),
  (89, 1, 1089, NULL, 6, 1, NULL, 'B-52084', '2026-11-28 09:13:07', 'CONTADO', 'TARJETA', 'CONFIRMADA', 5504, 1046, 6550),
  (90, 1, 1090, 7, 4, 1, 17, 'F-1506', '2026-11-28 11:00:00', 'CREDITO', NULL, 'CONFIRMADA', 72908, 13852, 86760),
  (91, 1, 1091, 8, 4, 1, NULL, 'B-52085', '2026-11-28 13:30:36', 'CONTADO', 'TARJETA', 'CONFIRMADA', 10034, 1906, 11940),
  (92, 1, 1092, NULL, 4, 1, NULL, 'B-52086', '2026-11-28 14:15:06', 'CONTADO', 'TARJETA', 'CONFIRMADA', 11286, 2144, 13430),
  (93, 1, 1093, NULL, 4, 1, NULL, 'B-52087', '2026-11-28 16:48:16', 'CONTADO', 'TRANSFERENCIA', 'CONFIRMADA', 12050, 2290, 14340),
  (94, 1, 1094, 8, 4, 1, NULL, 'B-52088', '2026-11-28 17:28:52', 'CONTADO', 'TARJETA', 'CONFIRMADA', 16176, 3074, 19250),
  (95, 1, 1095, NULL, 4, 1, NULL, 'B-52089', '2026-11-29 10:15:53', 'CONTADO', 'EFECTIVO', 'CONFIRMADA', 3176, 604, 3780),
  (96, 1, 1096, NULL, 6, 1, NULL, 'B-52090', '2026-11-29 10:20:59', 'CONTADO', 'TARJETA', 'CONFIRMADA', 3101, 589, 3690),
  (97, 1, 1097, NULL, 4, 1, NULL, 'B-52091', '2026-11-29 10:45:09', 'CONTADO', 'EFECTIVO', 'CONFIRMADA', 3849, 731, 4580),
  (98, 1, 1098, NULL, 4, 1, NULL, 'B-52092', '2026-11-29 11:29:34', 'CONTADO', 'TARJETA', 'CONFIRMADA', 2748, 522, 3270),
  (99, 1, 1099, NULL, 4, 1, NULL, 'B-52093', '2026-11-29 18:33:36', 'CONTADO', 'TARJETA', 'CONFIRMADA', 2336, 444, 2780),
  (100, 1, 1100, NULL, 4, 1, NULL, 'B-52094', '2026-11-30 12:32:57', 'CONTADO', 'EFECTIVO', 'CONFIRMADA', 9101, 1729, 10830),
  (101, 1, 1101, NULL, 4, 1, NULL, 'B-52095', '2026-11-30 14:37:48', 'CONTADO', 'EFECTIVO', 'CONFIRMADA', 4353, 827, 5180),
  (102, 1, 1102, NULL, 4, 1, NULL, 'B-52096', '2026-11-30 16:19:46', 'CONTADO', 'TARJETA', 'CONFIRMADA', 6000, 1140, 7140),
  (103, 1, 1103, 8, 4, 1, NULL, 'B-52097', '2026-11-30 17:46:25', 'CONTADO', 'TARJETA', 'CONFIRMADA', 748, 142, 890),
  (104, 1, 1104, NULL, 4, 1, NULL, 'B-52098', '2026-12-01 09:11:17', 'CONTADO', 'EFECTIVO', 'CONFIRMADA', 6025, 1145, 7170),
  (105, 1, 1105, 1, 4, 1, 18, 'F-1507', '2026-12-01 15:20:00', 'CREDITO', NULL, 'CONFIRMADA', 45966, 8734, 54700),
  (106, 1, 1106, NULL, 4, 1, NULL, 'B-52099', '2026-12-01 15:32:49', 'CONTADO', 'TARJETA', 'CONFIRMADA', 992, 188, 1180),
  (107, 1, 1107, NULL, 4, 1, NULL, 'B-52100', '2026-12-01 15:55:02', 'CONTADO', 'TARJETA', 'CONFIRMADA', 11294, 2146, 13440),
  (108, 1, 1108, NULL, 4, 1, NULL, 'B-52101', '2026-12-02 10:00:24', 'CONTADO', 'EFECTIVO', 'CONFIRMADA', 5513, 1047, 6560),
  (109, 1, 1109, NULL, 4, 1, NULL, 'B-52102', '2026-12-02 10:17:07', 'CONTADO', 'TARJETA', 'CONFIRMADA', 4689, 891, 5580),
  (110, 1, 1110, NULL, 4, 1, NULL, 'B-52103', '2026-12-02 17:03:33', 'CONTADO', 'TARJETA', 'CONFIRMADA', 8538, 1622, 10160);

INSERT INTO venta_detalle (id, venta_id, producto_id, cantidad, precio_unitario, descuento, costo_unitario, lote_id) VALUES
  (1, 1, 1, 20, 1090, 0, 780, 1),
  (2, 1, 2, 10, 1490, 0, 1050, NULL),
  (3, 1, 3, 6, 2590, 0, 1900, NULL),
  (4, 2, 11, 2, 2490, 0, 1700, NULL),
  (5, 3, 14, 1, 3690, 0, 2600, 4),
  (6, 3, 20, 3, 1890, 0, 1300, NULL),
  (7, 4, 20, 2, 1890, 0, 1300, NULL),
  (8, 4, 8, 3, 6990, 0, 4800, NULL),
  (9, 5, 21, 1, 2390, 0, 1600, NULL),
  (10, 5, 7, 1, 890, 0, 600, NULL),
  (11, 5, 20, 3, 1890, 0, 1300, NULL),
  (12, 6, 8, 3, 6990, 0, 4800, NULL),
  (13, 7, 24, 1, 2290, 0, 1500, NULL),
  (14, 7, 4, 2, 2290, 0, 1600, NULL),
  (15, 7, 16, 1, 890, 0, 550, NULL),
  (16, 7, 12, 2, 5490, 0, 3900, NULL),
  (17, 8, 2, 2, 1490, 0, 1050, NULL),
  (18, 9, 18, 2, 2790, 0, 1900, NULL),
  (19, 9, 22, 3, 2190, 0, 1500, NULL),
  (20, 9, 17, 2, 1390, 0, 900, NULL),
  (21, 9, 23, 3, 690, 0, 450, NULL),
  (22, 10, 1, 3, 1090, 0, 780, 1),
  (23, 10, 10, 3, 1090, 0, 750, NULL),
  (24, 10, 25, 1, 1190, 0, 750, NULL),
  (25, 11, 6, 2, 490, 0, 320, 2),
  (26, 12, 1, 2, 1090, 0, 780, 1),
  (27, 13, 9, 20, 1290, 0, 900, NULL),
  (28, 13, 10, 20, 1090, 0, 750, NULL),
  (29, 13, 13, 6, 2590, 0, 1800, 3),
  (30, 14, 21, 1, 2390, 0, 1600, NULL),
  (31, 15, 3, 2, 2590, 0, 1900, NULL),
  (32, 16, 21, 2, 2390, 0, 1600, NULL),
  (33, 16, 10, 3, 1090, 0, 750, NULL),
  (34, 17, 12, 2, 5490, 0, 3900, NULL),
  (35, 17, 14, 1, 3690, 0, 2600, 4),
  (36, 17, 13, 2, 2590, 0, 1800, 3),
  (37, 17, 1, 3, 1090, 0, 780, 1),
  (38, 18, 3, 3, 2590, 0, 1900, NULL),
  (39, 19, 20, 1, 1890, 0, 1300, NULL),
  (40, 20, 19, 3, 1890, 0, 1200, NULL);

INSERT INTO venta_detalle (id, venta_id, producto_id, cantidad, precio_unitario, descuento, costo_unitario, lote_id) VALUES
  (41, 21, 10, 3, 1090, 0, 750, NULL),
  (42, 21, 14, 1, 3690, 0, 2600, 4),
  (43, 22, 16, 1, 890, 0, 550, NULL),
  (44, 23, 20, 3, 1890, 0, 1300, NULL),
  (45, 24, 12, 3, 5490, 0, 3900, NULL),
  (46, 24, 16, 3, 890, 0, 550, NULL),
  (47, 24, 4, 3, 2290, 0, 1600, NULL),
  (48, 25, 21, 2, 2390, 0, 1600, NULL),
  (49, 25, 9, 3, 1290, 0, 900, NULL),
  (50, 25, 6, 1, 490, 0, 320, 2),
  (51, 26, 1, 3, 1090, 0, 780, 1),
  (52, 26, 13, 1, 2590, 0, 1800, 3),
  (53, 26, 11, 3, 2490, 0, 1700, NULL),
  (54, 27, 17, 3, 1390, 0, 900, NULL),
  (55, 27, 23, 2, 690, 0, 450, NULL),
  (56, 28, 6, 2, 490, 0, 320, 2),
  (57, 28, 21, 1, 2390, 0, 1600, NULL),
  (58, 28, 9, 2, 1290, 0, 900, NULL),
  (59, 29, 14, 1, 3690, 0, 2600, 4),
  (60, 29, 2, 3, 1490, 0, 1050, NULL),
  (61, 29, 16, 1, 890, 0, 550, NULL),
  (62, 30, 16, 1, 890, 0, 550, NULL),
  (63, 31, 23, 2, 690, 0, 450, NULL),
  (64, 31, 10, 1, 1090, 0, 750, NULL),
  (65, 31, 14, 1, 3690, 0, 2600, 4),
  (66, 32, 3, 10, 2590, 0, 1900, NULL),
  (67, 32, 2, 10, 1490, 0, 1050, NULL),
  (68, 32, 4, 12, 2290, 0, 1600, NULL),
  (69, 33, 21, 1, 2390, 0, 1600, NULL),
  (70, 34, 25, 1, 1190, 0, 750, NULL),
  (71, 34, 13, 3, 2590, 0, 1800, 3),
  (72, 34, 22, 1, 2190, 0, 1500, NULL),
  (73, 35, 9, 1, 1290, 0, 900, NULL),
  (74, 35, 1, 2, 1090, 0, 780, 1),
  (75, 35, 4, 3, 2290, 0, 1600, NULL),
  (76, 36, 16, 3, 890, 0, 550, NULL),
  (77, 36, 8, 3, 6990, 0, 4800, NULL),
  (78, 37, 17, 1, 1390, 0, 900, NULL),
  (79, 37, 25, 2, 1190, 0, 750, NULL),
  (80, 38, 12, 2, 5490, 0, 3900, NULL);

INSERT INTO venta_detalle (id, venta_id, producto_id, cantidad, precio_unitario, descuento, costo_unitario, lote_id) VALUES
  (81, 38, 17, 1, 1390, 0, 900, NULL),
  (82, 38, 22, 3, 2190, 0, 1500, NULL),
  (83, 38, 21, 1, 2390, 0, 1600, NULL),
  (84, 39, 18, 2, 2790, 0, 1900, NULL),
  (85, 40, 22, 1, 2190, 0, 1500, NULL),
  (86, 41, 6, 2, 490, 0, 320, 2),
  (87, 41, 24, 1, 2290, 0, 1500, NULL),
  (88, 42, 9, 3, 1290, 0, 900, NULL),
  (89, 42, 14, 3, 3690, 0, 2600, 4),
  (90, 42, 2, 1, 1490, 0, 1050, NULL),
  (91, 43, 23, 1, 690, 0, 450, NULL),
  (92, 43, 10, 1, 1090, 0, 750, NULL),
  (93, 43, 12, 2, 5490, 0, 3900, NULL),
  (94, 44, 5, 2, 2190, 0, 1500, 5),
  (95, 44, 20, 1, 1890, 0, 1300, NULL),
  (96, 44, 7, 1, 890, 0, 600, NULL),
  (97, 45, 2, 3, 1490, 0, 1050, NULL),
  (98, 45, 9, 3, 1290, 0, 900, NULL),
  (99, 45, 21, 2, 2390, 0, 1600, NULL),
  (100, 46, 3, 1, 2590, 0, 1900, NULL),
  (101, 46, 16, 3, 890, 0, 550, NULL),
  (102, 46, 18, 1, 2790, 0, 1900, NULL),
  (103, 47, 4, 1, 2290, 0, 1600, NULL),
  (104, 47, 14, 1, 3690, 0, 2600, 4),
  (105, 47, 5, 2, 2190, 0, 1500, 5),
  (106, 48, 6, 2, 490, 0, 320, 2),
  (107, 48, 19, 1, 1890, 0, 1200, NULL),
  (108, 48, 21, 2, 2390, 0, 1600, NULL),
  (109, 49, 6, 2, 490, 0, 320, 2),
  (110, 49, 4, 1, 2290, 0, 1600, NULL),
  (111, 49, 16, 3, 890, 0, 550, NULL),
  (112, 50, 25, 3, 1190, 0, 750, NULL),
  (113, 50, 5, 3, 2190, 0, 1500, 5),
  (114, 50, 23, 3, 690, 0, 450, NULL),
  (115, 50, 4, 3, 2290, 0, 1600, NULL),
  (116, 51, 22, 2, 2190, 0, 1500, NULL),
  (117, 51, 3, 1, 2590, 0, 1900, NULL),
  (118, 52, 16, 2, 890, 0, 550, NULL),
  (119, 52, 21, 2, 2390, 0, 1600, NULL),
  (120, 52, 13, 1, 2590, 0, 1800, 3);

INSERT INTO venta_detalle (id, venta_id, producto_id, cantidad, precio_unitario, descuento, costo_unitario, lote_id) VALUES
  (121, 53, 1, 3, 1090, 0, 780, 1),
  (122, 53, 11, 2, 2490, 0, 1700, NULL),
  (123, 54, 12, 3, 5490, 0, 3900, NULL),
  (124, 54, 13, 2, 2590, 0, 1800, 3),
  (125, 54, 20, 3, 1890, 0, 1300, NULL),
  (126, 54, 21, 1, 2390, 0, 1600, NULL),
  (127, 55, 23, 1, 690, 0, 450, NULL),
  (128, 55, 12, 2, 5490, 0, 3900, NULL),
  (129, 55, 19, 1, 1890, 0, 1200, NULL),
  (130, 55, 24, 2, 2290, 0, 1500, NULL),
  (131, 56, 6, 3, 490, 0, 320, 2),
  (132, 57, 11, 2, 2490, 0, 1700, NULL),
  (133, 58, 15, 3, 3990, 0, 2900, 6),
  (134, 58, 8, 3, 6990, 0, 4800, NULL),
  (135, 58, 16, 3, 890, 0, 550, NULL),
  (136, 58, 7, 1, 890, 0, 600, NULL),
  (137, 59, 10, 3, 1090, 0, 750, NULL),
  (138, 60, 4, 12, 2290, 0, 1600, NULL),
  (139, 60, 17, 12, 1390, 0, 900, NULL),
  (140, 61, 3, 3, 2590, 0, 1900, NULL),
  (141, 61, 17, 3, 1390, 0, 900, NULL),
  (142, 61, 19, 3, 1890, 0, 1200, NULL),
  (143, 62, 1, 2, 1090, 0, 780, 1),
  (144, 62, 21, 1, 2390, 0, 1600, NULL),
  (145, 63, 13, 1, 2590, 0, 1800, 3),
  (146, 63, 1, 1, 1090, 0, 780, 1),
  (147, 63, 4, 2, 2290, 0, 1600, NULL),
  (148, 64, 15, 1, 3990, 0, 2900, 6),
  (149, 64, 13, 1, 2590, 0, 1800, 3),
  (150, 64, 20, 2, 1890, 0, 1300, NULL),
  (151, 65, 3, 20, 2590, 0, 1900, NULL),
  (152, 65, 7, 30, 890, 0, 600, NULL),
  (153, 65, 2, 15, 1490, 0, 1050, NULL),
  (154, 65, 20, 24, 1890, 0, 1300, NULL),
  (155, 66, 1, 2, 1090, 0, 780, 1),
  (156, 66, 20, 1, 1890, 0, 1300, NULL),
  (157, 67, 7, 3, 890, 0, 600, NULL),
  (158, 67, 22, 3, 2190, 0, 1500, NULL),
  (159, 68, 18, 2, 2790, 0, 1900, NULL),
  (160, 68, 3, 3, 2590, 0, 1900, NULL);

INSERT INTO venta_detalle (id, venta_id, producto_id, cantidad, precio_unitario, descuento, costo_unitario, lote_id) VALUES
  (161, 69, 14, 3, 3690, 0, 2600, 4),
  (162, 70, 14, 2, 3690, 0, 2600, 4),
  (163, 70, 18, 3, 2790, 0, 1900, NULL),
  (164, 70, 12, 2, 5490, 0, 3900, NULL),
  (165, 71, 6, 3, 490, 0, 320, 2),
  (166, 72, 20, 1, 1890, 0, 1300, NULL),
  (167, 72, 24, 1, 2290, 0, 1500, NULL),
  (168, 72, 13, 1, 2590, 0, 1800, 3),
  (169, 72, 9, 1, 1290, 0, 900, NULL),
  (170, 73, 25, 2, 1190, 0, 750, NULL),
  (171, 74, 7, 2, 890, 0, 600, NULL),
  (172, 75, 10, 3, 1090, 0, 750, NULL),
  (173, 75, 17, 3, 1390, 0, 900, NULL),
  (174, 76, 8, 1, 6990, 0, 4800, NULL),
  (175, 76, 17, 2, 1390, 0, 900, NULL),
  (176, 77, 1, 2, 1090, 0, 780, 1),
  (177, 78, 17, 3, 1390, 0, 900, NULL),
  (178, 79, 15, 3, 3990, 0, 2900, 6),
  (179, 80, 15, 1, 3990, 0, 2900, 6),
  (180, 80, 23, 1, 690, 0, 450, NULL),
  (181, 81, 11, 1, 2490, 0, 1700, NULL),
  (182, 81, 7, 3, 890, 0, 600, NULL),
  (183, 82, 13, 2, 2590, 0, 1800, 3),
  (184, 83, 14, 3, 3690, 0, 2600, 4),
  (185, 83, 20, 2, 1890, 0, 1300, NULL),
  (186, 84, 17, 3, 1390, 0, 900, NULL),
  (187, 85, 15, 2, 3990, 0, 2900, 6),
  (188, 85, 2, 3, 1490, 0, 1050, NULL),
  (189, 85, 20, 1, 1890, 0, 1300, NULL),
  (190, 86, 2, 2, 1490, 0, 1050, NULL),
  (191, 87, 25, 1, 1190, 0, 750, NULL),
  (192, 87, 14, 1, 3690, 0, 2600, 4),
  (193, 87, 7, 1, 890, 0, 600, NULL),
  (194, 88, 19, 2, 1890, 0, 1200, NULL),
  (195, 88, 20, 1, 1890, 0, 1300, NULL),
  (196, 88, 14, 1, 3690, 0, 2600, 4),
  (197, 88, 4, 1, 2290, 0, 1600, NULL),
  (198, 89, 1, 1, 1090, 0, 780, 1),
  (199, 89, 5, 1, 2190, 0, 1500, 9),
  (200, 89, 10, 3, 1090, 0, 750, NULL);

INSERT INTO venta_detalle (id, venta_id, producto_id, cantidad, precio_unitario, descuento, costo_unitario, lote_id) VALUES
  (201, 90, 8, 6, 6990, 0, 4800, NULL),
  (202, 90, 18, 12, 2790, 0, 1900, NULL),
  (203, 90, 19, 6, 1890, 0, 1200, NULL),
  (204, 91, 13, 1, 2590, 0, 1800, 3),
  (205, 91, 18, 1, 2790, 0, 1900, NULL),
  (206, 91, 5, 2, 2190, 0, 1500, 9),
  (207, 91, 1, 2, 1090, 0, 780, 1),
  (208, 92, 21, 2, 2390, 0, 1600, NULL),
  (209, 92, 11, 2, 2490, 0, 1700, NULL),
  (210, 92, 9, 2, 1290, 0, 900, NULL),
  (211, 92, 1, 1, 1090, 0, 780, 1),
  (212, 93, 3, 3, 2590, 0, 1900, NULL),
  (213, 93, 5, 3, 2190, 0, 1500, 9),
  (214, 94, 8, 2, 6990, 0, 4800, NULL),
  (215, 94, 22, 2, 2190, 0, 1500, NULL),
  (216, 94, 16, 1, 890, 0, 550, NULL),
  (217, 95, 20, 2, 1890, 0, 1300, NULL),
  (218, 96, 14, 1, 3690, 0, 2600, 4),
  (219, 97, 4, 2, 2290, 0, 1600, NULL),
  (220, 98, 10, 3, 1090, 0, 750, NULL),
  (221, 99, 17, 2, 1390, 0, 900, NULL),
  (222, 100, 16, 2, 890, 0, 550, NULL),
  (223, 100, 24, 2, 2290, 0, 1500, NULL),
  (224, 100, 2, 3, 1490, 0, 1050, NULL),
  (225, 101, 3, 2, 2590, 0, 1900, NULL),
  (226, 102, 2, 3, 1490, 0, 1050, NULL),
  (227, 102, 7, 3, 890, 0, 600, NULL),
  (228, 103, 16, 1, 890, 0, 550, NULL),
  (229, 104, 21, 3, 2390, 0, 1600, NULL),
  (230, 105, 7, 20, 890, 0, 600, NULL),
  (231, 105, 11, 6, 2490, 0, 1700, NULL),
  (232, 105, 12, 4, 5490, 0, 3900, NULL),
  (233, 106, 23, 1, 690, 0, 450, NULL),
  (234, 106, 6, 1, 490, 0, 320, 8),
  (235, 107, 4, 3, 2290, 0, 1600, NULL),
  (236, 107, 18, 1, 2790, 0, 1900, NULL),
  (237, 107, 19, 2, 1890, 0, 1200, NULL),
  (238, 108, 16, 2, 890, 0, 550, NULL),
  (239, 108, 21, 2, 2390, 0, 1600, NULL),
  (240, 109, 18, 2, 2790, 0, 1900, NULL);

INSERT INTO venta_detalle (id, venta_id, producto_id, cantidad, precio_unitario, descuento, costo_unitario, lote_id) VALUES
  (241, 110, 11, 2, 2490, 0, 1700, NULL),
  (242, 110, 3, 2, 2590, 0, 1900, NULL);

-- 13. Cotizaciones
INSERT INTO cotizacion (id, empresa_id, numero, cliente_id, usuario_id, fecha, vigencia_hasta, estado, venta_id, total) VALUES
  (1, 1, 29, 2, 4, '2026-10-20', '2026-11-01', 'VENCIDA', NULL, 119000),
  (2, 1, 30, 3, 4, '2026-11-15', '2026-11-30', 'CONVERTIDA', 65, 146210),
  (3, 1, 31, 1, 4, '2026-11-28', '2026-12-12', 'PENDIENTE', NULL, 178500),
  (4, 1, 32, 4, 4, '2026-11-30', '2026-12-14', 'ACEPTADA', NULL, 115120),
  (5, 1, 33, 5, 4, '2026-11-25', '2026-11-30', 'RECHAZADA', NULL, 124200);

INSERT INTO cotizacion_detalle (id, cotizacion_id, producto_id, cantidad, precio_unitario, descuento) VALUES
  (1, 1, 10, 50, 1090, 0),
  (2, 1, 9, 50, 1290, 0),
  (3, 2, 3, 20, 2590, 0),
  (4, 2, 7, 30, 890, 0),
  (5, 2, 2, 15, 1490, 0),
  (6, 2, 20, 24, 1890, 0),
  (7, 3, 1, 100, 1090, 5000),
  (8, 3, 2, 50, 1490, 0),
  (9, 4, 3, 24, 2590, 0),
  (10, 4, 4, 24, 2290, 2000),
  (11, 5, 6, 120, 490, 0),
  (12, 5, 1, 60, 1090, 0);

-- 14. Cuentas por cobrar y cobros
INSERT INTO cuenta_por_cobrar (id, empresa_id, cliente_id, venta_id, fecha_emision, fecha_vencimiento, monto_total, saldo, estado) VALUES
  (1, 1, 1, 1, '2026-10-27', '2026-11-10', 52240, 52240, 'PENDIENTE'),
  (2, 1, 2, 13, '2026-11-05', '2026-11-20', 63140, 33140, 'PARCIAL'),
  (3, 1, 4, 32, '2026-11-10', '2026-11-25', 68280, 0, 'COBRADA'),
  (4, 1, 6, 60, '2026-11-18', '2026-12-18', 44160, 0, 'ANULADA'),
  (5, 1, 3, 65, '2026-11-20', '2026-12-05', 146210, 146210, 'PENDIENTE'),
  (6, 1, 7, 90, '2026-11-28', '2026-12-28', 86760, 86760, 'PENDIENTE'),
  (7, 1, 1, 105, '2026-12-01', '2026-12-31', 54700, 54700, 'PENDIENTE');

INSERT INTO cobro (id, cuenta_por_cobrar_id, usuario_id, fecha, monto, medio_pago, referencia) VALUES
  (1, 2, 4, '2026-11-18', 30000, 'TRANSFERENCIA', 'Transf. Banco Estado 99812'),
  (2, 3, 4, '2026-11-24', 68280, 'TRANSFERENCIA', 'Transf. Santander 55120');

-- 15. Cuentas por pagar y pagos a proveedores
INSERT INTO cuenta_por_pagar (id, empresa_id, proveedor_id, documento_id, orden_compra_id, fecha_emision, fecha_vencimiento, monto_total, saldo, estado) VALUES
  (1, 1, 1, 1, 1, '2026-10-22', '2026-11-21', 237619, 0, 'PAGADA'),
  (2, 1, 5, 2, 2, '2026-10-27', '2026-11-26', 252756, 152756, 'PARCIAL'),
  (3, 1, 3, 3, 3, '2026-11-04', '2026-12-04', 307734, 307734, 'PENDIENTE'),
  (4, 1, 2, 4, 4, '2026-11-10', '2026-12-25', 107100, 107100, 'PENDIENTE'),
  (5, 1, 4, 5, 5, '2026-11-10', '2026-11-25', 157080, 0, 'PAGADA'),
  (6, 1, 1, 6, 6, '2026-11-24', '2026-12-24', 62832, 62832, 'PENDIENTE'),
  (7, 1, 2, 7, 7, '2026-11-26', '2027-01-10', 165291, 165291, 'PENDIENTE'),
  (8, 1, 4, 8, 8, '2026-11-28', '2026-12-13', 130305, 80305, 'PARCIAL');

INSERT INTO pago_proveedor (id, cuenta_por_pagar_id, usuario_id, fecha, monto, medio_pago, referencia) VALUES
  (1, 1, 2, '2026-11-20', 237619, 'TRANSFERENCIA', 'Transf. BCI 300145'),
  (2, 2, 2, '2026-11-15', 100000, 'TRANSFERENCIA', 'Transf. BCI 300098'),
  (3, 5, 2, '2026-11-24', 157080, 'TRANSFERENCIA', 'Transf. BCI 300177'),
  (4, 8, 2, '2026-12-01', 50000, 'CHEQUE', 'Cheque N° 004512');

-- 16. Conteos físicos
INSERT INTO conteo_fisico (id, empresa_id, bodega_id, usuario_id, fecha, estado, observacion) VALUES
  (1, 1, 1, 3, '2026-11-14 18:05:00', 'AJUSTADO', 'Conteo semanal sala de ventas (merma)'),
  (2, 1, 2, 3, '2026-12-01 19:00:00', 'CERRADO', 'Conteo mensual bodega trasera, pendiente de ajuste');

INSERT INTO conteo_fisico_detalle (id, conteo_id, producto_id, cantidad_sistema, cantidad_contada, diferencia) VALUES
  (1, 1, 5, 26, 23, -3),
  (2, 1, 6, 53, 51, -2),
  (3, 1, 1, 63, 63, 0),
  (4, 1, 2, 44, 44, 0),
  (5, 1, 3, 61, 62, 1),
  (6, 1, 7, 110, 110, 0),
  (7, 2, 4, 120, 120, 0),
  (8, 2, 16, 60, 60, 0),
  (9, 2, 23, 40, 38, -2),
  (10, 2, 20, 24, 24, 0),
  (11, 2, 9, 50, 49, -1);

-- 17. Movimientos de inventario (kardex)
INSERT INTO movimiento_inventario (id, empresa_id, producto_id, bodega_id, lote_id, tipo, cantidad, costo_unitario, saldo_posterior, referencia_tipo, referencia_id, motivo, usuario_id, fecha) VALUES
  (1, 1, 2, 1, NULL, 'AJUSTE_POSITIVO', 53, 1050, 53, 'MANUAL', NULL, 'Inventario inicial al poner en marcha SIGEM', 1, '2026-10-01 08:00:00'),
  (2, 1, 3, 1, NULL, 'AJUSTE_POSITIVO', 83, 1900, 83, 'MANUAL', NULL, 'Inventario inicial al poner en marcha SIGEM', 1, '2026-10-01 08:00:00'),
  (3, 1, 3, 2, NULL, 'AJUSTE_POSITIVO', 36, 1900, 36, 'MANUAL', NULL, 'Inventario inicial al poner en marcha SIGEM', 1, '2026-10-01 08:00:00'),
  (4, 1, 4, 1, NULL, 'AJUSTE_POSITIVO', 39, 1600, 39, 'MANUAL', NULL, 'Inventario inicial al poner en marcha SIGEM', 1, '2026-10-01 08:00:00'),
  (5, 1, 4, 2, NULL, 'AJUSTE_POSITIVO', 90, 1600, 90, 'MANUAL', NULL, 'Inventario inicial al poner en marcha SIGEM', 1, '2026-10-01 08:00:00'),
  (6, 1, 7, 1, NULL, 'AJUSTE_POSITIVO', 92, 600, 92, 'MANUAL', NULL, 'Inventario inicial al poner en marcha SIGEM', 1, '2026-10-01 08:00:00'),
  (7, 1, 7, 2, NULL, 'AJUSTE_POSITIVO', 10, 600, 10, 'MANUAL', NULL, 'Inventario inicial al poner en marcha SIGEM', 1, '2026-10-01 08:00:00'),
  (8, 1, 8, 1, NULL, 'AJUSTE_POSITIVO', 23, 4800, 23, 'MANUAL', NULL, 'Inventario inicial al poner en marcha SIGEM', 1, '2026-10-01 08:00:00'),
  (9, 1, 9, 1, NULL, 'AJUSTE_POSITIVO', 55, 900, 55, 'MANUAL', NULL, 'Inventario inicial al poner en marcha SIGEM', 1, '2026-10-01 08:00:00'),
  (10, 1, 9, 2, NULL, 'AJUSTE_POSITIVO', 25, 900, 25, 'MANUAL', NULL, 'Inventario inicial al poner en marcha SIGEM', 1, '2026-10-01 08:00:00'),
  (11, 1, 10, 1, NULL, 'AJUSTE_POSITIVO', 53, 750, 53, 'MANUAL', NULL, 'Inventario inicial al poner en marcha SIGEM', 1, '2026-10-01 08:00:00'),
  (12, 1, 11, 1, NULL, 'AJUSTE_POSITIVO', 30, 1700, 30, 'MANUAL', NULL, 'Inventario inicial al poner en marcha SIGEM', 1, '2026-10-01 08:00:00'),
  (13, 1, 12, 1, NULL, 'AJUSTE_POSITIVO', 24, 3900, 24, 'MANUAL', NULL, 'Inventario inicial al poner en marcha SIGEM', 1, '2026-10-01 08:00:00'),
  (14, 1, 16, 1, NULL, 'AJUSTE_POSITIVO', 57, 550, 57, 'MANUAL', NULL, 'Inventario inicial al poner en marcha SIGEM', 1, '2026-10-01 08:00:00'),
  (15, 1, 16, 2, NULL, 'AJUSTE_POSITIVO', 30, 550, 30, 'MANUAL', NULL, 'Inventario inicial al poner en marcha SIGEM', 1, '2026-10-01 08:00:00'),
  (16, 1, 17, 1, NULL, 'AJUSTE_POSITIVO', 23, 900, 23, 'MANUAL', NULL, 'Inventario inicial al poner en marcha SIGEM', 1, '2026-10-01 08:00:00'),
  (17, 1, 18, 1, NULL, 'AJUSTE_POSITIVO', 23, 1900, 23, 'MANUAL', NULL, 'Inventario inicial al poner en marcha SIGEM', 1, '2026-10-01 08:00:00'),
  (18, 1, 20, 1, NULL, 'AJUSTE_POSITIVO', 80, 1300, 80, 'MANUAL', NULL, 'Inventario inicial al poner en marcha SIGEM', 1, '2026-10-01 08:00:00'),
  (19, 1, 20, 2, NULL, 'AJUSTE_POSITIVO', 24, 1300, 24, 'MANUAL', NULL, 'Inventario inicial al poner en marcha SIGEM', 1, '2026-10-01 08:00:00'),
  (20, 1, 21, 1, NULL, 'AJUSTE_POSITIVO', 24, 1600, 24, 'MANUAL', NULL, 'Inventario inicial al poner en marcha SIGEM', 1, '2026-10-01 08:00:00'),
  (21, 1, 22, 1, NULL, 'AJUSTE_POSITIVO', 14, 1500, 14, 'MANUAL', NULL, 'Inventario inicial al poner en marcha SIGEM', 1, '2026-10-01 08:00:00'),
  (22, 1, 23, 1, NULL, 'AJUSTE_POSITIVO', 62, 450, 62, 'MANUAL', NULL, 'Inventario inicial al poner en marcha SIGEM', 1, '2026-10-01 08:00:00'),
  (23, 1, 23, 2, NULL, 'AJUSTE_POSITIVO', 40, 450, 40, 'MANUAL', NULL, 'Inventario inicial al poner en marcha SIGEM', 1, '2026-10-01 08:00:00'),
  (24, 1, 24, 1, NULL, 'AJUSTE_POSITIVO', 34, 1500, 34, 'MANUAL', NULL, 'Inventario inicial al poner en marcha SIGEM', 1, '2026-10-01 08:00:00'),
  (25, 1, 25, 1, NULL, 'AJUSTE_POSITIVO', 10, 750, 10, 'MANUAL', NULL, 'Inventario inicial al poner en marcha SIGEM', 1, '2026-10-01 08:00:00'),
  (26, 1, 1, 1, 1, 'ENTRADA_COMPRA', 96, 780, 96, 'RECEPCION', 1, 'Recepción OC-0042', 3, '2026-10-22 09:30:00'),
  (27, 1, 6, 1, 2, 'ENTRADA_COMPRA', 60, 320, 60, 'RECEPCION', 1, 'Recepción OC-0042', 3, '2026-10-22 09:30:00'),
  (28, 1, 13, 1, 3, 'ENTRADA_COMPRA', 24, 1800, 24, 'RECEPCION', 1, 'Recepción OC-0042', 3, '2026-10-22 09:30:00'),
  (29, 1, 14, 1, 4, 'ENTRADA_COMPRA', 24, 2600, 24, 'RECEPCION', 1, 'Recepción OC-0042', 3, '2026-10-22 09:30:00'),
  (30, 1, 8, 2, NULL, 'ENTRADA_COMPRA', 24, 4800, 24, 'RECEPCION', 2, 'Recepción OC-0043', 3, '2026-10-27 10:15:00'),
  (31, 1, 18, 2, NULL, 'ENTRADA_COMPRA', 36, 1900, 36, 'RECEPCION', 2, 'Recepción OC-0043', 3, '2026-10-27 10:15:00'),
  (32, 1, 19, 2, NULL, 'ENTRADA_COMPRA', 24, 1200, 24, 'RECEPCION', 2, 'Recepción OC-0043', 3, '2026-10-27 10:15:00'),
  (33, 1, 1, 1, 1, 'SALIDA_VENTA', 20, 780, 76, 'VENTA', 1, 'Venta V-1001', 4, '2026-10-27 11:15:00'),
  (34, 1, 2, 1, NULL, 'SALIDA_VENTA', 10, 1050, 43, 'VENTA', 1, 'Venta V-1001', 4, '2026-10-27 11:15:00'),
  (35, 1, 3, 1, NULL, 'SALIDA_VENTA', 6, 1900, 77, 'VENTA', 1, 'Venta V-1001', 4, '2026-10-27 11:15:00'),
  (36, 1, 8, 2, NULL, 'TRASPASO_SALIDA', 12, 4800, 12, 'TRASPASO', NULL, 'Traspaso Bodega trasera → Sala de ventas', 3, '2026-10-28 08:30:00'),
  (37, 1, 8, 1, NULL, 'TRASPASO_ENTRADA', 12, 4800, 35, 'TRASPASO', NULL, 'Traspaso Bodega trasera → Sala de ventas', 3, '2026-10-28 08:30:00'),
  (38, 1, 18, 2, NULL, 'TRASPASO_SALIDA', 24, 1900, 12, 'TRASPASO', NULL, 'Traspaso Bodega trasera → Sala de ventas', 3, '2026-10-28 08:30:00'),
  (39, 1, 18, 1, NULL, 'TRASPASO_ENTRADA', 24, 1900, 47, 'TRASPASO', NULL, 'Traspaso Bodega trasera → Sala de ventas', 3, '2026-10-28 08:30:00'),
  (40, 1, 19, 2, NULL, 'TRASPASO_SALIDA', 24, 1200, 0, 'TRASPASO', NULL, 'Traspaso Bodega trasera → Sala de ventas', 3, '2026-10-28 08:30:00'),
  (41, 1, 19, 1, NULL, 'TRASPASO_ENTRADA', 24, 1200, 24, 'TRASPASO', NULL, 'Traspaso Bodega trasera → Sala de ventas', 3, '2026-10-28 08:30:00'),
  (42, 1, 11, 1, NULL, 'SALIDA_VENTA', 2, 1700, 28, 'VENTA', 2, 'Venta V-1002', 4, '2026-11-01 09:09:42'),
  (43, 1, 14, 1, 4, 'SALIDA_VENTA', 1, 2600, 23, 'VENTA', 3, 'Venta V-1003', 4, '2026-11-01 15:51:47'),
  (44, 1, 20, 1, NULL, 'SALIDA_VENTA', 3, 1300, 77, 'VENTA', 3, 'Venta V-1003', 4, '2026-11-01 15:51:47'),
  (45, 1, 20, 1, NULL, 'SALIDA_VENTA', 2, 1300, 75, 'VENTA', 4, 'Venta V-1004', 4, '2026-11-01 16:55:59'),
  (46, 1, 8, 1, NULL, 'SALIDA_VENTA', 3, 4800, 32, 'VENTA', 4, 'Venta V-1004', 4, '2026-11-01 16:55:59'),
  (47, 1, 21, 1, NULL, 'SALIDA_VENTA', 1, 1600, 23, 'VENTA', 5, 'Venta V-1005', 6, '2026-11-01 17:00:03'),
  (48, 1, 7, 1, NULL, 'SALIDA_VENTA', 1, 600, 91, 'VENTA', 5, 'Venta V-1005', 6, '2026-11-01 17:00:03'),
  (49, 1, 20, 1, NULL, 'SALIDA_VENTA', 3, 1300, 72, 'VENTA', 5, 'Venta V-1005', 6, '2026-11-01 17:00:03'),
  (50, 1, 8, 1, NULL, 'SALIDA_VENTA', 3, 4800, 29, 'VENTA', 6, 'Venta V-1006', 4, '2026-11-01 20:22:06');

INSERT INTO movimiento_inventario (id, empresa_id, producto_id, bodega_id, lote_id, tipo, cantidad, costo_unitario, saldo_posterior, referencia_tipo, referencia_id, motivo, usuario_id, fecha) VALUES
  (51, 1, 24, 1, NULL, 'SALIDA_VENTA', 1, 1500, 33, 'VENTA', 7, 'Venta V-1007', 4, '2026-11-02 09:11:34'),
  (52, 1, 4, 1, NULL, 'SALIDA_VENTA', 2, 1600, 37, 'VENTA', 7, 'Venta V-1007', 4, '2026-11-02 09:11:34'),
  (53, 1, 16, 1, NULL, 'SALIDA_VENTA', 1, 550, 56, 'VENTA', 7, 'Venta V-1007', 4, '2026-11-02 09:11:34'),
  (54, 1, 12, 1, NULL, 'SALIDA_VENTA', 2, 3900, 22, 'VENTA', 7, 'Venta V-1007', 4, '2026-11-02 09:11:34'),
  (55, 1, 2, 1, NULL, 'SALIDA_VENTA', 2, 1050, 41, 'VENTA', 8, 'Venta V-1008', 4, '2026-11-02 15:58:54'),
  (56, 1, 18, 1, NULL, 'SALIDA_VENTA', 2, 1900, 45, 'VENTA', 9, 'Venta V-1009', 4, '2026-11-03 10:49:14'),
  (57, 1, 22, 1, NULL, 'SALIDA_VENTA', 3, 1500, 11, 'VENTA', 9, 'Venta V-1009', 4, '2026-11-03 10:49:14'),
  (58, 1, 17, 1, NULL, 'SALIDA_VENTA', 2, 900, 21, 'VENTA', 9, 'Venta V-1009', 4, '2026-11-03 10:49:14'),
  (59, 1, 23, 1, NULL, 'SALIDA_VENTA', 3, 450, 59, 'VENTA', 9, 'Venta V-1009', 4, '2026-11-03 10:49:14'),
  (60, 1, 1, 1, 1, 'SALIDA_VENTA', 3, 780, 73, 'VENTA', 10, 'Venta V-1010', 4, '2026-11-03 13:13:25'),
  (61, 1, 10, 1, NULL, 'SALIDA_VENTA', 3, 750, 50, 'VENTA', 10, 'Venta V-1010', 4, '2026-11-03 13:13:25'),
  (62, 1, 25, 1, NULL, 'SALIDA_VENTA', 1, 750, 9, 'VENTA', 10, 'Venta V-1010', 4, '2026-11-03 13:13:25'),
  (63, 1, 4, 2, NULL, 'ENTRADA_COMPRA', 120, 1600, 210, 'RECEPCION', 3, 'Recepción OC-0044', 3, '2026-11-04 08:40:00'),
  (64, 1, 16, 2, NULL, 'ENTRADA_COMPRA', 60, 550, 90, 'RECEPCION', 3, 'Recepción OC-0044', 3, '2026-11-04 08:40:00'),
  (65, 1, 17, 2, NULL, 'ENTRADA_COMPRA', 48, 900, 48, 'RECEPCION', 3, 'Recepción OC-0044', 3, '2026-11-04 08:40:00'),
  (66, 1, 6, 1, 2, 'SALIDA_VENTA', 2, 320, 58, 'VENTA', 11, 'Venta V-1011', 4, '2026-11-04 10:29:49'),
  (67, 1, 1, 1, 1, 'SALIDA_VENTA', 2, 780, 71, 'VENTA', 12, 'Venta V-1012', 6, '2026-11-04 20:24:56'),
  (68, 1, 4, 2, NULL, 'TRASPASO_SALIDA', 48, 1600, 162, 'TRASPASO', NULL, 'Traspaso Bodega trasera → Sala de ventas', 3, '2026-11-05 08:15:00'),
  (69, 1, 4, 1, NULL, 'TRASPASO_ENTRADA', 48, 1600, 85, 'TRASPASO', NULL, 'Traspaso Bodega trasera → Sala de ventas', 3, '2026-11-05 08:15:00'),
  (70, 1, 16, 2, NULL, 'TRASPASO_SALIDA', 30, 550, 60, 'TRASPASO', NULL, 'Traspaso Bodega trasera → Sala de ventas', 3, '2026-11-05 08:15:00'),
  (71, 1, 16, 1, NULL, 'TRASPASO_ENTRADA', 30, 550, 86, 'TRASPASO', NULL, 'Traspaso Bodega trasera → Sala de ventas', 3, '2026-11-05 08:15:00'),
  (72, 1, 17, 2, NULL, 'TRASPASO_SALIDA', 24, 900, 24, 'TRASPASO', NULL, 'Traspaso Bodega trasera → Sala de ventas', 3, '2026-11-05 08:15:00'),
  (73, 1, 17, 1, NULL, 'TRASPASO_ENTRADA', 24, 900, 45, 'TRASPASO', NULL, 'Traspaso Bodega trasera → Sala de ventas', 3, '2026-11-05 08:15:00'),
  (74, 1, 4, 2, NULL, 'DEVOLUCION_COMPRA', 6, 1600, 156, 'MANUAL', NULL, 'Botellas dañadas en el despacho (NC 441)', 3, '2026-11-05 09:00:00'),
  (75, 1, 9, 1, NULL, 'SALIDA_VENTA', 20, 900, 35, 'VENTA', 13, 'Venta V-1013', 4, '2026-11-05 10:30:00'),
  (76, 1, 10, 1, NULL, 'SALIDA_VENTA', 20, 750, 30, 'VENTA', 13, 'Venta V-1013', 4, '2026-11-05 10:30:00'),
  (77, 1, 13, 1, 3, 'SALIDA_VENTA', 6, 1800, 18, 'VENTA', 13, 'Venta V-1013', 4, '2026-11-05 10:30:00'),
  (78, 1, 21, 1, NULL, 'SALIDA_VENTA', 1, 1600, 22, 'VENTA', 14, 'Venta V-1014', 6, '2026-11-05 12:01:46'),
  (79, 1, 3, 1, NULL, 'SALIDA_VENTA', 2, 1900, 75, 'VENTA', 15, 'Venta V-1015', 4, '2026-11-05 17:57:07'),
  (80, 1, 21, 1, NULL, 'SALIDA_VENTA', 2, 1600, 20, 'VENTA', 16, 'Venta V-1016', 4, '2026-11-05 18:19:44'),
  (81, 1, 10, 1, NULL, 'SALIDA_VENTA', 3, 750, 27, 'VENTA', 16, 'Venta V-1016', 4, '2026-11-05 18:19:44'),
  (82, 1, 12, 1, NULL, 'SALIDA_VENTA', 2, 3900, 20, 'VENTA', 17, 'Venta V-1017', 4, '2026-11-06 13:53:30'),
  (83, 1, 14, 1, 4, 'SALIDA_VENTA', 1, 2600, 22, 'VENTA', 17, 'Venta V-1017', 4, '2026-11-06 13:53:30'),
  (84, 1, 13, 1, 3, 'SALIDA_VENTA', 2, 1800, 16, 'VENTA', 17, 'Venta V-1017', 4, '2026-11-06 13:53:30'),
  (85, 1, 1, 1, 1, 'SALIDA_VENTA', 3, 780, 68, 'VENTA', 17, 'Venta V-1017', 4, '2026-11-06 13:53:30'),
  (86, 1, 3, 1, NULL, 'SALIDA_VENTA', 3, 1900, 72, 'VENTA', 18, 'Venta V-1018', 4, '2026-11-06 14:35:20'),
  (87, 1, 20, 1, NULL, 'SALIDA_VENTA', 1, 1300, 71, 'VENTA', 19, 'Venta V-1019', 6, '2026-11-06 19:07:20'),
  (88, 1, 19, 1, NULL, 'SALIDA_VENTA', 3, 1200, 21, 'VENTA', 20, 'Venta V-1020', 4, '2026-11-06 20:20:08'),
  (89, 1, 10, 1, NULL, 'SALIDA_VENTA', 3, 750, 24, 'VENTA', 21, 'Venta V-1021', 6, '2026-11-07 11:26:13'),
  (90, 1, 14, 1, 4, 'SALIDA_VENTA', 1, 2600, 21, 'VENTA', 21, 'Venta V-1021', 6, '2026-11-07 11:26:13'),
  (91, 1, 16, 1, NULL, 'SALIDA_VENTA', 1, 550, 85, 'VENTA', 22, 'Venta V-1022', 6, '2026-11-07 11:57:31'),
  (92, 1, 20, 1, NULL, 'SALIDA_VENTA', 3, 1300, 68, 'VENTA', 23, 'Venta V-1023', 6, '2026-11-07 14:56:00'),
  (93, 1, 12, 1, NULL, 'SALIDA_VENTA', 3, 3900, 17, 'VENTA', 24, 'Venta V-1024', 6, '2026-11-07 15:27:38'),
  (94, 1, 16, 1, NULL, 'SALIDA_VENTA', 3, 550, 82, 'VENTA', 24, 'Venta V-1024', 6, '2026-11-07 15:27:38'),
  (95, 1, 4, 1, NULL, 'SALIDA_VENTA', 3, 1600, 82, 'VENTA', 24, 'Venta V-1024', 6, '2026-11-07 15:27:38'),
  (96, 1, 21, 1, NULL, 'SALIDA_VENTA', 2, 1600, 18, 'VENTA', 25, 'Venta V-1025', 4, '2026-11-07 18:25:38'),
  (97, 1, 9, 1, NULL, 'SALIDA_VENTA', 3, 900, 32, 'VENTA', 25, 'Venta V-1025', 4, '2026-11-07 18:25:38'),
  (98, 1, 6, 1, 2, 'SALIDA_VENTA', 1, 320, 57, 'VENTA', 25, 'Venta V-1025', 4, '2026-11-07 18:25:38'),
  (99, 1, 1, 1, 1, 'SALIDA_VENTA', 3, 780, 65, 'VENTA', 26, 'Venta V-1026', 4, '2026-11-08 15:06:23'),
  (100, 1, 13, 1, 3, 'SALIDA_VENTA', 1, 1800, 15, 'VENTA', 26, 'Venta V-1026', 4, '2026-11-08 15:06:23');

INSERT INTO movimiento_inventario (id, empresa_id, producto_id, bodega_id, lote_id, tipo, cantidad, costo_unitario, saldo_posterior, referencia_tipo, referencia_id, motivo, usuario_id, fecha) VALUES
  (101, 1, 11, 1, NULL, 'SALIDA_VENTA', 3, 1700, 25, 'VENTA', 26, 'Venta V-1026', 4, '2026-11-08 15:06:23'),
  (102, 1, 17, 1, NULL, 'SALIDA_VENTA', 3, 900, 42, 'VENTA', 27, 'Venta V-1027', 6, '2026-11-08 17:40:05'),
  (103, 1, 23, 1, NULL, 'SALIDA_VENTA', 2, 450, 57, 'VENTA', 27, 'Venta V-1027', 6, '2026-11-08 17:40:05'),
  (104, 1, 6, 1, 2, 'SALIDA_VENTA', 2, 320, 55, 'VENTA', 28, 'Venta V-1028', 6, '2026-11-08 19:40:54'),
  (105, 1, 21, 1, NULL, 'SALIDA_VENTA', 1, 1600, 17, 'VENTA', 28, 'Venta V-1028', 6, '2026-11-08 19:40:54'),
  (106, 1, 9, 1, NULL, 'SALIDA_VENTA', 2, 900, 30, 'VENTA', 28, 'Venta V-1028', 6, '2026-11-08 19:40:54'),
  (107, 1, 14, 1, 4, 'SALIDA_VENTA', 1, 2600, 20, 'VENTA', 29, 'Venta V-1029', 4, '2026-11-09 11:18:54'),
  (108, 1, 2, 1, NULL, 'SALIDA_VENTA', 3, 1050, 38, 'VENTA', 29, 'Venta V-1029', 4, '2026-11-09 11:18:54'),
  (109, 1, 16, 1, NULL, 'SALIDA_VENTA', 1, 550, 81, 'VENTA', 29, 'Venta V-1029', 4, '2026-11-09 11:18:54'),
  (110, 1, 16, 1, NULL, 'SALIDA_VENTA', 1, 550, 80, 'VENTA', 30, 'Venta V-1030', 4, '2026-11-09 11:40:19'),
  (111, 1, 23, 1, NULL, 'SALIDA_VENTA', 2, 450, 55, 'VENTA', 31, 'Venta V-1031', 6, '2026-11-09 15:04:49'),
  (112, 1, 10, 1, NULL, 'SALIDA_VENTA', 1, 750, 23, 'VENTA', 31, 'Venta V-1031', 6, '2026-11-09 15:04:49'),
  (113, 1, 14, 1, 4, 'SALIDA_VENTA', 1, 2600, 19, 'VENTA', 31, 'Venta V-1031', 6, '2026-11-09 15:04:49'),
  (114, 1, 5, 1, 5, 'ENTRADA_COMPRA', 30, 1500, 30, 'RECEPCION', 5, 'Recepción OC-0046', 3, '2026-11-10 07:50:00'),
  (115, 1, 15, 1, 6, 'ENTRADA_COMPRA', 30, 2900, 30, 'RECEPCION', 5, 'Recepción OC-0046', 3, '2026-11-10 07:50:00'),
  (116, 1, 2, 2, NULL, 'ENTRADA_COMPRA', 20, 1050, 20, 'RECEPCION', 4, 'Recepción OC-0045', 3, '2026-11-10 11:20:00'),
  (117, 1, 7, 2, NULL, 'ENTRADA_COMPRA', 40, 600, 50, 'RECEPCION', 4, 'Recepción OC-0045', 3, '2026-11-10 11:20:00'),
  (118, 1, 9, 2, NULL, 'ENTRADA_COMPRA', 50, 900, 75, 'RECEPCION', 4, 'Recepción OC-0045', 3, '2026-11-10 11:20:00'),
  (119, 1, 3, 1, NULL, 'SALIDA_VENTA', 10, 1900, 62, 'VENTA', 32, 'Venta V-1032', 4, '2026-11-10 12:00:00'),
  (120, 1, 2, 1, NULL, 'SALIDA_VENTA', 10, 1050, 28, 'VENTA', 32, 'Venta V-1032', 4, '2026-11-10 12:00:00'),
  (121, 1, 4, 1, NULL, 'SALIDA_VENTA', 12, 1600, 70, 'VENTA', 32, 'Venta V-1032', 4, '2026-11-10 12:00:00'),
  (122, 1, 21, 1, NULL, 'SALIDA_VENTA', 1, 1600, 16, 'VENTA', 33, 'Venta V-1033', 4, '2026-11-10 20:29:30'),
  (123, 1, 25, 1, NULL, 'SALIDA_VENTA', 1, 750, 8, 'VENTA', 34, 'Venta V-1034', 4, '2026-11-10 20:33:58'),
  (124, 1, 13, 1, 3, 'SALIDA_VENTA', 3, 1800, 12, 'VENTA', 34, 'Venta V-1034', 4, '2026-11-10 20:33:58'),
  (125, 1, 22, 1, NULL, 'SALIDA_VENTA', 1, 1500, 10, 'VENTA', 34, 'Venta V-1034', 4, '2026-11-10 20:33:58'),
  (126, 1, 2, 2, NULL, 'TRASPASO_SALIDA', 20, 1050, 0, 'TRASPASO', NULL, 'Traspaso Bodega trasera → Sala de ventas', 3, '2026-11-11 08:20:00'),
  (127, 1, 2, 1, NULL, 'TRASPASO_ENTRADA', 20, 1050, 48, 'TRASPASO', NULL, 'Traspaso Bodega trasera → Sala de ventas', 3, '2026-11-11 08:20:00'),
  (128, 1, 7, 2, NULL, 'TRASPASO_SALIDA', 20, 600, 30, 'TRASPASO', NULL, 'Traspaso Bodega trasera → Sala de ventas', 3, '2026-11-11 08:20:00'),
  (129, 1, 7, 1, NULL, 'TRASPASO_ENTRADA', 20, 600, 111, 'TRASPASO', NULL, 'Traspaso Bodega trasera → Sala de ventas', 3, '2026-11-11 08:20:00'),
  (130, 1, 9, 2, NULL, 'TRASPASO_SALIDA', 25, 900, 50, 'TRASPASO', NULL, 'Traspaso Bodega trasera → Sala de ventas', 3, '2026-11-11 08:20:00'),
  (131, 1, 9, 1, NULL, 'TRASPASO_ENTRADA', 25, 900, 55, 'TRASPASO', NULL, 'Traspaso Bodega trasera → Sala de ventas', 3, '2026-11-11 08:20:00'),
  (132, 1, 9, 1, NULL, 'SALIDA_VENTA', 1, 900, 54, 'VENTA', 35, 'Venta V-1035', 4, '2026-11-11 09:23:07'),
  (133, 1, 1, 1, 1, 'SALIDA_VENTA', 2, 780, 63, 'VENTA', 35, 'Venta V-1035', 4, '2026-11-11 09:23:07'),
  (134, 1, 4, 1, NULL, 'SALIDA_VENTA', 3, 1600, 67, 'VENTA', 35, 'Venta V-1035', 4, '2026-11-11 09:23:07'),
  (135, 1, 16, 1, NULL, 'SALIDA_VENTA', 3, 550, 77, 'VENTA', 36, 'Venta V-1036', 4, '2026-11-11 19:05:07'),
  (136, 1, 8, 1, NULL, 'SALIDA_VENTA', 3, 4800, 26, 'VENTA', 36, 'Venta V-1036', 4, '2026-11-11 19:05:07'),
  (137, 1, 17, 1, NULL, 'SALIDA_VENTA', 1, 900, 41, 'VENTA', 37, 'Venta V-1037', 4, '2026-11-11 19:23:30'),
  (138, 1, 25, 1, NULL, 'SALIDA_VENTA', 2, 750, 6, 'VENTA', 37, 'Venta V-1037', 4, '2026-11-11 19:23:30'),
  (139, 1, 12, 1, NULL, 'SALIDA_VENTA', 2, 3900, 15, 'VENTA', 38, 'Venta V-1038', 4, '2026-11-11 19:45:21'),
  (140, 1, 17, 1, NULL, 'SALIDA_VENTA', 1, 900, 40, 'VENTA', 38, 'Venta V-1038', 4, '2026-11-11 19:45:21'),
  (141, 1, 22, 1, NULL, 'SALIDA_VENTA', 3, 1500, 7, 'VENTA', 38, 'Venta V-1038', 4, '2026-11-11 19:45:21'),
  (142, 1, 21, 1, NULL, 'SALIDA_VENTA', 1, 1600, 15, 'VENTA', 38, 'Venta V-1038', 4, '2026-11-11 19:45:21'),
  (143, 1, 18, 1, NULL, 'SALIDA_VENTA', 2, 1900, 43, 'VENTA', 39, 'Venta V-1039', 4, '2026-11-12 14:34:27'),
  (144, 1, 22, 1, NULL, 'SALIDA_VENTA', 1, 1500, 6, 'VENTA', 40, 'Venta V-1040', 4, '2026-11-12 14:40:51'),
  (145, 1, 6, 1, 2, 'SALIDA_VENTA', 2, 320, 53, 'VENTA', 41, 'Venta V-1041', 4, '2026-11-13 10:30:26'),
  (146, 1, 24, 1, NULL, 'SALIDA_VENTA', 1, 1500, 32, 'VENTA', 41, 'Venta V-1041', 4, '2026-11-13 10:30:26'),
  (147, 1, 9, 1, NULL, 'SALIDA_VENTA', 3, 900, 51, 'VENTA', 42, 'Venta V-1042', 4, '2026-11-13 13:27:39'),
  (148, 1, 14, 1, 4, 'SALIDA_VENTA', 3, 2600, 16, 'VENTA', 42, 'Venta V-1042', 4, '2026-11-13 13:27:39'),
  (149, 1, 2, 1, NULL, 'SALIDA_VENTA', 1, 1050, 47, 'VENTA', 42, 'Venta V-1042', 4, '2026-11-13 13:27:39'),
  (150, 1, 23, 1, NULL, 'SALIDA_VENTA', 1, 450, 54, 'VENTA', 43, 'Venta V-1043', 4, '2026-11-14 11:59:07');

INSERT INTO movimiento_inventario (id, empresa_id, producto_id, bodega_id, lote_id, tipo, cantidad, costo_unitario, saldo_posterior, referencia_tipo, referencia_id, motivo, usuario_id, fecha) VALUES
  (151, 1, 10, 1, NULL, 'SALIDA_VENTA', 1, 750, 22, 'VENTA', 43, 'Venta V-1043', 4, '2026-11-14 11:59:07'),
  (152, 1, 12, 1, NULL, 'SALIDA_VENTA', 2, 3900, 13, 'VENTA', 43, 'Venta V-1043', 4, '2026-11-14 11:59:07'),
  (153, 1, 5, 1, 5, 'SALIDA_VENTA', 2, 1500, 28, 'VENTA', 44, 'Venta V-1044', 4, '2026-11-14 13:23:17'),
  (154, 1, 20, 1, NULL, 'SALIDA_VENTA', 1, 1300, 67, 'VENTA', 44, 'Venta V-1044', 4, '2026-11-14 13:23:17'),
  (155, 1, 7, 1, NULL, 'SALIDA_VENTA', 1, 600, 110, 'VENTA', 44, 'Venta V-1044', 4, '2026-11-14 13:23:17'),
  (156, 1, 2, 1, NULL, 'SALIDA_VENTA', 3, 1050, 44, 'VENTA', 45, 'Venta V-1045', 4, '2026-11-14 15:54:41'),
  (157, 1, 9, 1, NULL, 'SALIDA_VENTA', 3, 900, 48, 'VENTA', 45, 'Venta V-1045', 4, '2026-11-14 15:54:41'),
  (158, 1, 21, 1, NULL, 'SALIDA_VENTA', 2, 1600, 13, 'VENTA', 45, 'Venta V-1045', 4, '2026-11-14 15:54:41'),
  (159, 1, 3, 1, NULL, 'SALIDA_VENTA', 1, 1900, 61, 'VENTA', 46, 'Venta V-1046', 6, '2026-11-14 17:48:02'),
  (160, 1, 16, 1, NULL, 'SALIDA_VENTA', 3, 550, 74, 'VENTA', 46, 'Venta V-1046', 6, '2026-11-14 17:48:02'),
  (161, 1, 18, 1, NULL, 'SALIDA_VENTA', 1, 1900, 42, 'VENTA', 46, 'Venta V-1046', 6, '2026-11-14 17:48:02'),
  (162, 1, 4, 1, NULL, 'SALIDA_VENTA', 1, 1600, 66, 'VENTA', 47, 'Venta V-1047', 6, '2026-11-14 17:51:42'),
  (163, 1, 14, 1, 4, 'SALIDA_VENTA', 1, 2600, 15, 'VENTA', 47, 'Venta V-1047', 6, '2026-11-14 17:51:42'),
  (164, 1, 5, 1, 5, 'SALIDA_VENTA', 2, 1500, 26, 'VENTA', 47, 'Venta V-1047', 6, '2026-11-14 17:51:42'),
  (165, 1, 5, 1, 5, 'AJUSTE_NEGATIVO', 3, 1500, 23, 'CONTEO', 1, 'Conteo #1 (merma)', 3, '2026-11-14 18:05:00'),
  (166, 1, 6, 1, 2, 'AJUSTE_NEGATIVO', 2, 320, 51, 'CONTEO', 1, 'Conteo #1 (merma)', 3, '2026-11-14 18:05:00'),
  (167, 1, 3, 1, NULL, 'AJUSTE_POSITIVO', 1, 1900, 62, 'CONTEO', 1, 'Conteo #1', 3, '2026-11-14 18:05:00'),
  (168, 1, 3, 2, NULL, 'TRASPASO_SALIDA', 12, 1900, 24, 'TRASPASO', NULL, 'Traspaso Bodega trasera → Sala de ventas', 3, '2026-11-15 08:10:00'),
  (169, 1, 3, 1, NULL, 'TRASPASO_ENTRADA', 12, 1900, 74, 'TRASPASO', NULL, 'Traspaso Bodega trasera → Sala de ventas', 3, '2026-11-15 08:10:00'),
  (170, 1, 6, 1, 2, 'SALIDA_VENTA', 2, 320, 49, 'VENTA', 48, 'Venta V-1048', 6, '2026-11-15 09:21:20'),
  (171, 1, 19, 1, NULL, 'SALIDA_VENTA', 1, 1200, 20, 'VENTA', 48, 'Venta V-1048', 6, '2026-11-15 09:21:20'),
  (172, 1, 21, 1, NULL, 'SALIDA_VENTA', 2, 1600, 11, 'VENTA', 48, 'Venta V-1048', 6, '2026-11-15 09:21:20'),
  (173, 1, 6, 1, 2, 'SALIDA_VENTA', 2, 320, 47, 'VENTA', 49, 'Venta V-1049', 4, '2026-11-15 09:45:21'),
  (174, 1, 4, 1, NULL, 'SALIDA_VENTA', 1, 1600, 65, 'VENTA', 49, 'Venta V-1049', 4, '2026-11-15 09:45:21'),
  (175, 1, 16, 1, NULL, 'SALIDA_VENTA', 3, 550, 71, 'VENTA', 49, 'Venta V-1049', 4, '2026-11-15 09:45:21'),
  (176, 1, 25, 1, NULL, 'SALIDA_VENTA', 3, 750, 3, 'VENTA', 50, 'Venta V-1050', 6, '2026-11-15 11:45:34'),
  (177, 1, 5, 1, 5, 'SALIDA_VENTA', 3, 1500, 20, 'VENTA', 50, 'Venta V-1050', 6, '2026-11-15 11:45:34'),
  (178, 1, 23, 1, NULL, 'SALIDA_VENTA', 3, 450, 51, 'VENTA', 50, 'Venta V-1050', 6, '2026-11-15 11:45:34'),
  (179, 1, 4, 1, NULL, 'SALIDA_VENTA', 3, 1600, 62, 'VENTA', 50, 'Venta V-1050', 6, '2026-11-15 11:45:34'),
  (180, 1, 22, 1, NULL, 'SALIDA_VENTA', 2, 1500, 4, 'VENTA', 51, 'Venta V-1051', 4, '2026-11-15 19:03:53'),
  (181, 1, 3, 1, NULL, 'SALIDA_VENTA', 1, 1900, 73, 'VENTA', 51, 'Venta V-1051', 4, '2026-11-15 19:03:53'),
  (182, 1, 16, 1, NULL, 'SALIDA_VENTA', 2, 550, 69, 'VENTA', 52, 'Venta V-1052', 6, '2026-11-15 20:23:52'),
  (183, 1, 21, 1, NULL, 'SALIDA_VENTA', 2, 1600, 9, 'VENTA', 52, 'Venta V-1052', 6, '2026-11-15 20:23:52'),
  (184, 1, 13, 1, 3, 'SALIDA_VENTA', 1, 1800, 11, 'VENTA', 52, 'Venta V-1052', 6, '2026-11-15 20:23:52'),
  (185, 1, 1, 1, 1, 'SALIDA_VENTA', 3, 780, 60, 'VENTA', 53, 'Venta V-1053', 6, '2026-11-16 11:44:31'),
  (186, 1, 11, 1, NULL, 'SALIDA_VENTA', 2, 1700, 23, 'VENTA', 53, 'Venta V-1053', 6, '2026-11-16 11:44:31'),
  (187, 1, 12, 1, NULL, 'SALIDA_VENTA', 3, 3900, 10, 'VENTA', 54, 'Venta V-1054', 6, '2026-11-16 16:57:39'),
  (188, 1, 13, 1, 3, 'SALIDA_VENTA', 2, 1800, 9, 'VENTA', 54, 'Venta V-1054', 6, '2026-11-16 16:57:39'),
  (189, 1, 20, 1, NULL, 'SALIDA_VENTA', 3, 1300, 64, 'VENTA', 54, 'Venta V-1054', 6, '2026-11-16 16:57:39'),
  (190, 1, 21, 1, NULL, 'SALIDA_VENTA', 1, 1600, 8, 'VENTA', 54, 'Venta V-1054', 6, '2026-11-16 16:57:39'),
  (191, 1, 23, 1, NULL, 'SALIDA_VENTA', 1, 450, 50, 'VENTA', 55, 'Venta V-1055', 6, '2026-11-17 12:31:55'),
  (192, 1, 12, 1, NULL, 'SALIDA_VENTA', 2, 3900, 8, 'VENTA', 55, 'Venta V-1055', 6, '2026-11-17 12:31:55'),
  (193, 1, 19, 1, NULL, 'SALIDA_VENTA', 1, 1200, 19, 'VENTA', 55, 'Venta V-1055', 6, '2026-11-17 12:31:55'),
  (194, 1, 24, 1, NULL, 'SALIDA_VENTA', 2, 1500, 30, 'VENTA', 55, 'Venta V-1055', 6, '2026-11-17 12:31:55'),
  (195, 1, 6, 1, 2, 'SALIDA_VENTA', 3, 320, 44, 'VENTA', 56, 'Venta V-1056', 4, '2026-11-17 14:53:26'),
  (196, 1, 11, 1, NULL, 'SALIDA_VENTA', 2, 1700, 21, 'VENTA', 57, 'Venta V-1057', 4, '2026-11-17 19:42:30'),
  (197, 1, 15, 1, 6, 'SALIDA_VENTA', 3, 2900, 27, 'VENTA', 58, 'Venta V-1058', 4, '2026-11-17 20:43:16'),
  (198, 1, 8, 1, NULL, 'SALIDA_VENTA', 3, 4800, 23, 'VENTA', 58, 'Venta V-1058', 4, '2026-11-17 20:43:16'),
  (199, 1, 16, 1, NULL, 'SALIDA_VENTA', 3, 550, 66, 'VENTA', 58, 'Venta V-1058', 4, '2026-11-17 20:43:16'),
  (200, 1, 7, 1, NULL, 'SALIDA_VENTA', 1, 600, 109, 'VENTA', 58, 'Venta V-1058', 4, '2026-11-17 20:43:16');

INSERT INTO movimiento_inventario (id, empresa_id, producto_id, bodega_id, lote_id, tipo, cantidad, costo_unitario, saldo_posterior, referencia_tipo, referencia_id, motivo, usuario_id, fecha) VALUES
  (201, 1, 10, 1, NULL, 'SALIDA_VENTA', 3, 750, 19, 'VENTA', 59, 'Venta V-1059', 4, '2026-11-18 09:49:43'),
  (202, 1, 4, 1, NULL, 'SALIDA_VENTA', 12, 1600, 50, 'VENTA', 60, 'Venta V-1060', 4, '2026-11-18 16:00:00'),
  (203, 1, 17, 1, NULL, 'SALIDA_VENTA', 12, 900, 28, 'VENTA', 60, 'Venta V-1060', 4, '2026-11-18 16:00:00'),
  (204, 1, 4, 1, NULL, 'DEVOLUCION_VENTA', 12, 1600, 62, 'VENTA', 60, 'Anulación venta V-1060', 4, '2026-11-18 17:30:00'),
  (205, 1, 17, 1, NULL, 'DEVOLUCION_VENTA', 12, 900, 40, 'VENTA', 60, 'Anulación venta V-1060', 4, '2026-11-18 17:30:00'),
  (206, 1, 3, 1, NULL, 'SALIDA_VENTA', 3, 1900, 70, 'VENTA', 61, 'Venta V-1061', 6, '2026-11-18 19:53:25'),
  (207, 1, 17, 1, NULL, 'SALIDA_VENTA', 3, 900, 37, 'VENTA', 61, 'Venta V-1061', 6, '2026-11-18 19:53:25'),
  (208, 1, 19, 1, NULL, 'SALIDA_VENTA', 3, 1200, 16, 'VENTA', 61, 'Venta V-1061', 6, '2026-11-18 19:53:25'),
  (209, 1, 1, 1, 1, 'SALIDA_VENTA', 2, 780, 58, 'VENTA', 62, 'Venta V-1062', 4, '2026-11-19 12:02:27'),
  (210, 1, 21, 1, NULL, 'SALIDA_VENTA', 1, 1600, 7, 'VENTA', 62, 'Venta V-1062', 4, '2026-11-19 12:02:27'),
  (211, 1, 13, 1, 3, 'SALIDA_VENTA', 1, 1800, 8, 'VENTA', 63, 'Venta V-1063', 4, '2026-11-19 14:07:13'),
  (212, 1, 1, 1, 1, 'SALIDA_VENTA', 1, 780, 57, 'VENTA', 63, 'Venta V-1063', 4, '2026-11-19 14:07:13'),
  (213, 1, 4, 1, NULL, 'SALIDA_VENTA', 2, 1600, 60, 'VENTA', 63, 'Venta V-1063', 4, '2026-11-19 14:07:13'),
  (214, 1, 15, 1, 6, 'SALIDA_VENTA', 1, 2900, 26, 'VENTA', 64, 'Venta V-1064', 4, '2026-11-19 17:54:28'),
  (215, 1, 13, 1, 3, 'SALIDA_VENTA', 1, 1800, 7, 'VENTA', 64, 'Venta V-1064', 4, '2026-11-19 17:54:28'),
  (216, 1, 20, 1, NULL, 'SALIDA_VENTA', 2, 1300, 62, 'VENTA', 64, 'Venta V-1064', 4, '2026-11-19 17:54:28'),
  (217, 1, 4, 2, NULL, 'TRASPASO_SALIDA', 36, 1600, 120, 'TRASPASO', NULL, 'Traspaso Bodega trasera → Sala de ventas', 3, '2026-11-20 08:05:00'),
  (218, 1, 4, 1, NULL, 'TRASPASO_ENTRADA', 36, 1600, 96, 'TRASPASO', NULL, 'Traspaso Bodega trasera → Sala de ventas', 3, '2026-11-20 08:05:00'),
  (219, 1, 3, 1, NULL, 'SALIDA_VENTA', 20, 1900, 50, 'VENTA', 65, 'Venta V-1065', 4, '2026-11-20 09:45:00'),
  (220, 1, 7, 1, NULL, 'SALIDA_VENTA', 30, 600, 79, 'VENTA', 65, 'Venta V-1065', 4, '2026-11-20 09:45:00'),
  (221, 1, 2, 1, NULL, 'SALIDA_VENTA', 15, 1050, 29, 'VENTA', 65, 'Venta V-1065', 4, '2026-11-20 09:45:00'),
  (222, 1, 20, 1, NULL, 'SALIDA_VENTA', 24, 1300, 38, 'VENTA', 65, 'Venta V-1065', 4, '2026-11-20 09:45:00'),
  (223, 1, 1, 1, 1, 'SALIDA_VENTA', 2, 780, 55, 'VENTA', 66, 'Venta V-1066', 6, '2026-11-20 13:09:50'),
  (224, 1, 20, 1, NULL, 'SALIDA_VENTA', 1, 1300, 37, 'VENTA', 66, 'Venta V-1066', 6, '2026-11-20 13:09:50'),
  (225, 1, 7, 1, NULL, 'SALIDA_VENTA', 3, 600, 76, 'VENTA', 67, 'Venta V-1067', 6, '2026-11-20 19:16:02'),
  (226, 1, 22, 1, NULL, 'SALIDA_VENTA', 3, 1500, 1, 'VENTA', 67, 'Venta V-1067', 6, '2026-11-20 19:16:02'),
  (227, 1, 5, 1, 5, 'AJUSTE_NEGATIVO', 20, 1500, 0, 'MANUAL', NULL, 'Merma por vencimiento lote L261110-005', 3, '2026-11-21 08:00:00'),
  (228, 1, 18, 1, NULL, 'SALIDA_VENTA', 2, 1900, 40, 'VENTA', 68, 'Venta V-1068', 4, '2026-11-21 11:19:44'),
  (229, 1, 3, 1, NULL, 'SALIDA_VENTA', 3, 1900, 47, 'VENTA', 68, 'Venta V-1068', 4, '2026-11-21 11:19:44'),
  (230, 1, 14, 1, 4, 'SALIDA_VENTA', 3, 2600, 12, 'VENTA', 69, 'Venta V-1069', 6, '2026-11-21 15:33:47'),
  (231, 1, 14, 1, 4, 'SALIDA_VENTA', 2, 2600, 10, 'VENTA', 70, 'Venta V-1070', 4, '2026-11-21 16:05:55'),
  (232, 1, 18, 1, NULL, 'SALIDA_VENTA', 3, 1900, 37, 'VENTA', 70, 'Venta V-1070', 4, '2026-11-21 16:05:55'),
  (233, 1, 12, 1, NULL, 'SALIDA_VENTA', 2, 3900, 6, 'VENTA', 70, 'Venta V-1070', 4, '2026-11-21 16:05:55'),
  (234, 1, 6, 1, 2, 'SALIDA_VENTA', 3, 320, 41, 'VENTA', 71, 'Venta V-1071', 6, '2026-11-21 16:54:25'),
  (235, 1, 20, 1, NULL, 'SALIDA_VENTA', 1, 1300, 36, 'VENTA', 72, 'Venta V-1072', 4, '2026-11-21 19:32:48'),
  (236, 1, 24, 1, NULL, 'SALIDA_VENTA', 1, 1500, 29, 'VENTA', 72, 'Venta V-1072', 4, '2026-11-21 19:32:48'),
  (237, 1, 13, 1, 3, 'SALIDA_VENTA', 1, 1800, 6, 'VENTA', 72, 'Venta V-1072', 4, '2026-11-21 19:32:48'),
  (238, 1, 9, 1, NULL, 'SALIDA_VENTA', 1, 900, 47, 'VENTA', 72, 'Venta V-1072', 4, '2026-11-21 19:32:48'),
  (239, 1, 25, 1, NULL, 'SALIDA_VENTA', 2, 750, 1, 'VENTA', 73, 'Venta V-1073', 4, '2026-11-22 10:43:46'),
  (240, 1, 7, 1, NULL, 'SALIDA_VENTA', 2, 600, 74, 'VENTA', 74, 'Venta V-1074', 4, '2026-11-22 13:22:23'),
  (241, 1, 10, 1, NULL, 'SALIDA_VENTA', 3, 750, 16, 'VENTA', 75, 'Venta V-1075', 4, '2026-11-22 13:29:18'),
  (242, 1, 17, 1, NULL, 'SALIDA_VENTA', 3, 900, 34, 'VENTA', 75, 'Venta V-1075', 4, '2026-11-22 13:29:18'),
  (243, 1, 8, 1, NULL, 'SALIDA_VENTA', 1, 4800, 22, 'VENTA', 76, 'Venta V-1076', 4, '2026-11-22 19:42:55'),
  (244, 1, 17, 1, NULL, 'SALIDA_VENTA', 2, 900, 32, 'VENTA', 76, 'Venta V-1076', 4, '2026-11-22 19:42:55'),
  (245, 1, 1, 1, 1, 'SALIDA_VENTA', 2, 780, 53, 'VENTA', 77, 'Venta V-1077', 6, '2026-11-23 17:55:02'),
  (246, 1, 17, 1, NULL, 'SALIDA_VENTA', 3, 900, 29, 'VENTA', 78, 'Venta V-1078', 6, '2026-11-23 18:56:35'),
  (247, 1, 1, 1, 7, 'ENTRADA_COMPRA', 48, 780, 101, 'RECEPCION', 6, 'Recepción OC-0047', 3, '2026-11-24 09:10:00'),
  (248, 1, 6, 1, 8, 'ENTRADA_COMPRA', 48, 320, 89, 'RECEPCION', 6, 'Recepción OC-0047', 3, '2026-11-24 09:10:00'),
  (249, 1, 15, 1, 6, 'SALIDA_VENTA', 3, 2900, 23, 'VENTA', 79, 'Venta V-1079', 4, '2026-11-24 13:21:47'),
  (250, 1, 15, 1, 6, 'SALIDA_VENTA', 1, 2900, 22, 'VENTA', 80, 'Venta V-1080', 4, '2026-11-24 14:02:05');

INSERT INTO movimiento_inventario (id, empresa_id, producto_id, bodega_id, lote_id, tipo, cantidad, costo_unitario, saldo_posterior, referencia_tipo, referencia_id, motivo, usuario_id, fecha) VALUES
  (251, 1, 23, 1, NULL, 'SALIDA_VENTA', 1, 450, 49, 'VENTA', 80, 'Venta V-1080', 4, '2026-11-24 14:02:05'),
  (252, 1, 11, 1, NULL, 'SALIDA_VENTA', 1, 1700, 20, 'VENTA', 81, 'Venta V-1081', 6, '2026-11-24 14:17:15'),
  (253, 1, 7, 1, NULL, 'SALIDA_VENTA', 3, 600, 71, 'VENTA', 81, 'Venta V-1081', 6, '2026-11-24 14:17:15'),
  (254, 1, 13, 1, 3, 'SALIDA_VENTA', 2, 1800, 4, 'VENTA', 82, 'Venta V-1082', 6, '2026-11-25 10:21:50'),
  (255, 1, 14, 1, 4, 'SALIDA_VENTA', 3, 2600, 7, 'VENTA', 83, 'Venta V-1083', 4, '2026-11-25 14:13:05'),
  (256, 1, 20, 1, NULL, 'SALIDA_VENTA', 2, 1300, 34, 'VENTA', 83, 'Venta V-1083', 4, '2026-11-25 14:13:05'),
  (257, 1, 6, 1, 2, 'AJUSTE_NEGATIVO', 41, 320, 48, 'MANUAL', NULL, 'Merma por vencimiento lote L261022-006', 3, '2026-11-26 08:00:00'),
  (258, 1, 21, 2, NULL, 'ENTRADA_COMPRA', 12, 1600, 12, 'RECEPCION', 7, 'Recepción OC-0048', 3, '2026-11-26 10:05:00'),
  (259, 1, 22, 2, NULL, 'ENTRADA_COMPRA', 20, 1500, 20, 'RECEPCION', 7, 'Recepción OC-0048', 3, '2026-11-26 10:05:00'),
  (260, 1, 12, 2, NULL, 'ENTRADA_COMPRA', 12, 3900, 12, 'RECEPCION', 7, 'Recepción OC-0048', 3, '2026-11-26 10:05:00'),
  (261, 1, 11, 2, NULL, 'ENTRADA_COMPRA', 12, 1700, 12, 'RECEPCION', 7, 'Recepción OC-0048', 3, '2026-11-26 10:05:00'),
  (262, 1, 10, 2, NULL, 'ENTRADA_COMPRA', 30, 750, 30, 'RECEPCION', 7, 'Recepción OC-0048', 3, '2026-11-26 10:05:00'),
  (263, 1, 17, 1, NULL, 'SALIDA_VENTA', 3, 900, 26, 'VENTA', 84, 'Venta V-1084', 4, '2026-11-26 17:42:50'),
  (264, 1, 15, 1, 6, 'SALIDA_VENTA', 2, 2900, 20, 'VENTA', 85, 'Venta V-1085', 4, '2026-11-26 18:56:17'),
  (265, 1, 2, 1, NULL, 'SALIDA_VENTA', 3, 1050, 26, 'VENTA', 85, 'Venta V-1085', 4, '2026-11-26 18:56:17'),
  (266, 1, 20, 1, NULL, 'SALIDA_VENTA', 1, 1300, 33, 'VENTA', 85, 'Venta V-1085', 4, '2026-11-26 18:56:17'),
  (267, 1, 21, 2, NULL, 'TRASPASO_SALIDA', 12, 1600, 0, 'TRASPASO', NULL, 'Traspaso Bodega trasera → Sala de ventas', 3, '2026-11-27 08:30:00'),
  (268, 1, 21, 1, NULL, 'TRASPASO_ENTRADA', 12, 1600, 19, 'TRASPASO', NULL, 'Traspaso Bodega trasera → Sala de ventas', 3, '2026-11-27 08:30:00'),
  (269, 1, 22, 2, NULL, 'TRASPASO_SALIDA', 20, 1500, 0, 'TRASPASO', NULL, 'Traspaso Bodega trasera → Sala de ventas', 3, '2026-11-27 08:30:00'),
  (270, 1, 22, 1, NULL, 'TRASPASO_ENTRADA', 20, 1500, 21, 'TRASPASO', NULL, 'Traspaso Bodega trasera → Sala de ventas', 3, '2026-11-27 08:30:00'),
  (271, 1, 12, 2, NULL, 'TRASPASO_SALIDA', 12, 3900, 0, 'TRASPASO', NULL, 'Traspaso Bodega trasera → Sala de ventas', 3, '2026-11-27 08:30:00'),
  (272, 1, 12, 1, NULL, 'TRASPASO_ENTRADA', 12, 3900, 18, 'TRASPASO', NULL, 'Traspaso Bodega trasera → Sala de ventas', 3, '2026-11-27 08:30:00'),
  (273, 1, 11, 2, NULL, 'TRASPASO_SALIDA', 12, 1700, 0, 'TRASPASO', NULL, 'Traspaso Bodega trasera → Sala de ventas', 3, '2026-11-27 08:30:00'),
  (274, 1, 11, 1, NULL, 'TRASPASO_ENTRADA', 12, 1700, 32, 'TRASPASO', NULL, 'Traspaso Bodega trasera → Sala de ventas', 3, '2026-11-27 08:30:00'),
  (275, 1, 10, 2, NULL, 'TRASPASO_SALIDA', 12, 750, 18, 'TRASPASO', NULL, 'Traspaso Bodega trasera → Sala de ventas', 3, '2026-11-27 08:30:00'),
  (276, 1, 10, 1, NULL, 'TRASPASO_ENTRADA', 12, 750, 28, 'TRASPASO', NULL, 'Traspaso Bodega trasera → Sala de ventas', 3, '2026-11-27 08:30:00'),
  (277, 1, 2, 1, NULL, 'SALIDA_VENTA', 2, 1050, 24, 'VENTA', 86, 'Venta V-1086', 4, '2026-11-27 12:37:19'),
  (278, 1, 25, 1, NULL, 'SALIDA_VENTA', 1, 750, 0, 'VENTA', 87, 'Venta V-1087', 6, '2026-11-27 18:18:09'),
  (279, 1, 14, 1, 4, 'SALIDA_VENTA', 1, 2600, 6, 'VENTA', 87, 'Venta V-1087', 6, '2026-11-27 18:18:09'),
  (280, 1, 7, 1, NULL, 'SALIDA_VENTA', 1, 600, 70, 'VENTA', 87, 'Venta V-1087', 6, '2026-11-27 18:18:09'),
  (281, 1, 19, 1, NULL, 'SALIDA_VENTA', 2, 1200, 14, 'VENTA', 88, 'Venta V-1088', 4, '2026-11-27 19:17:39'),
  (282, 1, 20, 1, NULL, 'SALIDA_VENTA', 1, 1300, 32, 'VENTA', 88, 'Venta V-1088', 4, '2026-11-27 19:17:39'),
  (283, 1, 14, 1, 4, 'SALIDA_VENTA', 1, 2600, 5, 'VENTA', 88, 'Venta V-1088', 4, '2026-11-27 19:17:39'),
  (284, 1, 4, 1, NULL, 'SALIDA_VENTA', 1, 1600, 95, 'VENTA', 88, 'Venta V-1088', 4, '2026-11-27 19:17:39'),
  (285, 1, 5, 1, 9, 'ENTRADA_COMPRA', 15, 1500, 15, 'RECEPCION', 8, 'Recepción OC-0049', 3, '2026-11-28 07:45:00'),
  (286, 1, 15, 1, 10, 'ENTRADA_COMPRA', 30, 2900, 50, 'RECEPCION', 8, 'Recepción OC-0049', 3, '2026-11-28 07:45:00'),
  (287, 1, 1, 1, 1, 'SALIDA_VENTA', 1, 780, 100, 'VENTA', 89, 'Venta V-1089', 6, '2026-11-28 09:13:07'),
  (288, 1, 5, 1, 9, 'SALIDA_VENTA', 1, 1500, 14, 'VENTA', 89, 'Venta V-1089', 6, '2026-11-28 09:13:07'),
  (289, 1, 10, 1, NULL, 'SALIDA_VENTA', 3, 750, 25, 'VENTA', 89, 'Venta V-1089', 6, '2026-11-28 09:13:07'),
  (290, 1, 8, 1, NULL, 'SALIDA_VENTA', 6, 4800, 16, 'VENTA', 90, 'Venta V-1090', 4, '2026-11-28 11:00:00'),
  (291, 1, 18, 1, NULL, 'SALIDA_VENTA', 12, 1900, 25, 'VENTA', 90, 'Venta V-1090', 4, '2026-11-28 11:00:00'),
  (292, 1, 19, 1, NULL, 'SALIDA_VENTA', 6, 1200, 8, 'VENTA', 90, 'Venta V-1090', 4, '2026-11-28 11:00:00'),
  (293, 1, 13, 1, 3, 'SALIDA_VENTA', 1, 1800, 3, 'VENTA', 91, 'Venta V-1091', 4, '2026-11-28 13:30:36'),
  (294, 1, 18, 1, NULL, 'SALIDA_VENTA', 1, 1900, 24, 'VENTA', 91, 'Venta V-1091', 4, '2026-11-28 13:30:36'),
  (295, 1, 5, 1, 9, 'SALIDA_VENTA', 2, 1500, 12, 'VENTA', 91, 'Venta V-1091', 4, '2026-11-28 13:30:36'),
  (296, 1, 1, 1, 1, 'SALIDA_VENTA', 2, 780, 98, 'VENTA', 91, 'Venta V-1091', 4, '2026-11-28 13:30:36'),
  (297, 1, 21, 1, NULL, 'SALIDA_VENTA', 2, 1600, 17, 'VENTA', 92, 'Venta V-1092', 4, '2026-11-28 14:15:06'),
  (298, 1, 11, 1, NULL, 'SALIDA_VENTA', 2, 1700, 30, 'VENTA', 92, 'Venta V-1092', 4, '2026-11-28 14:15:06'),
  (299, 1, 9, 1, NULL, 'SALIDA_VENTA', 2, 900, 45, 'VENTA', 92, 'Venta V-1092', 4, '2026-11-28 14:15:06'),
  (300, 1, 1, 1, 1, 'SALIDA_VENTA', 1, 780, 97, 'VENTA', 92, 'Venta V-1092', 4, '2026-11-28 14:15:06');

INSERT INTO movimiento_inventario (id, empresa_id, producto_id, bodega_id, lote_id, tipo, cantidad, costo_unitario, saldo_posterior, referencia_tipo, referencia_id, motivo, usuario_id, fecha) VALUES
  (301, 1, 3, 1, NULL, 'SALIDA_VENTA', 3, 1900, 44, 'VENTA', 93, 'Venta V-1093', 4, '2026-11-28 16:48:16'),
  (302, 1, 5, 1, 9, 'SALIDA_VENTA', 3, 1500, 9, 'VENTA', 93, 'Venta V-1093', 4, '2026-11-28 16:48:16'),
  (303, 1, 8, 1, NULL, 'SALIDA_VENTA', 2, 4800, 14, 'VENTA', 94, 'Venta V-1094', 4, '2026-11-28 17:28:52'),
  (304, 1, 22, 1, NULL, 'SALIDA_VENTA', 2, 1500, 19, 'VENTA', 94, 'Venta V-1094', 4, '2026-11-28 17:28:52'),
  (305, 1, 16, 1, NULL, 'SALIDA_VENTA', 1, 550, 65, 'VENTA', 94, 'Venta V-1094', 4, '2026-11-28 17:28:52'),
  (306, 1, 20, 1, NULL, 'SALIDA_VENTA', 2, 1300, 30, 'VENTA', 95, 'Venta V-1095', 4, '2026-11-29 10:15:53'),
  (307, 1, 14, 1, 4, 'SALIDA_VENTA', 1, 2600, 4, 'VENTA', 96, 'Venta V-1096', 6, '2026-11-29 10:20:59'),
  (308, 1, 4, 1, NULL, 'SALIDA_VENTA', 2, 1600, 93, 'VENTA', 97, 'Venta V-1097', 4, '2026-11-29 10:45:09'),
  (309, 1, 10, 1, NULL, 'SALIDA_VENTA', 3, 750, 22, 'VENTA', 98, 'Venta V-1098', 4, '2026-11-29 11:29:34'),
  (310, 1, 17, 1, NULL, 'SALIDA_VENTA', 2, 900, 24, 'VENTA', 99, 'Venta V-1099', 4, '2026-11-29 18:33:36'),
  (311, 1, 16, 1, NULL, 'SALIDA_VENTA', 2, 550, 63, 'VENTA', 100, 'Venta V-1100', 4, '2026-11-30 12:32:57'),
  (312, 1, 24, 1, NULL, 'SALIDA_VENTA', 2, 1500, 27, 'VENTA', 100, 'Venta V-1100', 4, '2026-11-30 12:32:57'),
  (313, 1, 2, 1, NULL, 'SALIDA_VENTA', 3, 1050, 21, 'VENTA', 100, 'Venta V-1100', 4, '2026-11-30 12:32:57'),
  (314, 1, 3, 1, NULL, 'SALIDA_VENTA', 2, 1900, 42, 'VENTA', 101, 'Venta V-1101', 4, '2026-11-30 14:37:48'),
  (315, 1, 2, 1, NULL, 'SALIDA_VENTA', 3, 1050, 18, 'VENTA', 102, 'Venta V-1102', 4, '2026-11-30 16:19:46'),
  (316, 1, 7, 1, NULL, 'SALIDA_VENTA', 3, 600, 67, 'VENTA', 102, 'Venta V-1102', 4, '2026-11-30 16:19:46'),
  (317, 1, 16, 1, NULL, 'SALIDA_VENTA', 1, 550, 62, 'VENTA', 103, 'Venta V-1103', 4, '2026-11-30 17:46:25'),
  (318, 1, 21, 1, NULL, 'SALIDA_VENTA', 3, 1600, 14, 'VENTA', 104, 'Venta V-1104', 4, '2026-12-01 09:11:17'),
  (319, 1, 7, 1, NULL, 'SALIDA_VENTA', 20, 600, 47, 'VENTA', 105, 'Venta V-1105', 4, '2026-12-01 15:20:00'),
  (320, 1, 11, 1, NULL, 'SALIDA_VENTA', 6, 1700, 24, 'VENTA', 105, 'Venta V-1105', 4, '2026-12-01 15:20:00'),
  (321, 1, 12, 1, NULL, 'SALIDA_VENTA', 4, 3900, 14, 'VENTA', 105, 'Venta V-1105', 4, '2026-12-01 15:20:00'),
  (322, 1, 23, 1, NULL, 'SALIDA_VENTA', 1, 450, 48, 'VENTA', 106, 'Venta V-1106', 4, '2026-12-01 15:32:49'),
  (323, 1, 6, 1, 8, 'SALIDA_VENTA', 1, 320, 47, 'VENTA', 106, 'Venta V-1106', 4, '2026-12-01 15:32:49'),
  (324, 1, 4, 1, NULL, 'SALIDA_VENTA', 3, 1600, 90, 'VENTA', 107, 'Venta V-1107', 4, '2026-12-01 15:55:02'),
  (325, 1, 18, 1, NULL, 'SALIDA_VENTA', 1, 1900, 23, 'VENTA', 107, 'Venta V-1107', 4, '2026-12-01 15:55:02'),
  (326, 1, 19, 1, NULL, 'SALIDA_VENTA', 2, 1200, 6, 'VENTA', 107, 'Venta V-1107', 4, '2026-12-01 15:55:02'),
  (327, 1, 16, 1, NULL, 'SALIDA_VENTA', 2, 550, 60, 'VENTA', 108, 'Venta V-1108', 4, '2026-12-02 10:00:24'),
  (328, 1, 21, 1, NULL, 'SALIDA_VENTA', 2, 1600, 12, 'VENTA', 108, 'Venta V-1108', 4, '2026-12-02 10:00:24'),
  (329, 1, 18, 1, NULL, 'SALIDA_VENTA', 2, 1900, 21, 'VENTA', 109, 'Venta V-1109', 4, '2026-12-02 10:17:07'),
  (330, 1, 11, 1, NULL, 'SALIDA_VENTA', 2, 1700, 22, 'VENTA', 110, 'Venta V-1110', 4, '2026-12-02 17:03:33'),
  (331, 1, 3, 1, NULL, 'SALIDA_VENTA', 2, 1900, 40, 'VENTA', 110, 'Venta V-1110', 4, '2026-12-02 17:03:33');

-- 18. Stock por bodega (cuadra con el saldo final del kardex)
INSERT INTO stock_bodega (producto_id, bodega_id, cantidad, actualizado_en) VALUES
  (1, 1, 97, '2026-11-28 14:15:06'),
  (1, 2, 0, '2026-10-01 08:00:00'),
  (2, 1, 18, '2026-11-30 16:19:46'),
  (2, 2, 0, '2026-11-11 08:20:00'),
  (3, 1, 40, '2026-12-02 17:03:33'),
  (3, 2, 24, '2026-11-15 08:10:00'),
  (4, 1, 90, '2026-12-01 15:55:02'),
  (4, 2, 120, '2026-11-20 08:05:00'),
  (5, 1, 9, '2026-11-28 16:48:16'),
  (5, 2, 0, '2026-10-01 08:00:00'),
  (6, 1, 47, '2026-12-01 15:32:49'),
  (6, 2, 0, '2026-10-01 08:00:00'),
  (7, 1, 47, '2026-12-01 15:20:00'),
  (7, 2, 30, '2026-11-11 08:20:00'),
  (8, 1, 14, '2026-11-28 17:28:52'),
  (8, 2, 12, '2026-10-28 08:30:00'),
  (9, 1, 45, '2026-11-28 14:15:06'),
  (9, 2, 50, '2026-11-11 08:20:00'),
  (10, 1, 22, '2026-11-29 11:29:34'),
  (10, 2, 18, '2026-11-27 08:30:00'),
  (11, 1, 22, '2026-12-02 17:03:33'),
  (11, 2, 0, '2026-11-27 08:30:00'),
  (12, 1, 14, '2026-12-01 15:20:00'),
  (12, 2, 0, '2026-11-27 08:30:00'),
  (13, 1, 3, '2026-11-28 13:30:36'),
  (13, 2, 0, '2026-10-01 08:00:00'),
  (14, 1, 4, '2026-11-29 10:20:59'),
  (14, 2, 0, '2026-10-01 08:00:00'),
  (15, 1, 50, '2026-11-28 07:45:00'),
  (15, 2, 0, '2026-10-01 08:00:00'),
  (16, 1, 60, '2026-12-02 10:00:24'),
  (16, 2, 60, '2026-11-05 08:15:00'),
  (17, 1, 24, '2026-11-29 18:33:36'),
  (17, 2, 24, '2026-11-05 08:15:00'),
  (18, 1, 21, '2026-12-02 10:17:07'),
  (18, 2, 12, '2026-10-28 08:30:00'),
  (19, 1, 6, '2026-12-01 15:55:02'),
  (19, 2, 0, '2026-10-28 08:30:00'),
  (20, 1, 30, '2026-11-29 10:15:53'),
  (20, 2, 24, '2026-10-01 08:00:00'),
  (21, 1, 12, '2026-12-02 10:00:24'),
  (21, 2, 0, '2026-11-27 08:30:00'),
  (22, 1, 19, '2026-11-28 17:28:52'),
  (22, 2, 0, '2026-11-27 08:30:00'),
  (23, 1, 48, '2026-12-01 15:32:49'),
  (23, 2, 40, '2026-10-01 08:00:00'),
  (24, 1, 27, '2026-11-30 12:32:57'),
  (24, 2, 0, '2026-10-01 08:00:00'),
  (25, 1, 0, '2026-11-27 18:18:09'),
  (25, 2, 0, '2026-10-01 08:00:00'),
  (26, 1, 0, '2026-10-01 08:00:00'),
  (26, 2, 0, '2026-10-01 08:00:00');

-- 19. Registro de Compras y Ventas (RCV) importado
INSERT INTO rcv_registro (id, empresa_id, importacion_id, libro, periodo, tipo_documento, folio, rut_contraparte, razon_social, fecha_documento, monto_neto, monto_exento, monto_iva, monto_total, documento_id, estado_conciliacion) VALUES
  (1, 1, 3, 'COMPRA', '2026-10', 33, 20118, '76555123-4', 'Lácteos del Sur S.A.', '2026-10-22', 199680, 0, 37939, 237619, 1, 'CONCILIADO'),
  (2, 1, 3, 'COMPRA', '2026-10', 33, 5521, '77890123-4', 'Comercial Limpiomax Ltda.', '2026-10-27', 212400, 0, 40356, 252756, 2, 'CONCILIADO'),
  (3, 1, 4, 'COMPRA', '2026-11', 33, 1290, '78111222-4', 'Bebidas Pacífico S.A.', '2026-11-04', 268200, 0, 50958, 319158, 3, 'CONCILIADO'),
  (4, 1, 4, 'COMPRA', '2026-11', 33, 8841, '77123456-9', 'Distribuidora Andina Ltda.', '2026-11-10', 90000, 0, 17100, 107100, 4, 'CONCILIADO'),
  (5, 1, 4, 'COMPRA', '2026-11', 33, 3307, '76987654-5', 'Panificadora Trigal SpA', '2026-11-10', 132000, 0, 25080, 157080, 5, 'CONCILIADO'),
  (6, 1, 4, 'COMPRA', '2026-11', 33, 20342, '76555123-4', 'Lácteos del Sur S.A.', '2026-11-24', 52800, 0, 10032, 62832, 6, 'CONCILIADO'),
  (7, 1, 4, 'COMPRA', '2026-11', 33, 8902, '77123456-9', 'Distribuidora Andina Ltda.', '2026-11-26', 138900, 0, 26691, 165591, 7, 'DIFERENCIA_MONTO'),
  (8, 1, 4, 'COMPRA', '2026-11', 33, 3398, '76987654-5', 'Panificadora Trigal SpA', '2026-11-28', 109500, 0, 20805, 130305, 8, 'CONCILIADO'),
  (9, 1, 4, 'COMPRA', '2026-11', 61, 441, '78111222-4', 'Bebidas Pacífico S.A.', '2026-11-06', 9600, 0, 1824, 11424, 9, 'CONCILIADO'),
  (10, 1, 4, 'COMPRA', '2026-11', 33, 3411, '76987654-5', 'Panificadora Trigal SpA', '2026-11-30', 27000, 0, 5130, 32130, NULL, 'PENDIENTE'),
  (11, 1, 4, 'COMPRA', '2026-11', 33, 9120, '77123456-9', 'Distribuidora Andina Ltda.', '2026-11-29', 84000, 0, 15960, 99960, NULL, 'SIN_DOCUMENTO'),
  (12, 1, 7, 'VENTA', '2026-10', 33, 1501, '76123456-0', 'Almacén Don Pepe Ltda.', '2026-10-27', 43899, 0, 8341, 52240, 12, 'CONCILIADO'),
  (13, 1, 5, 'VENTA', '2026-11', 33, 1502, '77555222-0', 'Panadería Sol Ltda.', '2026-11-05', 53059, 0, 10081, 63140, 13, 'CONCILIADO'),
  (14, 1, 5, 'VENTA', '2026-11', 33, 1503, '76345678-1', 'Restaurante El Fogón SpA', '2026-11-10', 57378, 0, 10902, 68280, 14, 'CONCILIADO'),
  (15, 1, 5, 'VENTA', '2026-11', 33, 1505, '65100200-1', 'Corporación Educacional Los Aromos (Casino)', '2026-11-20', 122866, 0, 23344, 146210, 16, 'CONCILIADO'),
  (16, 1, 5, 'VENTA', '2026-11', 33, 1506, '76458901-7', 'Comercial Santa Rosa Ltda.', '2026-11-28', 72908, 0, 13852, 86760, 17, 'CONCILIADO'),
  (17, 1, 5, 'VENTA', '2026-11', 33, 1499, '76458901-7', 'Comercial Santa Rosa Ltda.', '2026-11-30', 50420, 0, 9580, 60000, NULL, 'PENDIENTE');

-- 20. Alertas
INSERT INTO alerta (id, empresa_id, tipo, producto_id, lote_id, mensaje, fecha_limite, leida, creada_en) VALUES
  (1, 1, 'STOCK_MINIMO', 2, NULL, 'Arroz grado 1 1kg bajo el mínimo (18 de 25)', NULL, 0, '2026-12-01 20:00:00'),
  (2, 1, 'STOCK_MINIMO', 5, NULL, 'Pan de molde blanco 600g bajo el mínimo (9 de 12)', NULL, 0, '2026-12-01 20:00:00'),
  (3, 1, 'STOCK_MINIMO', 13, NULL, 'Mantequilla con sal 250g bajo el mínimo (3 de 15)', NULL, 0, '2026-12-01 20:00:00'),
  (4, 1, 'STOCK_MINIMO', 14, NULL, 'Queso gauda laminado 250g bajo el mínimo (4 de 10)', NULL, 0, '2026-12-01 20:00:00'),
  (5, 1, 'STOCK_MINIMO', 19, NULL, 'Lavalozas concentrado 750ml bajo el mínimo (6 de 10)', NULL, 0, '2026-12-01 20:00:00'),
  (6, 1, 'STOCK_MINIMO', 25, NULL, 'Cerveza lager lata 470ml sin stock (0 de 48)', NULL, 0, '2026-12-01 20:00:00'),
  (7, 1, 'SOBRESTOCK', 4, NULL, 'Bebida cola 2L sobre el máximo (210 de 150)', NULL, 0, '2026-12-01 20:00:00'),
  (8, 1, 'VENCIMIENTO', 5, 9, 'Pan de molde blanco 600g (lote L261128-005, 9 un.) vence el 08-12-2026', '2026-12-08', 0, '2026-12-01 07:00:00'),
  (9, 1, 'VENCIMIENTO', 6, 8, 'Yogurt batido frutilla 150g (lote L261124-006, 47 un.) vence el 12-12-2026', '2026-12-12', 0, '2026-12-05 07:00:00'),
  (10, 1, 'VENCIMIENTO', 15, 6, 'Huevos color 12 unidades (lote L261110-015, 20 un.) vence el 05-12-2026', '2026-12-05', 0, '2026-11-28 07:00:00'),
  (11, 1, 'VENCIMIENTO', 5, 5, 'Pan de molde blanco 600g (lote L261110-005) vence el 20-11-2026', '2026-11-20', 1, '2026-11-13 07:00:00'),
  (12, 1, 'PLAZO_TRIBUTARIO', NULL, NULL, 'Declaración y pago F29 del período 2026-11 vence el 20-12-2026', '2026-12-20', 0, '2026-12-01 07:00:00'),
  (13, 1, 'DOCUMENTO_PENDIENTE', NULL, NULL, 'Factura 9120 de Distribuidora Andina está en el RCV de 2026-11 pero no en el sistema', NULL, 0, '2026-12-02 10:05:00'),
  (14, 1, 'CUENTA_VENCIDA', NULL, NULL, 'Cuenta por cobrar de Almacén Don Pepe Ltda. (V-1001) vencida el 10-11-2026', '2026-11-10', 0, '2026-11-11 07:00:00'),
  (15, 1, 'CUENTA_VENCIDA', NULL, NULL, 'Cuenta por cobrar de Panadería Sol Ltda. (V-1013) vencida el 20-11-2026', '2026-11-20', 0, '2026-11-21 07:00:00'),
  (16, 1, 'CUENTA_VENCIDA', NULL, NULL, 'Factura 5521 de Comercial Limpiomax Ltda. por pagar, vencida el 26-11-2026', '2026-11-26', 0, '2026-11-27 07:00:00');

-- 21. Bitácora de auditoría
INSERT INTO bitacora_auditoria (id, empresa_id, usuario_id, accion, entidad, entidad_id, detalle, ip, fecha) VALUES
  (1, 1, 2, 'CREAR', 'orden_compra', 1, '{"numero":"OC-0042","estado":"RECIBIDA"}', '190.20.14.6', '2026-10-20 10:00:00'),
  (2, 1, 3, 'RECEPCIONAR', 'recepcion_mercaderia', 1, '{"ordenCompra":"OC-0042","documento":"F-20118"}', '190.20.14.9', '2026-10-22 09:30:00'),
  (3, 1, 2, 'CREAR', 'orden_compra', 2, '{"numero":"OC-0043","estado":"RECIBIDA"}', '190.20.14.6', '2026-10-24 10:00:00'),
  (4, 1, 3, 'RECEPCIONAR', 'recepcion_mercaderia', 2, '{"ordenCompra":"OC-0043","documento":"F-5521"}', '190.20.14.9', '2026-10-27 10:15:00'),
  (5, 1, 4, 'CREAR', 'venta', 1, '{"numero":"V-1001","total":52240,"formaPago":"CREDITO"}', '190.20.14.8', '2026-10-27 11:15:00'),
  (6, 1, 7, 'LOGIN', 'usuario', 7, '{"resultado":"OK"}', '190.20.14.9', '2026-10-30 17:45:00'),
  (7, 1, 1, 'DESACTIVAR', 'usuario', 7, '{"nombre":"Rosa Pizarro","motivo":"Término de contrato"}', '190.20.14.5', '2026-10-31 18:00:00'),
  (8, 1, 4, 'CREAR', 'venta', 2, '{"numero":"V-1002","total":4980,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-01 09:09:42'),
  (9, 1, 4, 'CREAR', 'venta', 3, '{"numero":"V-1003","total":9360,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-01 15:51:47'),
  (10, 1, 4, 'CREAR', 'venta', 4, '{"numero":"V-1004","total":24750,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-01 16:55:59'),
  (11, 1, 6, 'CREAR', 'venta', 5, '{"numero":"V-1005","total":8950,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-01 17:00:03'),
  (12, 1, 4, 'CREAR', 'venta', 6, '{"numero":"V-1006","total":20970,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-01 20:22:06'),
  (13, 1, 4, 'CREAR', 'venta', 7, '{"numero":"V-1007","total":18740,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-02 09:11:34'),
  (14, 1, 1, 'ACTUALIZAR', 'parametro_empresa', 1, '{"clave":"dias_alerta_vencimiento","antes":"5","despues":"7"}', '190.20.14.5', '2026-11-02 09:15:00'),
  (15, 1, 2, 'CREAR', 'orden_compra', 3, '{"numero":"OC-0044","estado":"RECIBIDA"}', '190.20.14.6', '2026-11-02 10:00:00'),
  (16, 1, 4, 'CREAR', 'venta', 8, '{"numero":"V-1008","total":2980,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-02 15:58:54'),
  (17, 1, 2, 'IMPORTAR', 'importacion_archivo', 1, '{"archivo":"dte_compras_2026-10.zip","ok":3,"error":0}', '190.20.14.6', '2026-11-03 10:12:00'),
  (18, 1, 4, 'CREAR', 'venta', 9, '{"numero":"V-1009","total":17000,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-03 10:49:14'),
  (19, 1, 4, 'CREAR', 'venta', 10, '{"numero":"V-1010","total":7730,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-03 13:13:25'),
  (20, 1, 3, 'RECEPCIONAR', 'recepcion_mercaderia', 3, '{"ordenCompra":"OC-0044","documento":"F-1290"}', '190.20.14.9', '2026-11-04 08:40:00'),
  (21, 1, 4, 'CREAR', 'venta', 11, '{"numero":"V-1011","total":980,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-04 10:29:49'),
  (22, 1, 6, 'CREAR', 'venta', 12, '{"numero":"V-1012","total":2180,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-04 20:24:56'),
  (23, 1, 5, 'IMPORTAR', 'importacion_archivo', 3, '{"archivo":"rcv_compras_2026-10.csv","ok":2,"error":0}', '181.43.120.17', '2026-11-05 09:30:00'),
  (24, 1, 5, 'IMPORTAR', 'importacion_archivo', 7, '{"archivo":"rcv_ventas_2026-10.csv","ok":1,"error":0}', '181.43.120.17', '2026-11-05 09:35:00'),
  (25, 1, 4, 'CREAR', 'venta', 13, '{"numero":"V-1013","total":63140,"formaPago":"CREDITO"}', '190.20.14.8', '2026-11-05 10:30:00'),
  (26, 1, 6, 'CREAR', 'venta', 14, '{"numero":"V-1014","total":2390,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-05 12:01:46'),
  (27, 1, 4, 'CREAR', 'venta', 15, '{"numero":"V-1015","total":5180,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-05 17:57:07'),
  (28, 1, 4, 'CREAR', 'venta', 16, '{"numero":"V-1016","total":8050,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-05 18:19:44'),
  (29, 1, 2, 'CREAR', 'orden_compra', 4, '{"numero":"OC-0045","estado":"RECIBIDA_PARCIAL"}', '190.20.14.6', '2026-11-06 10:00:00'),
  (30, 1, 4, 'CREAR', 'venta', 17, '{"numero":"V-1017","total":23120,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-06 13:53:30'),
  (31, 1, 4, 'CREAR', 'venta', 18, '{"numero":"V-1018","total":7770,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-06 14:35:20'),
  (32, 1, 6, 'CREAR', 'venta', 19, '{"numero":"V-1019","total":1890,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-06 19:07:20'),
  (33, 1, 4, 'CREAR', 'venta', 20, '{"numero":"V-1020","total":5670,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-06 20:20:08'),
  (34, 1, 6, 'CREAR', 'venta', 21, '{"numero":"V-1021","total":6960,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-07 11:26:13'),
  (35, 1, 6, 'CREAR', 'venta', 22, '{"numero":"V-1022","total":890,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-07 11:57:31'),
  (36, 1, 6, 'CREAR', 'venta', 23, '{"numero":"V-1023","total":5670,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-07 14:56:00'),
  (37, 1, 6, 'CREAR', 'venta', 24, '{"numero":"V-1024","total":26010,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-07 15:27:38'),
  (38, 1, 4, 'CREAR', 'venta', 25, '{"numero":"V-1025","total":9140,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-07 18:25:38'),
  (39, 1, 2, 'CREAR', 'orden_compra', 5, '{"numero":"OC-0046","estado":"RECIBIDA"}', '190.20.14.6', '2026-11-08 10:00:00'),
  (40, 1, 4, 'CREAR', 'venta', 26, '{"numero":"V-1026","total":13330,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-08 15:06:23'),
  (41, 1, 6, 'CREAR', 'venta', 27, '{"numero":"V-1027","total":5550,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-08 17:40:05'),
  (42, 1, 6, 'CREAR', 'venta', 28, '{"numero":"V-1028","total":5950,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-08 19:40:54'),
  (43, 1, 4, 'CREAR', 'venta', 29, '{"numero":"V-1029","total":9050,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-09 11:18:54'),
  (44, 1, 4, 'CREAR', 'venta', 30, '{"numero":"V-1030","total":890,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-09 11:40:19'),
  (45, 1, 6, 'CREAR', 'venta', 31, '{"numero":"V-1031","total":6160,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-09 15:04:49'),
  (46, 1, 3, 'RECEPCIONAR', 'recepcion_mercaderia', 5, '{"ordenCompra":"OC-0046","documento":"F-3307"}', '190.20.14.9', '2026-11-10 07:50:00'),
  (47, 1, 3, 'RECEPCIONAR', 'recepcion_mercaderia', 4, '{"ordenCompra":"OC-0045","documento":"F-8841"}', '190.20.14.9', '2026-11-10 11:20:00'),
  (48, 1, 4, 'CREAR', 'venta', 32, '{"numero":"V-1032","total":68280,"formaPago":"CREDITO"}', '190.20.14.8', '2026-11-10 12:00:00'),
  (49, 1, 4, 'CREAR', 'venta', 33, '{"numero":"V-1033","total":2390,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-10 20:29:30'),
  (50, 1, 4, 'CREAR', 'venta', 34, '{"numero":"V-1034","total":11150,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-10 20:33:58');

INSERT INTO bitacora_auditoria (id, empresa_id, usuario_id, accion, entidad, entidad_id, detalle, ip, fecha) VALUES
  (51, 1, 4, 'CREAR', 'venta', 35, '{"numero":"V-1035","total":10340,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-11 09:23:07'),
  (52, 1, 4, 'CREAR', 'venta', 36, '{"numero":"V-1036","total":23640,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-11 19:05:07'),
  (53, 1, 4, 'CREAR', 'venta', 37, '{"numero":"V-1037","total":3770,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-11 19:23:30'),
  (54, 1, 4, 'CREAR', 'venta', 38, '{"numero":"V-1038","total":21330,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-11 19:45:21'),
  (55, 1, 4, 'CREAR', 'venta', 39, '{"numero":"V-1039","total":5580,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-12 14:34:27'),
  (56, 1, 4, 'CREAR', 'venta', 40, '{"numero":"V-1040","total":2190,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-12 14:40:51'),
  (57, 1, 4, 'CREAR', 'venta', 41, '{"numero":"V-1041","total":3270,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-13 10:30:26'),
  (58, 1, 4, 'CREAR', 'venta', 42, '{"numero":"V-1042","total":16430,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-13 13:27:39'),
  (59, 1, NULL, 'LOGIN_FALLIDO', 'usuario', NULL, '{"email":"gerencia@minimarket.cl","motivo":"Usuario inexistente"}', '181.43.2.7', '2026-11-14 08:01:00'),
  (60, 1, 4, 'CREAR', 'venta', 43, '{"numero":"V-1043","total":12760,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-14 11:59:07'),
  (61, 1, 4, 'CREAR', 'venta', 44, '{"numero":"V-1044","total":7160,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-14 13:23:17'),
  (62, 1, 4, 'CREAR', 'venta', 45, '{"numero":"V-1045","total":13120,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-14 15:54:41'),
  (63, 1, 6, 'CREAR', 'venta', 46, '{"numero":"V-1046","total":8050,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-14 17:48:02'),
  (64, 1, 6, 'CREAR', 'venta', 47, '{"numero":"V-1047","total":10360,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-14 17:51:42'),
  (65, 1, 3, 'AJUSTAR_STOCK', 'conteo_fisico', 1, '{"motivo":"Merma semanal","productos":3}', '190.20.14.9', '2026-11-14 18:05:00'),
  (66, 1, 6, 'CREAR', 'venta', 48, '{"numero":"V-1048","total":7650,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-15 09:21:20'),
  (67, 1, 4, 'CREAR', 'venta', 49, '{"numero":"V-1049","total":5940,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-15 09:45:21'),
  (68, 1, 6, 'CREAR', 'venta', 50, '{"numero":"V-1050","total":19080,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-15 11:45:34'),
  (69, 1, 4, 'CREAR', 'venta', 51, '{"numero":"V-1051","total":6970,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-15 19:03:53'),
  (70, 1, 6, 'CREAR', 'venta', 52, '{"numero":"V-1052","total":9150,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-15 20:23:52'),
  (71, 1, 6, 'CREAR', 'venta', 53, '{"numero":"V-1053","total":8250,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-16 11:44:31'),
  (72, 1, 6, 'CREAR', 'venta', 54, '{"numero":"V-1054","total":29710,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-16 16:57:39'),
  (73, 1, 6, 'CREAR', 'venta', 55, '{"numero":"V-1055","total":18140,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-17 12:31:55'),
  (74, 1, 4, 'CREAR', 'venta', 56, '{"numero":"V-1056","total":1470,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-17 14:53:26'),
  (75, 1, 4, 'CREAR', 'venta', 57, '{"numero":"V-1057","total":4980,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-17 19:42:30'),
  (76, 1, 4, 'CREAR', 'venta', 58, '{"numero":"V-1058","total":36500,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-17 20:43:16'),
  (77, 1, 4, 'CREAR', 'venta', 59, '{"numero":"V-1059","total":3270,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-18 09:49:43'),
  (78, 1, 4, 'CREAR', 'venta', 60, '{"numero":"V-1060","total":44160,"formaPago":"CREDITO"}', '190.20.14.8', '2026-11-18 16:00:00'),
  (79, 1, 1, 'ANULAR', 'venta', 60, '{"motivo":"Cliente desistió de la compra"}', '190.20.14.5', '2026-11-18 17:30:00'),
  (80, 1, 6, 'CREAR', 'venta', 61, '{"numero":"V-1061","total":17610,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-18 19:53:25'),
  (81, 1, 4, 'CREAR', 'venta', 62, '{"numero":"V-1062","total":4570,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-19 12:02:27'),
  (82, 1, 4, 'CREAR', 'venta', 63, '{"numero":"V-1063","total":8260,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-19 14:07:13'),
  (83, 1, 4, 'CREAR', 'venta', 64, '{"numero":"V-1064","total":10360,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-19 17:54:28'),
  (84, 1, 4, 'CREAR', 'venta', 65, '{"numero":"V-1065","total":146210,"formaPago":"CREDITO"}', '190.20.14.8', '2026-11-20 09:45:00'),
  (85, 1, 6, 'CREAR', 'venta', 66, '{"numero":"V-1066","total":4070,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-20 13:09:50'),
  (86, 1, 6, 'CREAR', 'venta', 67, '{"numero":"V-1067","total":9240,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-20 19:16:02'),
  (87, 1, 4, 'CREAR', 'venta', 68, '{"numero":"V-1068","total":13350,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-21 11:19:44'),
  (88, 1, 6, 'CREAR', 'venta', 69, '{"numero":"V-1069","total":11070,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-21 15:33:47'),
  (89, 1, 4, 'CREAR', 'venta', 70, '{"numero":"V-1070","total":26730,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-21 16:05:55'),
  (90, 1, 6, 'CREAR', 'venta', 71, '{"numero":"V-1071","total":1470,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-21 16:54:25'),
  (91, 1, 4, 'CREAR', 'venta', 72, '{"numero":"V-1072","total":8060,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-21 19:32:48'),
  (92, 1, 2, 'CREAR', 'orden_compra', 6, '{"numero":"OC-0047","estado":"RECIBIDA"}', '190.20.14.6', '2026-11-22 10:00:00'),
  (93, 1, 4, 'CREAR', 'venta', 73, '{"numero":"V-1073","total":2380,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-22 10:43:46'),
  (94, 1, 4, 'CREAR', 'venta', 74, '{"numero":"V-1074","total":1780,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-22 13:22:23'),
  (95, 1, 4, 'CREAR', 'venta', 75, '{"numero":"V-1075","total":7440,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-22 13:29:18'),
  (96, 1, 4, 'CREAR', 'venta', 76, '{"numero":"V-1076","total":9770,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-22 19:42:55'),
  (97, 1, 6, 'CREAR', 'venta', 77, '{"numero":"V-1077","total":2180,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-23 17:55:02'),
  (98, 1, 6, 'CREAR', 'venta', 78, '{"numero":"V-1078","total":4170,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-23 18:56:35'),
  (99, 1, 3, 'RECEPCIONAR', 'recepcion_mercaderia', 6, '{"ordenCompra":"OC-0047","documento":"F-20342"}', '190.20.14.9', '2026-11-24 09:10:00'),
  (100, 1, 2, 'CREAR', 'orden_compra', 7, '{"numero":"OC-0048","estado":"RECIBIDA"}', '190.20.14.6', '2026-11-24 10:00:00');

INSERT INTO bitacora_auditoria (id, empresa_id, usuario_id, accion, entidad, entidad_id, detalle, ip, fecha) VALUES
  (101, 1, 4, 'CREAR', 'venta', 79, '{"numero":"V-1079","total":11970,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-24 13:21:47'),
  (102, 1, 4, 'CREAR', 'venta', 80, '{"numero":"V-1080","total":4680,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-24 14:02:05'),
  (103, 1, 6, 'CREAR', 'venta', 81, '{"numero":"V-1081","total":5160,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-24 14:17:15'),
  (104, 1, 6, 'CREAR', 'venta', 82, '{"numero":"V-1082","total":5180,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-25 10:21:50'),
  (105, 1, 4, 'CREAR', 'venta', 83, '{"numero":"V-1083","total":14850,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-25 14:13:05'),
  (106, 1, 2, 'CREAR', 'orden_compra', 8, '{"numero":"OC-0049","estado":"RECIBIDA"}', '190.20.14.6', '2026-11-26 10:00:00'),
  (107, 1, 3, 'RECEPCIONAR', 'recepcion_mercaderia', 7, '{"ordenCompra":"OC-0048","documento":"F-8902"}', '190.20.14.9', '2026-11-26 10:05:00'),
  (108, 1, 4, 'CREAR', 'venta', 84, '{"numero":"V-1084","total":4170,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-26 17:42:50'),
  (109, 1, 4, 'CREAR', 'venta', 85, '{"numero":"V-1085","total":14340,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-26 18:56:17'),
  (110, 1, 4, 'CREAR', 'venta', 86, '{"numero":"V-1086","total":2980,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-27 12:37:19'),
  (111, 1, 6, 'CREAR', 'venta', 87, '{"numero":"V-1087","total":5770,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-27 18:18:09'),
  (112, 1, 4, 'CREAR', 'venta', 88, '{"numero":"V-1088","total":11650,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-27 19:17:39'),
  (113, 1, 3, 'RECEPCIONAR', 'recepcion_mercaderia', 8, '{"ordenCompra":"OC-0049","documento":"F-3398"}', '190.20.14.9', '2026-11-28 07:45:00'),
  (114, 1, 6, 'CREAR', 'venta', 89, '{"numero":"V-1089","total":6550,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-28 09:13:07'),
  (115, 1, 2, 'CREAR', 'orden_compra', 9, '{"numero":"OC-0050","estado":"ANULADA"}', '190.20.14.6', '2026-11-28 10:00:00'),
  (116, 1, 4, 'CREAR', 'venta', 90, '{"numero":"V-1090","total":86760,"formaPago":"CREDITO"}', '190.20.14.8', '2026-11-28 11:00:00'),
  (117, 1, 4, 'CREAR', 'venta', 91, '{"numero":"V-1091","total":11940,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-28 13:30:36'),
  (118, 1, 4, 'CREAR', 'venta', 92, '{"numero":"V-1092","total":13430,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-28 14:15:06'),
  (119, 1, 4, 'CREAR', 'venta', 93, '{"numero":"V-1093","total":14340,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-28 16:48:16'),
  (120, 1, 4, 'CREAR', 'venta', 94, '{"numero":"V-1094","total":19250,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-28 17:28:52'),
  (121, 1, 4, 'CREAR', 'venta', 95, '{"numero":"V-1095","total":3780,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-29 10:15:53'),
  (122, 1, 6, 'CREAR', 'venta', 96, '{"numero":"V-1096","total":3690,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-29 10:20:59'),
  (123, 1, 4, 'CREAR', 'venta', 97, '{"numero":"V-1097","total":4580,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-29 10:45:09'),
  (124, 1, 4, 'CREAR', 'venta', 98, '{"numero":"V-1098","total":3270,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-29 11:29:34'),
  (125, 1, 4, 'CREAR', 'venta', 99, '{"numero":"V-1099","total":2780,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-29 18:33:36'),
  (126, 1, 6, 'LOGIN_FALLIDO', 'usuario', 6, '{"motivo":"Contraseña incorrecta"}', '186.10.77.31', '2026-11-29 19:00:31'),
  (127, 1, 6, 'LOGIN_FALLIDO', 'usuario', 6, '{"motivo":"Contraseña incorrecta"}', '186.10.77.31', '2026-11-29 19:01:02'),
  (128, 1, 6, 'LOGIN_FALLIDO', 'usuario', 6, '{"motivo":"Contraseña incorrecta"}', '186.10.77.31', '2026-11-29 19:01:40'),
  (129, 1, 6, 'BLOQUEAR', 'usuario', 6, '{"motivo":"3 intentos fallidos"}', '186.10.77.31', '2026-11-29 19:01:40'),
  (130, 1, 6, 'LOGIN', 'usuario', 6, '{"resultado":"OK"}', '190.20.14.8', '2026-11-29 19:02:10'),
  (131, 1, 4, 'CREAR', 'venta', 100, '{"numero":"V-1100","total":10830,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-30 12:32:57'),
  (132, 1, 4, 'CREAR', 'venta', 101, '{"numero":"V-1101","total":5180,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-30 14:37:48'),
  (133, 1, 4, 'CREAR', 'venta', 102, '{"numero":"V-1102","total":7140,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-30 16:19:46'),
  (134, 1, 4, 'CREAR', 'venta', 103, '{"numero":"V-1103","total":890,"formaPago":"CONTADO"}', '190.20.14.8', '2026-11-30 17:46:25'),
  (135, 1, 4, 'CREAR', 'venta', 104, '{"numero":"V-1104","total":7170,"formaPago":"CONTADO"}', '190.20.14.8', '2026-12-01 09:11:17'),
  (136, 1, 2, 'CREAR', 'orden_compra', 10, '{"numero":"OC-0051","estado":"EMITIDA"}', '190.20.14.6', '2026-12-01 10:00:00'),
  (137, 1, 4, 'CREAR', 'venta', 105, '{"numero":"V-1105","total":54700,"formaPago":"CREDITO"}', '190.20.14.8', '2026-12-01 15:20:00'),
  (138, 1, 4, 'CREAR', 'venta', 106, '{"numero":"V-1106","total":1180,"formaPago":"CONTADO"}', '190.20.14.8', '2026-12-01 15:32:49'),
  (139, 1, 4, 'CREAR', 'venta', 107, '{"numero":"V-1107","total":13440,"formaPago":"CONTADO"}', '190.20.14.8', '2026-12-01 15:55:02'),
  (140, 1, 2, 'IMPORTAR', 'importacion_archivo', 2, '{"archivo":"dte_compras_2026-11.zip","ok":8,"error":1}', '190.20.14.6', '2026-12-01 16:40:00'),
  (141, 1, 2, 'IMPORTAR', 'importacion_archivo', 6, '{"archivo":"dte_ventas_emitidas_2026-10_2026-12.zip","ok":7,"error":0}', '190.20.14.6', '2026-12-01 17:00:00'),
  (142, 1, 5, 'LOGIN', 'usuario', 5, '{"resultado":"OK"}', '181.43.120.17', '2026-12-01 18:10:44'),
  (143, 1, 3, 'LOGIN', 'usuario', 3, '{"resultado":"OK"}', '190.20.14.9', '2026-12-02 07:58:03'),
  (144, 1, 1, 'LOGIN', 'usuario', 1, '{"resultado":"OK"}', '190.20.14.5', '2026-12-02 08:47:12'),
  (145, 1, 4, 'LOGIN', 'usuario', 4, '{"resultado":"OK"}', '190.20.14.8', '2026-12-02 08:55:21'),
  (146, 1, 2, 'LOGIN', 'usuario', 2, '{"resultado":"OK"}', '190.20.14.6', '2026-12-02 09:05:40'),
  (147, 1, 1, 'CREAR', 'orden_compra', 11, '{"numero":"OC-0052","estado":"BORRADOR"}', '190.20.14.5', '2026-12-02 10:00:00'),
  (148, 1, 4, 'CREAR', 'venta', 108, '{"numero":"V-1108","total":6560,"formaPago":"CONTADO"}', '190.20.14.8', '2026-12-02 10:00:24'),
  (149, 1, 5, 'IMPORTAR', 'importacion_archivo', 4, '{"archivo":"rcv_compras_2026-11.csv","ok":9,"error":2}', '181.43.120.17', '2026-12-02 10:05:00'),
  (150, 1, 5, 'IMPORTAR', 'importacion_archivo', 5, '{"archivo":"rcv_ventas_2026-11.csv","ok":5,"error":0}', '181.43.120.17', '2026-12-02 10:07:00');

INSERT INTO bitacora_auditoria (id, empresa_id, usuario_id, accion, entidad, entidad_id, detalle, ip, fecha) VALUES
  (151, 1, 4, 'CREAR', 'venta', 109, '{"numero":"V-1109","total":5580,"formaPago":"CONTADO"}', '190.20.14.8', '2026-12-02 10:17:07'),
  (152, 1, 4, 'CREAR', 'venta', 110, '{"numero":"V-1110","total":10160,"formaPago":"CONTADO"}', '190.20.14.8', '2026-12-02 17:03:33');

COMMIT;

-- =====================================================================
-- Verificación rápida (correr después del COMMIT)
-- =====================================================================
SELECT 'producto' t, COUNT(*) n FROM producto UNION ALL
SELECT 'venta', COUNT(*) FROM venta UNION ALL
SELECT 'movimiento_inventario', COUNT(*) FROM movimiento_inventario UNION ALL
SELECT 'documento_tributario', COUNT(*) FROM documento_tributario;

-- stock_bodega debe coincidir con el último saldo del kardex (0 filas = OK)
SELECT s.producto_id, s.bodega_id, s.cantidad, m.saldo_posterior
FROM stock_bodega s
JOIN movimiento_inventario m ON m.id = (SELECT MAX(id) FROM movimiento_inventario x WHERE x.producto_id = s.producto_id AND x.bodega_id = s.bodega_id)
WHERE s.cantidad <> m.saldo_posterior;

SELECT * FROM v_stock_total ORDER BY situacion, nombre;
