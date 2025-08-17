// models/DetailProdukKeluar.js
const db = require('../config/db');

class DetailProdukKeluar {
  // Fungsi untuk mendapatkan ID Detail Keluar berikutnya, misalnya "DK001", "DK002", dst.
  static async getNextIdDetailKeluar() {
    const [rows] = await db.execute(
      'SELECT MAX(CAST(SUBSTRING(id_detailkeluar, 3) AS UNSIGNED)) AS max_id FROM detailprodukkeluar'
    );
    const nextId = rows[0].max_id + 1 || 1;
    return `DK${String(nextId).padStart(3, '0')}`;
  }

  // Fungsi untuk membuat record detail transaksi produk keluar
  static async createDetailProdukKeluar(id_detailkeluar, id_keluar, produk_id, exp_id, jumlah_keluar) {
    const query = 'INSERT INTO detailprodukkeluar (id_detailkeluar, id_keluar, produk_id, exp_id, jumlah_keluar) VALUES (?, ?, ?, ?, ?)';
    await db.execute(query, [id_detailkeluar, id_keluar, produk_id, exp_id, jumlah_keluar]);
    return { id_detailkeluar, id_keluar, produk_id, exp_id, jumlah_keluar };
  }
}

module.exports = DetailProdukKeluar;
