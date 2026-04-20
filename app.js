const express = require('express');
const path = require('path');
const session = require('express-session');
const dbInit = require('./database/init');

// Inicializar la base de datos automáticamente
console.log("Inicializando sistema DolcePolaris...");
dbInit.initDb();

const app = express();
const PORT = 3000;

// Configuración de Sesiones
app.use(session({
    secret: 'dolce-polaris-secret-2026',
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false } // Cambiar a true si se usa HTTPS
}));

// Configuración del motor de vistas EJS
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Variables globales para vistas (Helper de Moneda COP)
app.locals.formatCOP = (num) => {
    return new Intl.NumberFormat('es-CO', {
        style: 'currency',
        currency: 'COP',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(num);
};

// Middleware de Autenticación Global
app.use((req, res, next) => {
    // Permitir acceso a login y archivos estáticos
    if (req.path === '/login' || req.path.startsWith('/images') || req.path.startsWith('/css') || req.path.startsWith('/js')) {
        return next();
    }
    // Si no hay sesión, redireccionar a login
    if (!req.session.user) {
        return res.redirect('/login');
    }
    next();
});

// Middleware para pasar el usuario a todas las vistas
app.use((req, res, next) => {
    res.locals.user = req.session.user || null;
    next();
});

// Middleware para parsear el body y archivos estáticos
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Rutas
app.use('/', require('./routes/index'));
app.use('/pos', require('./routes/pos'));
app.use('/inventory', require('./routes/inventory'));
app.use('/providers', require('./routes/providers'));

// Iniciar el servidor
app.listen(PORT, () => {
    console.log(`\n===========================================`);
    console.log(`🍦 DolcePolaris Iniciado con Éxito 🍦`);
    console.log(`Servidor corriendo en: http://localhost:${PORT}`);
    console.log(`===========================================\n`);

    // Notificar al proceso de Electron que el servidor está listo
    if (process.send) {
        process.send('server-started');
    }
});
