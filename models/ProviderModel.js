const db = require('../database/db');

class ProviderModel {
    static async getAll() {
        return await db.all("SELECT * FROM proveedores ORDER BY nombre");
    }

    static async create(data) {
        const { nombre, telefono, direccion } = data;
        return await db.run(
            "INSERT INTO proveedores (nombre, telefono, direccion) VALUES (?, ?, ?)",
            [nombre, telefono, direccion]
        );
    }
}

module.exports = ProviderModel;
