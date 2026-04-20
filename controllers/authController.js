const AuthModel = require('../models/AuthModel');

exports.getLogin = (req, res) => {
    if (req.session.user) return res.redirect('/');
    res.render('login', { error: null });
};

exports.postLogin = async (req, res) => {
    const { username, password } = req.body;
    try {
        const user = await AuthModel.validateUser(username, password);
        if (user) {
            req.session.user = {
                id: user.id,
                username: user.username,
                role: user.role
            };
            res.redirect('/');
        } else {
            res.render('login', { error: 'Usuario o contraseña incorrectos' });
        }
    } catch (err) {
        res.render('login', { error: 'Error en el sistema' });
    }
};

exports.logout = (req, res) => {
    req.session.destroy();
    res.redirect('/login');
};

exports.getUsers = async (req, res) => {
    // Solo Admin puede ver esto
    if (req.session.user.role !== 'ADMIN') return res.status(403).send('No autorizado');
    try {
        const users = await AuthModel.getAllUsers();
        res.json(users);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.postCreateUser = async (req, res) => {
    if (req.session.user.role !== 'ADMIN') return res.status(403).json({ error: 'No autorizado' });
    const { username, password, role } = req.body;
    try {
        await AuthModel.createUser(username, password, role);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: 'El usuario ya existe o error en DB' });
    }
};

exports.deleteUser = async (req, res) => {
    if (req.session.user.role !== 'ADMIN') return res.status(403).json({ error: 'No autorizado' });
    const { id } = req.params;
    try {
        const success = await AuthModel.deleteUser(id);
        if (success) res.json({ success: true });
        else res.status(400).json({ error: 'No se puede eliminar este usuario' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};
