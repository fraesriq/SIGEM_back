const express = require('express');
const authRoutes = require('../modules/auth/auth.routes');
const usersRoutes = require('../modules/users/users.routes');
const productsRoutes = require('../modules/products/products.routes');
const dashboardRoutes = require('../modules/dashboard/dashboard.routes');
const alertasRoutes = require('../modules/alertas/alertas.routes');
const inventarioRoutes = require('../modules/inventario/inventario.routes');
const ventasRoutes = require('../modules/ventas/ventas.routes');
const resumenCobrosRoutes = require('../modules/ventas/resumen-cobros.routes');
const comprasRoutes = require('../modules/compras/compras.routes');
const documentosRoutes = require('../modules/documentos/documentos.routes');
const comparacionRcvRoutes = require('../modules/documentos/comparacion-rcv.routes');
const adminRoutes = require('../modules/admin/admin.routes');
const { success } = require('../utils/response');

const router = express.Router();

router.get('/health', (req, res) => success(res, { status: 'ok' }));
router.use('/auth', authRoutes);
router.use('/users', usersRoutes);
router.use('/products', productsRoutes);

// Módulos de SIGEM sobre el esquema real de sigem_pyme (nombres en español, como los llama el front).
router.use('/dashboard', dashboardRoutes);
router.use('/alertas', alertasRoutes);
router.use(inventarioRoutes);
router.use(ventasRoutes);
router.use(resumenCobrosRoutes);
router.use(comprasRoutes);
router.use(documentosRoutes);
router.use(comparacionRcvRoutes);
router.use(adminRoutes);

module.exports = router;
