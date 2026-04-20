const db = require('../database/db');
const ProductModel = require('./ProductModel');

class PurchaseModel {
    static async createPurchase(proveedor_id, items) {
        // items is an array of {producto_id, cantidad, precio_unitario}
        let totalCompra = 0;
        for (let item of items) {
            totalCompra += item.cantidad * item.precio_unitario;
        }

        const result = await db.run(
            "INSERT INTO compras (proveedor_id, total) VALUES (?, ?)",
            [proveedor_id, totalCompra]
        );
        const compra_id = result.id;

        for (let item of items) {
            await db.run(
                "INSERT INTO detalle_compra (compra_id, producto_id, cantidad, precio_unitario) VALUES (?, ?, ?, ?)",
                [compra_id, item.producto_id, item.cantidad, item.precio_unitario]
            );

            // Actualizar stock del producto (ENTRADA)
            await ProductModel.updateStock(item.producto_id, item.cantidad, 'ENTRADA', `Compra #${compra_id}`);
        }

        return compra_id;
    }

    static async getAll() {
        return await db.all(`
            SELECT c.*, p.nombre as proveedor_nombre 
            FROM compras c 
            LEFT JOIN proveedores p ON c.proveedor_id = p.id 
            ORDER BY c.fecha DESC
        `);
    }
}

module.exports = PurchaseModel;
