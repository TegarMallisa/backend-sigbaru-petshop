// models/LaporanStok.js
const db = require('../config/db');

class LaporanStok {
  static async getLaporanStok({ limit, offset, search = "", startDate, endDate }) {
    // Tentukan apakah kita perlu membatasi hasil
    const useLimit = limit !== "all";
    const limitValue = useLimit ? parseInt(limit) : null;
    const offsetValue = parseInt(offset);

    const query = `
      SELECT 
        p.produk_id,
        p.nama_produk,
        s.nama_satuan,
        (
          COALESCE(
            (SELECT SUM(dpm.jumlah_masuk)
             FROM DetailProdukMasuk dpm 
             JOIN ProdukMasuk pm ON dpm.id_masuk = pm.id_masuk 
             WHERE dpm.produk_id = p.produk_id AND pm.tanggal_masuk < ?), 0)
          -
          COALESCE(
            (SELECT SUM(dpk.jumlah_keluar)
             FROM DetailProdukKeluar dpk 
             JOIN ProdukKeluar pk ON dpk.id_keluar = pk.id_keluar 
             WHERE dpk.produk_id = p.produk_id AND pk.tanggal_keluar < ?), 0)
        ) AS stok_awal,
        COALESCE(
          (SELECT SUM(dpm.jumlah_masuk)
           FROM DetailProdukMasuk dpm 
           JOIN ProdukMasuk pm ON dpm.id_masuk = pm.id_masuk 
           WHERE dpm.produk_id = p.produk_id AND pm.tanggal_masuk BETWEEN ? AND ?), 0
        ) AS jumlah_masuk,
        COALESCE(
          (SELECT SUM(dpk.jumlah_keluar)
           FROM DetailProdukKeluar dpk 
           JOIN ProdukKeluar pk ON dpk.id_keluar = pk.id_keluar 
           WHERE dpk.produk_id = p.produk_id AND pk.tanggal_keluar BETWEEN ? AND ?), 0
        ) AS jumlah_keluar,
        (
          (
            COALESCE(
              (SELECT SUM(dpm.jumlah_masuk)
               FROM DetailProdukMasuk dpm 
               JOIN ProdukMasuk pm ON dpm.id_masuk = pm.id_masuk 
               WHERE dpm.produk_id = p.produk_id AND pm.tanggal_masuk < ?), 0)
            -
            COALESCE(
              (SELECT SUM(dpk.jumlah_keluar)
               FROM DetailProdukKeluar dpk 
               JOIN ProdukKeluar pk ON dpk.id_keluar = pk.id_keluar 
               WHERE dpk.produk_id = p.produk_id AND pk.tanggal_keluar < ?), 0)
          )
          +
          COALESCE(
            (SELECT SUM(dpm.jumlah_masuk)
             FROM DetailProdukMasuk dpm 
             JOIN ProdukMasuk pm ON dpm.id_masuk = pm.id_masuk 
             WHERE dpm.produk_id = p.produk_id AND pm.tanggal_masuk BETWEEN ? AND ?), 0
          )
          -
          COALESCE(
            (SELECT SUM(dpk.jumlah_keluar)
             FROM DetailProdukKeluar dpk 
             JOIN ProdukKeluar pk ON dpk.id_keluar = pk.id_keluar 
             WHERE dpk.produk_id = p.produk_id AND pk.tanggal_keluar BETWEEN ? AND ?), 0
          )
        ) AS stok_akhir
      FROM Produk p
      JOIN Satuan s ON p.satuan_id = s.satuan_id
      WHERE (p.produk_id LIKE ? OR p.nama_produk LIKE ?)
      AND p.is_deleted = 0
      ORDER BY p.produk_id ASC
      ${useLimit ? 'LIMIT ? OFFSET ?' : ''}
    `;
    const searchParam = `%${search}%`;
    
    let params = [
      startDate, startDate,
      startDate, endDate,
      startDate, endDate,
      startDate, startDate,
      startDate, endDate,
      startDate, endDate,
      searchParam, searchParam
    ];
    
    // Tambahkan parameter limit dan offset hanya jika useLimit adalah true
    if (useLimit) {
      params.push(limitValue, offsetValue);
    }
    
    const [rows] = await db.execute(query, params);
    return rows;
  }

  static async countLaporanStok({ search = "" }) {
    let query = `
      SELECT COUNT(*) AS total 
      FROM Produk p 
      WHERE (p.produk_id LIKE ? OR p.nama_produk LIKE ?)
      AND p.is_deleted = 0
    `;
    const searchParam = `%${search}%`;
    const [rows] = await db.execute(query, [searchParam, searchParam]);
    return rows[0].total;
  }
}

module.exports = LaporanStok;