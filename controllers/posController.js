const TableModel = require('../models/TableModel');
const ProductModel = require('../models/ProductModel');
const OrderModel = require('../models/OrderModel');

// Pantalla principal POS (Selección de mesa o persona)
exports.index = async (req, res) => {
    try {
        const mesas = await TableModel.getAll();
        res.render('pos/index', { title: 'Punto de Venta', mesas });
    } catch (error) {
        res.status(500).send("Error al cargar POS");
    }
};

// Pantalla de ticket de impresion
exports.ticket = async (req, res) => {
    try {
        const pedidoId = req.params.id;
        const pedido = await require('../database/db').get("SELECT * FROM pedidos WHERE id = ?", [pedidoId]);
        if (!pedido) {
            return res.status(404).send("Pedido no encontrado");
        }

        const detalles = await OrderModel.getOrderDetails(pedidoId);
        let mesa = null;
        if (pedido.mesa_id) {
            mesa = await TableModel.getById(pedido.mesa_id);
        }

        res.render('pos/ticket', { pedido, detalles, mesa });
    } catch (error) {
        console.error(error);
        res.status(500).send("Error al generar ticket");
    }
};

// Pantalla para pedido en Mesa específica
exports.mesa = async (req, res) => {
    try {
        const mesaId = req.params.id;
        const mesa = await TableModel.getById(mesaId);
        let pedido = await OrderModel.getOpenOrderByTable(mesaId);

        if (!pedido) {
            // Si la mesa está disponible, abro pedido al entrar
            await TableModel.updateStatus(mesaId, 'Ocupada');
            await OrderModel.createOrder(mesaId, 'MESA');
            pedido = await OrderModel.getOpenOrderByTable(mesaId);
        }

        const productos = await ProductModel.getAll();
        const detalles = await OrderModel.getOrderDetails(pedido.id);

        res.render('pos/orden', { title: `Mesa ${mesa.numero}`, mesa, pedido, productos, detalles });
    } catch (error) {
        res.status(500).send("Error al cargar Mesa");
    }
};

// Pantalla para pedido rápido (Persona)
exports.persona = async (req, res) => {
    try {
        await OrderModel.createOrder(null, 'PERSONA');
        // Redirigir al último pedido creado de persona abierto
        const db = require('../database/db');
        const r = await db.get("SELECT id FROM pedidos WHERE mesa_id IS NULL AND estado = 'ABIERTO' ORDER BY id DESC LIMIT 1");
        res.redirect(`/pos/orden/${r.id}`);
    } catch (error) {
        res.status(500).send("Error al crear ticket persona");
    }
};

// Pantalla para venta Nequi
exports.nequi = async (req, res) => {
    try {
        await OrderModel.createOrder(null, 'NEQUI');
        const db = require('../database/db');
        const r = await db.get("SELECT id FROM pedidos WHERE mesa_id IS NULL AND tipo = 'NEQUI' AND estado = 'ABIERTO' ORDER BY id DESC LIMIT 1");
        res.redirect(`/pos/orden/${r.id}`);
    } catch (error) {
        res.status(500).send("Error al crear ticket Nequi");
    }
};

// Pantalla para venta Tarjeta
exports.tarjeta = async (req, res) => {
    try {
        await OrderModel.createOrder(null, 'TARJETA');
        const db = require('../database/db');
        const r = await db.get("SELECT id FROM pedidos WHERE mesa_id IS NULL AND tipo = 'TARJETA' AND estado = 'ABIERTO' ORDER BY id DESC LIMIT 1");
        res.redirect(`/pos/orden/${r.id}`);
    } catch (error) {
        res.status(500).send("Error al crear ticket Tarjeta");
    }
};

// Pantalla de la orden generica (Persona o Nequi o Tarjeta)
exports.ordenPersona = async (req, res) => {
    try {
        const pedidoId = req.params.id;
        const pedido = await require('../database/db').get("SELECT * FROM pedidos WHERE id = ?", [pedidoId]);
        const productos = await ProductModel.getAll();
        const detalles = await OrderModel.getOrderDetails(pedidoId);

        res.render('pos/orden', { title: `Pedido #${pedido.id}`, mesa: null, pedido, productos, detalles });
    } catch (error) {
        res.status(500).send("Error al cargar orden");
    }
}

// Agregar producto a pedido
exports.agregarProducto = async (req, res) => {
    try {
        const { pedido_id, producto_id, cantidad } = req.body;

        if (!producto_id) {
            return res.status(400).send("Debe seleccionar un producto válido.");
        }

        const producto = await ProductModel.getById(producto_id);

        await OrderModel.addProductToOrder(pedido_id, producto_id, Number(cantidad), producto.precio);
        res.redirect(req.get('Referrer') || '/pos');
    } catch (error) {
        res.status(500).send("Error al agregar producto");
    }
};

// Eliminar producto de pedido
exports.eliminarProducto = async (req, res) => {
    try {
        const { detalle_id, pedido_id } = req.body;
        await OrderModel.removeProductFromOrder(detalle_id, pedido_id);
        res.redirect(req.get('Referrer') || '/pos');
    } catch (error) {
        res.status(500).send("Error al eliminar producto");
    }
};

// Cancelar pedido (Liberar mesa)
exports.cancelarPedido = async (req, res) => {
    try {
        const { pedido_id, mesa_id } = req.body;

        await OrderModel.deleteOrder(pedido_id);

        if (mesa_id) {
            await TableModel.updateStatus(mesa_id, 'Disponible');
        }

        res.redirect('/pos');
    } catch (error) {
        console.error(error);
        res.status(500).send("Error al cancelar el pedido");
    }
};

// Pagar/Cerrar la orden
exports.pagar = async (req, res) => {
    try {
        const { pedido_id, imprimir, metodo_pago, cliente_telefono, referencia_pago, banco_origen, tarjeta_tipo } = req.body;
        const db = require('../database/db');
        const pedido = await db.get("SELECT * FROM pedidos WHERE id = ?", [pedido_id]);
        const detalles = await OrderModel.getOrderDetails(pedido_id);

        // Descontar inventario
        for (let det of detalles) {
            await ProductModel.updateStock(det.producto_id, det.cantidad, 'SALIDA', `Venta Pedido #${pedido_id}`);
        }

        // Actualizar campos de Pago
        if (metodo_pago === 'NEQUI') {
            await db.run(
                "UPDATE pedidos SET metodo_pago = ?, cliente_telefono = ?, referencia_pago = ?, banco_origen = ? WHERE id = ?",
                ['NEQUI', cliente_telefono, referencia_pago, banco_origen, pedido_id]
            );
        } else if (metodo_pago === 'TARJETA') {
            await db.run(
                "UPDATE pedidos SET metodo_pago = ?, tarjeta_tipo = ? WHERE id = ?",
                ['TARJETA', tarjeta_tipo, pedido_id]
            );
        } else {
            // Efectivo por defecto si viene vacío o explícito
            await db.run("UPDATE pedidos SET metodo_pago = 'EFECTIVO' WHERE id = ?", [pedido_id]);
        }

        // Cerrar ticket
        await OrderModel.closeOrder(pedido_id);

        // Si era mesa, liberarla
        if (pedido.mesa_id) {
            await TableModel.updateStatus(pedido.mesa_id, 'Disponible');
        }

        if (imprimir === '1') {
            res.redirect(`/pos/ticket/${pedido_id}`);
        } else {
            res.redirect('/pos');
        }
    } catch (error) {
        console.error(error);
        res.status(500).send("Error al procesar pago");
    }
};
