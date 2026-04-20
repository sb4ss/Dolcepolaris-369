const db = require('../database/db');
const OrderModel = require('../models/OrderModel');

exports.index = async (req, res) => {
    try {
        // Ventas del día (Usando la lógica corregida en el modelo)
        const ventasHoy = await OrderModel.getSalesToday();
        const totalVentasHoy = ventasHoy.reduce((acc, v) => acc + v.total, 0);

        // Ventas por producto (histórico)
        const ventasPorProducto = await db.all(`
            SELECT p.nombre, sum(dp.cantidad) as total_vendido, sum(dp.subtotal) as ingresos
            FROM detalle_pedido dp
            JOIN pedidos ped ON dp.pedido_id = ped.id
            JOIN productos p ON dp.producto_id = p.id
            WHERE ped.estado = 'PAGADO'
            GROUP BY p.id
            ORDER BY total_vendido DESC
        `);

        res.render('reports/index', {
            title: 'Reportes Básicos',
            ventasHoy,
            totalVentasHoy,
            ventasPorProducto
        });
    } catch (error) {
        console.error(error);
        res.status(500).send("Error al cargar reportes");
    }
};
