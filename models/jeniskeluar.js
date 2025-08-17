const db = require('../config/db');

class JenisKeluar {
  // Fungsi untuk mendapatkan jenis_keluar_id berikutnya
  static async getNextJenisKeluarId() {
    const [rows] = await db.execute('SELECT MAX(CAST(SUBSTRING(id_jeniskeluar, 3) AS UNSIGNED)) AS max_id FROM jeniskeluar');
    const nextId = rows[0].max_id + 1 || 1;
    return `JK${String(nextId).padStart(3, '0')}`;
  }

  // Fungsi untuk menambahkan jenis keluar dengan id_jeniskeluar yang diberikan
  static async create(id_jeniskeluar, jenis_keluar, fefo) {
    const query = 'INSERT INTO jeniskeluar (id_jeniskeluar, jenis_keluar, fefo) VALUES (?, ?, ?)';
    await db.execute(query, [id_jeniskeluar, jenis_keluar, fefo]);
    return { id_jeniskeluar, jenis_keluar, fefo };
  }

  // Fungsi untuk menampilkan jenis keluar dengan filter, limit, dan search (hanya yang belum dihapus)
  static async getJenisKeluarFilter({ search, limit, offset }) {
    let query = 'SELECT id_jeniskeluar, jenis_keluar, fefo FROM jeniskeluar WHERE is_deleted = 0';
    let conditions = [];
    if (search) {
      conditions.push(`jenis_keluar LIKE ?`);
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

  // Fungsi untuk menghitung jumlah total jenis keluar (hanya yang belum dihapus)
  static async countJenisKeluar({ search }) {
    let query = 'SELECT COUNT(*) AS total FROM jeniskeluar WHERE is_deleted = 0';
    let conditions = [];
    if (search) {
      conditions.push(`jenis_keluar LIKE ?`);
    }
    if (conditions.length > 0) {
      query += ' AND ' + conditions.join(' AND ');
    }
    const [rows] = await db.execute(query, search ? [`%${search}%`] : []);
    return rows[0].total;
  }

  // Fungsi untuk mendapatkan jenis keluar untuk dropdown (hanya yang belum dihapus)
  static async getJenisKeluarDropdown() {
    const query = 'SELECT * FROM jeniskeluar WHERE is_deleted = 0';
    const [rows] = await db.execute(query);
    return rows;
  }

  // Fungsi untuk update jenis keluar (hanya update jenis_keluar dan fefo, jika record belum dihapus)
  static async update(id_jeniskeluar, jenis_keluar, fefo) {
    const query = `
      UPDATE jeniskeluar
      SET jenis_keluar = ?, fefo = ?
      WHERE id_jeniskeluar = ? AND is_deleted = 0
    `;
    await db.execute(query, [jenis_keluar, fefo, id_jeniskeluar]);
    return { id_jeniskeluar, jenis_keluar, fefo };
  }

  // Fungsi soft delete jenis keluar (set is_deleted = 1)
  static async softDelete(id_jeniskeluar) {
    const query = `
      UPDATE jeniskeluar
      SET is_deleted = 1
      WHERE id_jeniskeluar = ?
    `;
    await db.execute(query, [id_jeniskeluar]);
    return { id_jeniskeluar, deleted: true };
  }
}

module.exports = JenisKeluar;
