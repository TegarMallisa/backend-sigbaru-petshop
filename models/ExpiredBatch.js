// models/ExpiredBatch.js
const db = require('../config/db');

class ExpiredBatch {
  // Fungsi updateExpiredBatch yang sudah ada untuk transaksi masuk
  static async updateExpiredBatch(produk_id, tanggal_expired, jumlah_masuk) {
    const [rows] = await db.execute(
      'SELECT exp_id, jumlah FROM expiredbatch WHERE produk_id = ? AND tanggal_expired = ?',
      [produk_id, tanggal_expired]
    );
    if (rows.length > 0) {
      const currentQuantity = rows[0].jumlah;
      const newQuantity = currentQuantity + jumlah_masuk;
      const exp_id = rows[0].exp_id;
      await db.execute('UPDATE expiredbatch SET jumlah = ? WHERE exp_id = ?', [newQuantity, exp_id]);
    } else {
      const exp_id = await this.getNextExpId(); 
      await db.execute('INSERT INTO expiredbatch (exp_id, produk_id, jumlah, tanggal_expired) VALUES (?, ?, ?, ?)', [exp_id, produk_id, jumlah_masuk, tanggal_expired]);
    }
  }

  // Fungsi untuk mendapatkan exp_id berikutnya
  static async getNextExpId() {
    const [rows] = await db.execute(
      'SELECT MAX(CAST(SUBSTRING(exp_id, 3) AS UNSIGNED)) AS max_id FROM expiredbatch'
    );
    const nextId = (rows[0].max_id || 0) + 1;
    return `EX${String(nextId).padStart(3, '0')}`;
  }

  // Fungsi untuk mengurangi jumlah stok pada expired batch (digunakan pada transaksi keluar)
  static async decrementExpiredBatch(exp_id, jumlahKeluar) {
    const [rows] = await db.execute('SELECT jumlah FROM expiredbatch WHERE exp_id = ?', [exp_id]);
    if (rows.length > 0) {
      const currentQuantity = rows[0].jumlah;
      if (currentQuantity < jumlahKeluar) {
        throw new Error('Stok tidak mencukupi pada expired batch.');
      }
      const newQuantity = currentQuantity - jumlahKeluar;
      await db.execute('UPDATE expiredbatch SET jumlah = ? WHERE exp_id = ?', [newQuantity, exp_id]);
      return true;
    } else {
      throw new Error('Expired batch tidak ditemukan.');
    }
  }

  static async getExpiredBatchByTransaction(id_masuk) {
    const query = `
      SELECT 
        eb.exp_id, 
        eb.produk_id, 
        p.nama_produk,
        DATE_FORMAT(eb.tanggal_expired, '%d/%m/%Y') AS tanggal_expired,
        dpm.id_detailmasuk
      FROM expiredbatch eb
      JOIN produk p ON eb.produk_id = p.produk_id
      JOIN detailprodukmasuk dpm ON dpm.produk_id = eb.produk_id
      WHERE dpm.id_masuk = ?
      AND DATE(eb.tanggal_expired) IN (
        SELECT MAX(DATE(tanggal_expired))
        FROM expiredbatch
        WHERE produk_id = eb.produk_id
        GROUP BY produk_id
      )
    `;
    
    const [rows] = await db.execute(query, [id_masuk]);
    return rows;
  }
}

module.exports = ExpiredBatch;
