const db = require('../database/db');

class ProviderPaymentModel {
    static async getAll() {
        return await db.all(`
            SELECT p.*, prov.nombre as proveedor_nombre 
            FROM pagos_proveedores p
            JOIN proveedores prov ON p.proveedor_id = prov.id
            ORDER BY p.fecha DESC
        `);
    }

    static async getPaymentsToday(fechaPersonalizada = null) {
        let hoyStr = fechaPersonalizada;
        
        if (!hoyStr) {
            const hoy = new Date();
            const yyyy = hoy.getFullYear();
            const mm = String(hoy.getMonth() + 1).padStart(2, '0');
            const dd = String(hoy.getDate()).padStart(2, '0');
            hoyStr = `${yyyy}-${mm}-${dd}`;
        }

        return await db.all(`
            SELECT p.*, prov.nombre as proveedor_nombre 
            FROM pagos_proveedores p
            JOIN proveedores prov ON p.proveedor_id = prov.id
            WHERE date(p.fecha, 'localtime') = ?
        `, [hoyStr]);
    }

    static async create(data) {
        const { proveedor_id, descripcion, total } = data;
        return await db.run(
            "INSERT INTO pagos_proveedores (proveedor_id, descripcion, total) VALUES (?, ?, ?)",
            [proveedor_id, descripcion, total]
        );
    }

    static async getById(id) {
        return await db.get(`
            SELECT p.*, prov.nombre as proveedor_nombre, prov.telefono, prov.direccion
            FROM pagos_proveedores p
            JOIN proveedores prov ON p.proveedor_id = prov.id
            WHERE p.id = ?
        `, [id]);
    }

    static async delete(id) {
        return await db.run("DELETE FROM pagos_proveedores WHERE id = ?", [id]);
    }
}

module.exports = ProviderPaymentModel;
