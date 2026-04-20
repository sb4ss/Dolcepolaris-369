const db = require('../database/db');

class TableModel {
    static async getAll() {
        return await db.all("SELECT * FROM mesas ORDER BY numero");
    }

    static async getById(id) {
        return await db.get("SELECT * FROM mesas WHERE id = ?", [id]);
    }

    static async updateStatus(id, estado) {
        return await db.run("UPDATE mesas SET estado = ? WHERE id = ?", [estado, id]);
    }
}

module.exports = TableModel;
