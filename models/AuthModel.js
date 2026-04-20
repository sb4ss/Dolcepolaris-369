const db = require('../database/db');

class AuthModel {
    static async validateUser(username, password) {
        return await db.get(
            "SELECT * FROM usuarios WHERE username = ? AND password = ?",
            [username, password]
        );
    }

    static async createUser(username, password, role = 'USER') {
        return await db.run(
            "INSERT INTO usuarios (username, password, role) VALUES (?, ?, ?)",
            [username, password, role]
        );
    }

    static async getAllUsers() {
        return await db.all("SELECT id, username, role FROM usuarios");
    }

    static async deleteUser(id) {
        // No permitir borrar al admin principal con id 1
        if (id == 1) return false;
        return await db.run("DELETE FROM usuarios WHERE id = ?", [id]);
    }
}

module.exports = AuthModel;
