const db = require('../config/db');

class Satuan {
  // Fungsi untuk mendapatkan satuan_id berikutnya
  static async getNextSatuanId() {
    const [rows] = await db.execute('SELECT MAX(CAST(SUBSTRING(satuan_id, 3) AS UNSIGNED)) AS max_id FROM satuan');
    const nextId = rows[0].max_id + 1 || 1;
    return `ST${String(nextId).padStart(3, '0')}`;
  }

  // Fungsi untuk menambahkan satuan dengan satuan_id yang diberikan
  static async createWithId(satuan_id, nama_satuan) {
    const query = 'INSERT INTO satuan (satuan_id, nama_satuan) VALUES (?, ?)';
    await db.execute(query, [satuan_id, nama_satuan]);

    return { satuan_id, nama_satuan };
  }

  // Fungsi untuk menampilkan semua satuan tanpa filter (hanya yang belum dihapus)
  static async getAllSatuan() {
    const query = 'SELECT satuan_id, nama_satuan FROM satuan WHERE is_deleted = 0';
    const [rows] = await db.execute(query);
    return rows;
  }

  // Fungsi untuk menampilkan satuan dengan filter, pagination, dan search
  static async getSatuanFilter({ search, limit, offset }) {
    let query = `
      SELECT satuan_id, nama_satuan 
      FROM satuan
      WHERE is_deleted = 0
    `;
    let conditions = [];
    if (search) {
      conditions.push(`nama_satuan LIKE ?`);
    }
    if (conditions.length > 0) {
      query += ' AND ' + conditions.join(' AND ');
    }
    query += ' LIMIT ? OFFSET ?';
    const params = [];
    if (search) {
      params.push(`%${search}%`);
    }
    params.push(limit, offset);
    const [rows] = await db.execute(query, params);
    return rows;
  }

  // Fungsi untuk menghitung jumlah total satuan (hanya yang belum dihapus)
  static async countSatuan({ search }) {
    let query = 'SELECT COUNT(*) AS total FROM satuan WHERE is_deleted = 0';
    let conditions = [];
    if (search) {
      conditions.push(`nama_satuan LIKE ?`);
    }
    if (conditions.length > 0) {
      query += ' AND ' + conditions.join(' AND ');
    }
    const [rows] = await db.execute(query, search ? [`%${search}%`] : []);
    return rows[0].total;
  }

  // Fungsi update satuan (hanya update nama_satuan, hanya jika data belum dihapus)
  static async update(satuan_id, nama_satuan) {
    const query = `
      UPDATE satuan
      SET nama_satuan = ?
      WHERE satuan_id = ? AND is_deleted = 0
    `;
    await db.execute(query, [nama_satuan, satuan_id]);
    return { satuan_id, nama_satuan };
  }

  // Fungsi soft delete satuan (set is_deleted = 1)
  static async softDelete(satuan_id) {
    const query = `
      UPDATE satuan
      SET is_deleted = 1
      WHERE satuan_id = ?
    `;
    await db.execute(query, [satuan_id]);
    return { satuan_id, deleted: true };
  }
}

module.exports = Satuan;
