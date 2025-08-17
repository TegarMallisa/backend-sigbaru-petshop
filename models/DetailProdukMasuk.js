const db = require('../config/db');

class DetailProdukMasuk {
    // Fungsi untuk menambahkan banyak detail produk masuk dalam satu transaksi
    static async createDetailProdukMasuk(id_masuk, produk_id, jumlah_masuk, harga_beli, sub_total) {
      const id_detailmasuk = await this.getNextIdDetailMasuk(); // Mendapatkan ID detail masuk berikutnya
      const query = 'INSERT INTO detailprodukmasuk (id_detailmasuk, id_masuk, produk_id, jumlah_masuk, harga_beli, sub_total) VALUES (?, ?, ?, ?, ?, ?)';
      await db.execute(query, [id_detailmasuk, id_masuk, produk_id, jumlah_masuk, harga_beli, sub_total]);
      return { id_detailmasuk, id_masuk, produk_id, jumlah_masuk, harga_beli, sub_total };
    }
  
    static async getNextIdDetailMasuk() {
      const [rows] = await db.execute('SELECT MAX(CAST(SUBSTRING(id_detailmasuk, 3) AS UNSIGNED)) AS max_id FROM detailprodukmasuk');
      const nextId = rows[0].max_id + 1 || 1;
      return `DM${String(nextId).padStart(3, '0')}`;
    }
  }
  

module.exports = DetailProdukMasuk;
