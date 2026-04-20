const db = require('../database/db');

class ProductModel {
    static async getAll() {
        return await db.all("SELECT * FROM productos ORDER BY nombre");
    }

    static async getById(id) {
        return await db.get("SELECT * FROM productos WHERE id = ?", [id]);
    }

    static async create(data) {
        const { nombre, categoria, precio, stock, stock_minimo, es_preparacion } = data;
        const prepVal = es_preparacion === 'on' ? 1 : 0;
        return await db.run(
            "INSERT INTO productos (nombre, categoria, precio, stock, stock_minimo, es_preparacion) VALUES (?, ?, ?, ?, ?, ?)",
            [nombre, categoria, precio, stock || 0, stock_minimo || 0, prepVal]
        );
    }

    static async update(id, data) {
        const { nombre, categoria, precio, stock, stock_minimo, es_preparacion } = data;
        const prepVal = es_preparacion === 'on' ? 1 : 0;
        return await db.run(
            "UPDATE productos SET nombre = ?, categoria = ?, precio = ?, stock = ?, stock_minimo = ?, es_preparacion = ? WHERE id = ?",
            [nombre, categoria, precio, stock, stock_minimo, prepVal, id]
        );
    }

    static async delete(id) {
        return await db.run("DELETE FROM productos WHERE id = ?", [id]);
    }

    static async updateStock(id, cantidadCambio, tipo, motivo = '') {
        // Verificar si es preparación
        const producto = await this.getById(id);
        if (producto && producto.es_preparacion === 1) {
            return; // No se descuenta stock directamente a las preparaciones
        }

        // tipo: 'ENTRADA' o 'SALIDA'
        const operador = tipo === 'ENTRADA' ? '+' : '-';
        await db.run(`UPDATE productos SET stock = stock ${operador} ? WHERE id = ?`, [cantidadCambio, id]);

        // Registrar en inventario
        await db.run(
            "INSERT INTO inventario (producto_id, tipo, cantidad, motivo) VALUES (?, ?, ?, ?)",
            [id, tipo, cantidadCambio, motivo]
        );
    }
}

module.exports = ProductModel;
