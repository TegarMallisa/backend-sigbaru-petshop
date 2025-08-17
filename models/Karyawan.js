const db = require('../config/db');

class Karyawan {
  // Fungsi untuk mendapatkan semua karyawan tanpa filter
  static async getAllKaryawan() {
    const query = 'SELECT karyawan_id, nama_karyawan, jabatan, no_handphone, alamat, status_karyawan FROM karyawan WHERE status_karyawan = "Aktif"';
    const [rows] = await db.execute(query);
    return rows;
  }

  // Fungsi untuk mendapatkan karyawan_id berikutnya
  static async getNextKaryawanId() {
    const [rows] = await db.execute('SELECT MAX(CAST(SUBSTRING(karyawan_id, 3) AS UNSIGNED)) AS max_id FROM karyawan');
    const nextId = rows[0].max_id + 1 || 1;
    return `KR${String(nextId).padStart(3, '0')}`;
  }

  // Fungsi untuk menambahkan karyawan
  static async create(karyawan_id, nama_karyawan, jabatan, no_handphone, alamat, status_karyawan) {
    const query = 'INSERT INTO karyawan (karyawan_id, nama_karyawan, jabatan, no_handphone, alamat, status_karyawan) VALUES (?, ?, ?, ?, ?, ?)';
    await db.execute(query, [karyawan_id, nama_karyawan, jabatan, no_handphone, alamat, status_karyawan]);
    return { karyawan_id, nama_karyawan, jabatan, no_handphone, alamat, status_karyawan };
  }

  // Fungsi untuk menampilkan karyawan dengan filter, limit, dan search (pencarian berdasarkan nama_karyawan atau jabatan)
  static async getKaryawanFilter({ search, status_karyawan, limit, offset }) {
    let query = 'SELECT karyawan_id, nama_karyawan, jabatan, no_handphone, alamat, status_karyawan FROM karyawan';
    let conditions = [];

    if (search) {
      // Pencarian pada nama_karyawan atau jabatan
      conditions.push('(nama_karyawan LIKE ? OR jabatan LIKE ?)');
    }

    if (status_karyawan) {
      conditions.push(`status_karyawan = ?`);
    }

    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }

    query += ' LIMIT ? OFFSET ?';

    const params = [];
    if (search) {
      params.push(`%${search}%`, `%${search}%`);
    }
    if (status_karyawan) {
      params.push(status_karyawan);
    }
    params.push(limit, offset);

    const [rows] = await db.execute(query, params);
    return rows;
  }

  // Fungsi untuk menghitung jumlah total karyawan (pencarian pada nama_karyawan atau jabatan)
  static async countKaryawan({ search, status_karyawan }) {
    let query = 'SELECT COUNT(*) AS total FROM karyawan';
    let conditions = [];

    if (search) {
      conditions.push('(nama_karyawan LIKE ? OR jabatan LIKE ?)');
    }

    if (status_karyawan) {
      conditions.push(`status_karyawan = ?`);
    }

    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }

    const params = [];
    if (search) {
      params.push(`%${search}%`, `%${search}%`);
    }
    if (status_karyawan) {
      params.push(status_karyawan);
    }

    const [rows] = await db.execute(query, params);
    return rows[0].total;
  }

  // Fungsi untuk update karyawan (hanya jika status_karyawan adalah 'Aktif')
  static async update(karyawan_id, { nama_karyawan, jabatan, no_handphone, alamat }) {
    const query = `
      UPDATE karyawan
      SET nama_karyawan = ?, jabatan = ?, no_handphone = ?, alamat = ?
      WHERE karyawan_id = ? AND status_karyawan = 'Aktif'
    `;
    await db.execute(query, [nama_karyawan, jabatan, no_handphone, alamat, karyawan_id]);
    return { karyawan_id, nama_karyawan, jabatan, no_handphone, alamat };
  }

  // Fungsi soft delete karyawan (ubah status_karyawan menjadi 'Nonaktif')
  static async softDelete(karyawan_id) {
    const query = `
      UPDATE karyawan
      SET status_karyawan = 'Nonaktif'
      WHERE karyawan_id = ?
    `;
    await db.execute(query, [karyawan_id]);
    return { karyawan_id, status_karyawan: 'Nonaktif' };
  }
}

module.exports = Karyawan;
