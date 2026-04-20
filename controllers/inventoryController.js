const ProductModel = require('../models/ProductModel');

exports.index = async (req, res) => {
    try {
        const productos = await ProductModel.getAll();
        res.render('inventory/index', { title: 'Inventario', productos });
    } catch (error) {
        res.status(500).send("Error al cargar inventario");
    }
};

exports.crear = async (req, res) => {
    try {
        await ProductModel.create(req.body);
        res.redirect('/inventory');
    } catch (error) {
        res.status(500).send("Error al crear producto");
    }
};

exports.eliminar = async (req, res) => {
    try {
        await ProductModel.delete(req.body.id);
        res.redirect('/inventory');
    } catch (error) {
        res.status(500).send("Error al eliminar producto");
    }
};
