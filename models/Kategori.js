const db = require('../config/db');

class Kategori {
  // Fungsi untuk mendapatkan kategori_id berikutnya
  static async getNextKategoriId() {
    const [rows] = await db.execute('SELECT MAX(CAST(SUBSTRING(kategori_id, 3) AS UNSIGNED)) AS max_id FROM kategori');
    const nextId = rows[0].max_id + 1 || 1;
    return `KT${String(nextId).padStart(3, '0')}`;
  }

  // Fungsi untuk menambahkan kategori dengan kategori_id yang diberikan
  static async createWithId(kategori_id, nama_kategori) {
    const query = 'INSERT INTO kategori (kategori_id, nama_kategori) VALUES (?, ?)';
    await db.execute(query, [kategori_id, nama_kategori]);

    return { kategori_id, nama_kategori };
  }

  // Fungsi untuk menampilkan kategori tanpa pagination dan search
  static async getAllKategori() {
    const query = 'SELECT kategori_id, nama_kategori FROM kategori WHERE is_deleted = 0';
    const [rows] = await db.execute(query);
    return rows;
  }

  // Fungsi untuk menampilkan kategori dengan pagination dan search
  static async getKategoriFilter({ search, limit, offset }) {
    let query = `
      SELECT kategori_id, nama_kategori 
      FROM kategori
      WHERE is_deleted = 0
    `;
    let conditions = [];
    if (search) {
      conditions.push(`nama_kategori LIKE ?`);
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

  // Menghitung jumlah kategori (untuk pagination)
  static async countKategori({ search }) {
    let query = 'SELECT COUNT(*) AS total FROM kategori WHERE is_deleted = 0';
    let conditions = [];
    if (search) {
      conditions.push(`nama_kategori LIKE ?`);
    }
    if (conditions.length > 0) {
      query += ' AND ' + conditions.join(' AND ');
    }
    const [rows] = await db.execute(query, search ? [`%${search}%`] : []);
    return rows[0].total;
  }

  // Fungsi update kategori (hanya update nama_kategori)
  static async update(kategori_id, nama_kategori) {
    const query = `
      UPDATE kategori
      SET nama_kategori = ?
      WHERE kategori_id = ? AND is_deleted = 0
    `;
    await db.execute(query, [nama_kategori, kategori_id]);
    return { kategori_id, nama_kategori };
  }

  // Fungsi soft delete kategori (set is_deleted = 1)
  static async softDelete(kategori_id) {
    const query = `
      UPDATE kategori
      SET is_deleted = 1
      WHERE kategori_id = ?
    `;
    await db.execute(query, [kategori_id]);
    return { kategori_id, deleted: true };
  }
}

module.exports = Kategori;
