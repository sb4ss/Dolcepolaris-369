const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const dbPath = process.env.DATA_PATH 
    ? path.join(process.env.DATA_PATH, 'dolcepolaris.db')
    : path.join(__dirname, 'dolcepolaris.db');

function initDb() {
    const db = new sqlite3.Database(dbPath, (err) => {
        if (err) {
            console.error('Error al abrir la base de datos', err.message);
        } else {
            console.log('Conectado a la base de datos SQLite.');
            createTables(db);
        }
    });
    return db;
}

function createTables(db) {
    db.serialize(() => {
        // Tabla de configuración del sistema
        db.run(`CREATE TABLE IF NOT EXISTS system_config (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            key TEXT UNIQUE NOT NULL,
            value TEXT NOT NULL
        )`);

        // Tabla de mesas
        db.run(`CREATE TABLE IF NOT EXISTS mesas (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            numero INTEGER UNIQUE NOT NULL,
            estado TEXT DEFAULT 'Disponible'
        )`, (err) => {
            if (!err) {
                // Insertar mesas iniciales (1 a 10) si la tabla es nueva
                db.get("SELECT COUNT(*) as count FROM mesas", (err, row) => {
                    if (row && row.count === 0) {
                        const stmt = db.prepare("INSERT INTO mesas (numero, estado) VALUES (?, 'Disponible')");
                        for (let i = 1; i <= 14; i++) {
                            stmt.run(i);
                        }
                        stmt.finalize();
                        console.log("14 Mesas iniciales creadas.");
                    }
                });
            }
        });

        // Tabla de productos
        db.run(`CREATE TABLE IF NOT EXISTS productos (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nombre TEXT NOT NULL,
            categoria TEXT,
            precio REAL NOT NULL,
            stock INTEGER DEFAULT 0,
            stock_minimo INTEGER DEFAULT 5,
            es_preparacion INTEGER DEFAULT 0
        )`, (err) => {
            if (!err) {
                // Migración para bases de datos existentes sin la columna es_preparacion
                db.run("ALTER TABLE productos ADD COLUMN es_preparacion INTEGER DEFAULT 0", (alterErr) => {
                    // Ignoramos el error si la columna ya existe
                });
            }
        });

        // Tabla de inventario (historial de movimientos)
        db.run(`CREATE TABLE IF NOT EXISTS inventario (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            producto_id INTEGER NOT NULL,
            tipo TEXT NOT NULL, -- 'ENTRADA' o 'SALIDA'
            cantidad INTEGER NOT NULL,
            fecha DATETIME DEFAULT CURRENT_TIMESTAMP,
            motivo TEXT,
            FOREIGN KEY(producto_id) REFERENCES productos(id)
        )`);

        // Tabla de proveedores
        db.run(`CREATE TABLE IF NOT EXISTS proveedores (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nombre TEXT NOT NULL,
            telefono TEXT,
            direccion TEXT
        )`);

        // Tabla de compras (Ingreso de stock)
        db.run(`CREATE TABLE IF NOT EXISTS compras (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            proveedor_id INTEGER,
            fecha DATETIME DEFAULT CURRENT_TIMESTAMP,
            total REAL DEFAULT 0,
            FOREIGN KEY(proveedor_id) REFERENCES proveedores(id)
        )`);

        db.run(`CREATE TABLE IF NOT EXISTS detalle_compra (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            compra_id INTEGER NOT NULL,
            producto_id INTEGER NOT NULL,
            cantidad INTEGER NOT NULL,
            precio_unitario REAL NOT NULL,
            FOREIGN KEY(compra_id) REFERENCES compras(id),
            FOREIGN KEY(producto_id) REFERENCES productos(id)
        )`);

        // Tabla de pedidos (POS)
        db.run(`CREATE TABLE IF NOT EXISTS pedidos (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            mesa_id INTEGER, -- NULL si es venta directa por persona
            tipo TEXT NOT NULL, -- 'MESA' o 'PERSONA'
            estado TEXT DEFAULT 'ABIERTO', -- 'ABIERTO', 'PAGADO', 'CANCELADO'
            fecha DATETIME DEFAULT CURRENT_TIMESTAMP,
            total REAL DEFAULT 0,
            metodo_pago TEXT DEFAULT 'EFECTIVO',
            cliente_telefono TEXT,
            referencia_pago TEXT,
            banco_origen TEXT,
            tarjeta_tipo TEXT,
            FOREIGN KEY(mesa_id) REFERENCES mesas(id)
        )`, (err) => {
            if (!err) {
                // Migración para pedidos existentes
                db.run("ALTER TABLE pedidos ADD COLUMN metodo_pago TEXT DEFAULT 'EFECTIVO'", (e) => { });
                db.run("ALTER TABLE pedidos ADD COLUMN cliente_telefono TEXT", (e) => { });
                db.run("ALTER TABLE pedidos ADD COLUMN referencia_pago TEXT", (e) => { });
                db.run("ALTER TABLE pedidos ADD COLUMN banco_origen TEXT", (e) => { });
                db.run("ALTER TABLE pedidos ADD COLUMN tarjeta_tipo TEXT", (e) => { });
            }
        });

        // Tabla de detalle de pedidos
        db.run(`CREATE TABLE IF NOT EXISTS detalle_pedido (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            pedido_id INTEGER NOT NULL,
            producto_id INTEGER NOT NULL,
            cantidad INTEGER NOT NULL,
            precio_unitario REAL NOT NULL,
            subtotal REAL NOT NULL,
            FOREIGN KEY(pedido_id) REFERENCES pedidos(id),
            FOREIGN KEY(producto_id) REFERENCES productos(id)
        )`);

        // Tabla de usuarios
        db.run(`CREATE TABLE IF NOT EXISTS usuarios (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            role TEXT DEFAULT 'USER' -- 'ADMIN' o 'USER'
        )`, (err) => {
            if (!err) {
                db.get("SELECT COUNT(*) as count FROM usuarios", (err, row) => {
                    if (row && row.count === 0) {
                        db.run("INSERT INTO usuarios (username, password, role) VALUES ('admin', 'admin18674', 'ADMIN')");
                        console.log("Usuario administrador creado por defecto.");
                    }
                });
            }
        });

        // Tabla de pagos a proveedores
        db.run(`CREATE TABLE IF NOT EXISTS pagos_proveedores (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            proveedor_id INTEGER NOT NULL,
            descripcion TEXT,
            total REAL NOT NULL,
            fecha DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(proveedor_id) REFERENCES proveedores(id)
        )`);

        console.log("Tablas verificadas/creadas correctamente.");
    });
}

module.exports = {
    initDb,
    dbPath
};
