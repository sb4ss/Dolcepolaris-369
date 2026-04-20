const OrderModel = require('../models/OrderModel');
const ProviderPaymentModel = require('../models/ProviderPaymentModel');

exports.getDashboard = async (req, res) => {
    try {
        const db = require('../database/db');
        const salesToday = await OrderModel.getSalesToday();
        const salesMonth = await OrderModel.getMonthlySales();
        const topProduct = await OrderModel.getTopProductThisMonth();
        const peakHourData = await OrderModel.getPeakHourThisMonth();
        
        const totalSales = salesToday.reduce((acc, order) => acc + order.total, 0);
        const totalSalesMonth = salesMonth.reduce((acc, order) => acc + order.total, 0);

        // Obtener config impresora
        const printerConfig = await db.get("SELECT value FROM system_config WHERE key = 'printerName'");

        res.render('index', {
            title: 'Panel Principal',
            salesCount: salesToday.length,
            totalSales,
            totalSalesMonth,
            topProduct: topProduct ? topProduct.nombre : 'N/A',
            topProductQty: topProduct ? topProduct.total_vendido : 0,
            peakHour: peakHourData ? `${peakHourData.hora}:00` : 'N/A',
            printerName: printerConfig ? printerConfig.value : ''
        });
    } catch (error) {
        console.error(error);
        res.status(500).send("Error interno del servidor");
    }
};

exports.getCuadre = async (req, res) => {
    try {
        const { fecha } = req.query;
        const salesToday = await OrderModel.getSalesToday(fecha);
        const paymentsToday = await ProviderPaymentModel.getPaymentsToday(fecha);
        
        const efectivo = salesToday.filter(s => s.metodo_pago === 'EFECTIVO');
        const nequi = salesToday.filter(s => s.metodo_pago === 'NEQUI');
        const tarjeta = salesToday.filter(s => s.metodo_pago === 'TARJETA');

        const totalEfectivo = efectivo.reduce((acc, s) => acc + s.total, 0);
        const totalNequi = nequi.reduce((acc, s) => acc + s.total, 0);
        const totalTarjeta = tarjeta.reduce((acc, s) => acc + s.total, 0);
        const totalVentas = totalEfectivo + totalNequi + totalTarjeta;
        
        const totalEgresos = paymentsToday.reduce((acc, p) => acc + p.total, 0);
        const granTotal = totalVentas - totalEgresos;

        res.render('pos/cuadre', {
            title: 'Cuadre del Día',
            salesCount: salesToday.length,
            efectivoCount: efectivo.length,
            nequiCount: nequi.length,
            tarjetaCount: tarjeta.length,
            egresosCount: paymentsToday.length,
            totalEfectivo,
            totalNequi,
            totalTarjeta,
            totalVentas,
            totalEgresos,
            granTotal,
            fecha: fecha ? fecha : new Date().toLocaleDateString('es-CO'),
            hora: new Date().toLocaleTimeString('es-CO')
        });
    } catch (error) {
        console.error(error);
        res.status(500).send("Error al generar el cuadre");
    }
};

exports.printCuadre = async (req, res) => {
    try {
        const { fecha } = req.query;
        const salesToday = await OrderModel.getSalesToday(fecha);
        const paymentsToday = await ProviderPaymentModel.getPaymentsToday(fecha);
        
        const efectivo = salesToday.filter(s => s.metodo_pago === 'EFECTIVO');
        const nequi = salesToday.filter(s => s.metodo_pago === 'NEQUI');
        const tarjeta = salesToday.filter(s => s.metodo_pago === 'TARJETA');

        const totalEfectivo = efectivo.reduce((acc, s) => acc + s.total, 0);
        const totalNequi = nequi.reduce((acc, s) => acc + s.total, 0);
        const totalTarjeta = tarjeta.reduce((acc, s) => acc + s.total, 0);
        const totalVentas = totalEfectivo + totalNequi + totalTarjeta;
        
        const totalEgresos = paymentsToday.reduce((acc, p) => acc + p.total, 0);
        const granTotal = totalVentas - totalEgresos;

        res.render('pos/cuadre_imprimir', {
            title: 'Reporte de Cuadre',
            salesToday,
            efectivo,
            nequi,
            tarjeta,
            paymentsToday,
            totalEfectivo,
            totalNequi,
            totalTarjeta,
            totalVentas,
            totalEgresos,
            granTotal,
            fecha: fecha ? fecha : new Date().toLocaleDateString('es-CO'),
            hora: new Date().toLocaleTimeString('es-CO')
        });
    } catch (error) {
        console.error(error);
        res.status(500).send("Error al preparar impresión");
    }
};

exports.getDailyReportAPI = async (req, res) => {
    try {
        const { fecha } = req.query;
        if (!fecha) return res.status(400).json({ error: 'Falta la fecha' });

        const sales = await OrderModel.getSalesToday(fecha);
        const total = sales.reduce((acc, s) => acc + s.total, 0);

        res.json({
            count: sales.length,
            total: total,
            totalFormatted: res.app.locals.formatCOP(total)
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};
