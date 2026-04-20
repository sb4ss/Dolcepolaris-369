const ProviderModel = require('../models/ProviderModel');
const PurchaseModel = require('../models/PurchaseModel');
const ProductModel = require('../models/ProductModel');
const ProviderPaymentModel = require('../models/ProviderPaymentModel');

exports.index = async (req, res) => {
    try {
        const proveedores = await ProviderModel.getAll();
        res.render('providers/index', { title: 'Gestión de Proveedores', proveedores });
    } catch (error) {
        console.error(error);
        res.status(500).send("Error al cargar proveedores");
    }
};

exports.crearProveedor = async (req, res) => {
    try {
        await ProviderModel.create(req.body);
        res.redirect('/providers');
    } catch (error) {
        console.error(error);
        res.status(500).send("Error al crear proveedor");
    }
};

exports.registrarCompra = async (req, res) => {
    // Redirigir a pagos ya que se unificará la lógica de gasto simple
    res.redirect('/providers/payments');
};

exports.getPayments = async (req, res) => {
    try {
        const pagos = await ProviderPaymentModel.getAll();
        const proveedores = await ProviderModel.getAll();
        
        // Filtrar pagos de hoy para destacar en la vista
        const hoy = new Date().toISOString().split('T')[0];
        const pagosHoy = pagos.filter(p => new Date(p.fecha).toISOString().split('T')[0] === hoy);

        res.render('providers/payments', { 
            title: 'Pagos a Proveedores', 
            pagos, 
            pagosHoy,
            proveedores 
        });
    } catch (error) {
        console.error(error);
        res.status(500).send("Error al cargar pagos");
    }
};

exports.registrarPago = async (req, res) => {
    try {
        const result = await ProviderPaymentModel.create(req.body);
        const pagoId = result.id;
        // Redirigir directamente a la impresión con parámetro de auto-print
        res.redirect(`/providers/payments/imprimir/${pagoId}?autoprint=true`);
    } catch (error) {
        console.error(error);
        res.status(500).send("Error al registrar pago");
    }
};

exports.imprimirPago = async (req, res) => {
    try {
        const pago = await ProviderPaymentModel.getById(req.params.id);
        if (!pago) return res.status(404).send("Pago no encontrado");
        res.render('providers/pago_imprimir', { title: 'Comprobante de Pago', pago });
    } catch (error) {
        console.error(error);
        res.status(500).send("Error al generar comprobante");
    }
};

exports.eliminarPago = async (req, res) => {
    try {
        await ProviderPaymentModel.delete(req.params.id);
        res.redirect('/providers/payments');
    } catch (error) {
        console.error(error);
        res.status(500).send("Error al eliminar pago");
    }
};
