const db = require('../config/db');

class Supplier {
  // Fungsi untuk mendapatkan supplier_id berikutnya
  static async getNextSupplierId() {
    const [rows] = await db.execute('SELECT MAX(CAST(SUBSTRING(supplier_id, 3) AS UNSIGNED)) AS max_id FROM supplier');
    const nextId = rows[0].max_id + 1 || 1;
    return `SP${String(nextId).padStart(2, '0')}`;
  }

  // Fungsi untuk menambahkan supplier
  static async create(supplier_id, nama_supplier, alamat_supplier, telepon_supplier, status) {
    const query = 'INSERT INTO supplier (supplier_id, nama_supplier, alamat_supplier, telepon_supplier, status) VALUES (?, ?, ?, ?, ?)';
    await db.execute(query, [supplier_id, nama_supplier, alamat_supplier, telepon_supplier, status]);

    return { supplier_id, nama_supplier, alamat_supplier, telepon_supplier, status };
  }

  // Fungsi untuk menampilkan supplier dengan filter, limit, dan search
  static async getSupplierFilter({ search, status, limit, offset }) {
    let query = 'SELECT supplier_id, nama_supplier, alamat_supplier, telepon_supplier, status FROM supplier';
    let conditions = [];

    // Filter berdasarkan nama_supplier
    if (search) {
      conditions.push(`nama_supplier LIKE ?`);
    }

    // Filter berdasarkan status
    if (status) {
      conditions.push(`status = ?`);
    }

    // Jika ada filter, tambahkan ke query
    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }

    // Menambahkan pagination
    query += ' LIMIT ? OFFSET ?';

    // Menyiapkan parameter untuk query
    const params = [];
    if (search) {
      params.push(`%${search}%`);
    }
    if (status) {
      params.push(status);
    }
    params.push(limit, offset);

    // Menjalankan query
    const [rows] = await db.execute(query, params);
    return rows;
  }

  // Fungsi untuk menghitung jumlah total supplier
  static async countSupplier({ search, status }) {
    let query = 'SELECT COUNT(*) AS total FROM supplier';
    let conditions = [];

    // Filter berdasarkan nama_supplier
    if (search) {
      conditions.push(`nama_supplier LIKE ?`);
    }

    // Filter berdasarkan status
    if (status) {
      conditions.push(`status = ?`);
    }

    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }

    const [rows] = await db.execute(query, [
      ...(search ? [`%${search}%`] : []),
      ...(status ? [status] : [])
    ]);

    return rows[0].total;
  }

  // Fungsi untuk menampilkan semua supplier tanpa filter
  static async getAllSupplier() {
    const query = 'SELECT supplier_id, nama_supplier, alamat_supplier, telepon_supplier, status FROM supplier WHERE status = "Aktif"';
    const [rows] = await db.execute(query);
    return rows;
  }

  // Fungsi untuk update supplier (misalnya update nama_supplier, alamat_supplier, dan telepon_supplier)
  // Hanya data dengan status 'Aktif' yang akan diupdate
  static async update(supplier_id, { nama_supplier, alamat_supplier, telepon_supplier }) {
    const query = `
      UPDATE supplier
      SET nama_supplier = ?, alamat_supplier = ?, telepon_supplier = ?
      WHERE supplier_id = ? AND status = 'Aktif'
    `;
    await db.execute(query, [nama_supplier, alamat_supplier, telepon_supplier, supplier_id]);
    return { supplier_id, nama_supplier, alamat_supplier, telepon_supplier };
  }

  // Fungsi soft delete supplier: ubah status dari 'Aktif' menjadi 'Nonaktif'
  static async softDelete(supplier_id) {
    const query = `
      UPDATE supplier
      SET status = 'Nonaktif'
      WHERE supplier_id = ?
    `;
    await db.execute(query, [supplier_id]);
    return { supplier_id, status: 'Nonaktif' };
  }
}

module.exports = Supplier;
