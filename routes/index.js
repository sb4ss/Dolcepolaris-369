const express = require('express');
const router = express.Router();
const indexController = require('../controllers/indexController');
const authController = require('../controllers/authController');
const db = require('../database/db');
const PrinterService = require('../services/printerService');

// Rutas de Autenticación
router.get('/login', authController.getLogin);
router.post('/login', authController.postLogin);
router.get('/logout', authController.logout);

// Rutas de Usuarios (API)
router.get('/api/users', authController.getUsers);
router.post('/api/users', authController.postCreateUser);
router.delete('/api/users/:id', authController.deleteUser);

router.get('/api/reports/daily', indexController.getDailyReportAPI);

router.get('/', indexController.getDashboard);
router.get('/cuadre', indexController.getCuadre);
router.get('/cuadre/imprimir', indexController.printCuadre);

router.post('/config/printer', async (req, res) => {
    try {
        const { printerName } = req.body;
        // Insertar o actualizar
        await db.run(`
            INSERT INTO system_config (key, value) VALUES ('printerName', ?)
            ON CONFLICT(key) DO UPDATE SET value = ?
        `, [printerName, printerName]);

        PrinterService.printerName = printerName; // Actualizar servicio en caliente
        res.redirect('/');
    } catch (error) {
        console.error("Error al guardar config", error);
        res.status(500).send("Error");
    }
});

module.exports = router;
