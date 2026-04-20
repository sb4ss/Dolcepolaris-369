const express = require('express');
const router = express.Router();
const inventoryController = require('../controllers/inventoryController');

router.get('/', inventoryController.index);
router.post('/crear', inventoryController.crear);
router.post('/eliminar', inventoryController.eliminar);

module.exports = router;
