const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = process.env.DATA_PATH 
    ? path.join(process.env.DATA_PATH, 'dolcepolaris.db')
    : path.join(__dirname, 'dolcepolaris.db');

// Esta instancia asume que la DB ya fue inicializada por init.js
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error conectando a la base de datos:', err.message);
    }
});

// Helper functions for Promises to avoid callback hell in models, but keeping it simple
const run = (query, params = []) => {
    return new Promise((resolve, reject) => {
        db.run(query, params, function (err) {
            if (err) reject(err);
            else resolve({ id: this.lastID, changes: this.changes });
        });
    });
};

const get = (query, params = []) => {
    return new Promise((resolve, reject) => {
        db.get(query, params, (err, row) => {
            if (err) reject(err);
            else resolve(row);
        });
    });
};

const all = (query, params = []) => {
    return new Promise((resolve, reject) => {
        db.all(query, params, (err, rows) => {
            if (err) reject(err);
            else resolve(rows);
        });
    });
};

module.exports = {
    db,
    run,
    get,
    all
};
