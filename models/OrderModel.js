const db = require('../database/db');

class OrderModel {
    static async createOrder(mesa_id, tipo) { // tipo = 'MESA' o 'PERSONA'
        return await db.run(
            "INSERT INTO pedidos (mesa_id, tipo, estado, total) VALUES (?, ?, 'ABIERTO', 0)",
            [mesa_id, tipo]
        );
    }

    static async getOpenOrderByTable(mesa_id) {
        return await db.get("SELECT * FROM pedidos WHERE mesa_id = ? AND estado = 'ABIERTO'", [mesa_id]);
    }

    static async getOrderDetails(pedido_id) {
        return await db.all(`
            SELECT dp.*, p.nombre, p.categoria
            FROM detalle_pedido dp 
            JOIN productos p ON dp.producto_id = p.id 
            WHERE dp.pedido_id = ?`,
            [pedido_id]
        );
    }

    static async addProductToOrder(pedido_id, producto_id, cantidad, precio_unitario) {
        const subtotal = cantidad * precio_unitario;
        await db.run(
            "INSERT INTO detalle_pedido (pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (?, ?, ?, ?, ?)",
            [pedido_id, producto_id, cantidad, precio_unitario, subtotal]
        );
        await this.updateOrderTotal(pedido_id);
    }

    static async removeProductFromOrder(detalle_id, pedido_id) {
        await db.run("DELETE FROM detalle_pedido WHERE id = ?", [detalle_id]);
        await this.updateOrderTotal(pedido_id);
    }

    static async updateOrderTotal(pedido_id) {
        const result = await db.get("SELECT SUM(subtotal) as total FROM detalle_pedido WHERE pedido_id = ?", [pedido_id]);
        const total = result.total || 0;
        await db.run("UPDATE pedidos SET total = ? WHERE id = ?", [total, pedido_id]);
    }

    static async closeOrder(pedido_id) {
        return await db.run("UPDATE pedidos SET estado = 'PAGADO' WHERE id = ?", [pedido_id]);
    }

    static async deleteOrder(pedido_id) {
        await db.run("DELETE FROM detalle_pedido WHERE pedido_id = ?", [pedido_id]);
        return await db.run("DELETE FROM pedidos WHERE id = ?", [pedido_id]);
    }

    static async getSalesToday(fechaPersonalizada = null) {
        let hoyStr = fechaPersonalizada;
        
        if (!hoyStr) {
            const hoy = new Date();
            const yyyy = hoy.getFullYear();
            const mm = String(hoy.getMonth() + 1).padStart(2, '0');
            const dd = String(hoy.getDate()).padStart(2, '0');
            hoyStr = `${yyyy}-${mm}-${dd}`;
        }

        // Filtramos directamente por la fecha YYYY-MM-DD del campo fecha DATETIME
        return await db.all(
            "SELECT * FROM pedidos WHERE estado = 'PAGADO' AND date(fecha, 'localtime') = ?",
            [hoyStr]
        );
    }

    static async getMonthlySales() {
        const todosPagados = await db.all("SELECT * FROM pedidos WHERE estado = 'PAGADO'");
        const ahor = new Date();
        const mesActual = ahor.getMonth();
        const anioActual = ahor.getFullYear();

        return todosPagados.filter(pedido => {
            const fechaPedido = new Date(pedido.fecha + 'Z');
            return fechaPedido.getMonth() === mesActual && fechaPedido.getFullYear() === anioActual;
        });
    }

    static async getTopProductThisMonth() {
        const ahor = new Date();
        const dummyDate = new Date(ahor.getFullYear(), ahor.getMonth(), 1);
        const firstDayOfMonth = dummyDate.toISOString().split('T')[0] + " 00:00:00";
        
        return await db.get(`
            SELECT p.nombre, SUM(dp.cantidad) as total_vendido
            FROM detalle_pedido dp
            JOIN pedidos ped ON dp.pedido_id = ped.id
            JOIN productos p ON dp.producto_id = p.id
            WHERE ped.estado = 'PAGADO' AND ped.fecha >= ?
            GROUP BY p.id
            ORDER BY total_vendido DESC
            LIMIT 1
        `, [firstDayOfMonth]);
    }

    static async getPeakHourThisMonth() {
        const ahor = new Date();
        const dummyDate = new Date(ahor.getFullYear(), ahor.getMonth(), 1);
        const firstDayOfMonth = dummyDate.toISOString().split('T')[0] + " 00:00:00";

        return await db.get(`
            SELECT strftime('%H', fecha) as hora, COUNT(*) as total_pedidos
            FROM pedidos
            WHERE estado = 'PAGADO' AND fecha >= ?
            GROUP BY hora
            ORDER BY total_pedidos DESC
            LIMIT 1
        `, [firstDayOfMonth]);
    }
}

module.exports = OrderModel;
