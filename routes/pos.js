const express = require('express');
const router = express.Router();
const posController = require('../controllers/posController');

router.get('/', posController.index);
router.get('/mesa/:id', posController.mesa);
router.get('/persona', posController.persona);
router.get('/nequi', posController.nequi);
router.get('/tarjeta', posController.tarjeta);
router.get('/orden/:id', posController.ordenPersona);

router.post('/agregar', posController.agregarProducto);
router.post('/eliminar', posController.eliminarProducto);
router.post('/cancelar', posController.cancelarPedido);
router.post('/pagar', posController.pagar);

router.get('/ticket/:id', posController.ticket);

module.exports = router;
