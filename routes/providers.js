const express = require('express');
const router = express.Router();
const providerController = require('../controllers/providerController');

// Rutas de Proveedores
router.get('/', providerController.index);
router.post('/crear', providerController.crearProveedor);
router.post('/compra', providerController.registrarCompra);

// Rutas de Pagos
router.get('/payments', providerController.getPayments);
router.post('/payments/crear', providerController.registrarPago);
router.get('/payments/imprimir/:id', providerController.imprimirPago);
router.post('/payments/eliminar/:id', providerController.eliminarPago);

module.exports = router;
