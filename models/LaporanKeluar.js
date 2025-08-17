// models/LaporanKeluar.js
const db = require('../config/db');

class LaporanKeluar {
  // Fungsi untuk mengambil data laporan transaksi keluar sesuai dengan filter dan periode
  static async getAllLaporanKeluar({ limit, offset, search = "", startDate, endDate }) {
    let query = `
      SELECT 
        pk.id_keluar,
        DATE_FORMAT(pk.tanggal_keluar, '%d/%m/%Y') AS tanggal_keluar,
        dpk.exp_id,
        dpk.produk_id,
        p.nama_produk,
        s.nama_satuan,
        dpk.jumlah_keluar,
        DATE_FORMAT(eb.tanggal_expired, '%d/%m/%Y') AS tanggal_expired,
        jk.jenis_keluar,
        k.nama_karyawan
      FROM produkkeluar pk
      JOIN karyawan k ON pk.karyawan_id = k.karyawan_id
      JOIN jeniskeluar jk ON pk.id_jeniskeluar = jk.id_jeniskeluar
      JOIN detailprodukkeluar dpk ON pk.id_keluar = dpk.id_keluar
      JOIN produk p ON dpk.produk_id = p.produk_id
      LEFT JOIN satuan s ON p.satuan_id = s.satuan_id
      LEFT JOIN expiredbatch eb ON dpk.exp_id = eb.exp_id
      WHERE pk.tanggal_keluar BETWEEN ? AND ?
        AND (
          pk.id_keluar LIKE ? OR 
          k.nama_karyawan LIKE ? OR 
          p.nama_produk LIKE ? OR
          jk.jenis_keluar LIKE ?
        )
      GROUP BY pk.id_keluar, dpk.exp_id, dpk.produk_id
      ORDER BY pk.tanggal_keluar ASC, pk.id_keluar ASC
    `;
    
    const countQuery = `
      SELECT COUNT(*) AS total
      FROM (
        SELECT DISTINCT pk.id_keluar, dpk.exp_id, dpk.produk_id
        FROM produkkeluar pk
        JOIN karyawan k ON pk.karyawan_id = k.karyawan_id
        JOIN jeniskeluar jk ON pk.id_jeniskeluar = jk.id_jeniskeluar
        JOIN detailprodukkeluar dpk ON pk.id_keluar = dpk.id_keluar
        JOIN produk p ON dpk.produk_id = p.produk_id
        WHERE pk.tanggal_keluar BETWEEN ? AND ?
          AND (
            pk.id_keluar LIKE ? OR 
            k.nama_karyawan LIKE ? OR 
            p.nama_produk LIKE ? OR
            jk.jenis_keluar LIKE ?
          )
      ) AS subquery
    `;
    
    const params = [
      startDate,
      endDate,
      `%${search}%`,
      `%${search}%`,
      `%${search}%`,
      `%${search}%`
    ];
    
    // Menghitung total data dulu untuk acuan pagination
    const [countRows] = await db.execute(countQuery, params);
    const totalCount = countRows[0].total;
    
    // Jika limit bukan "all", tambahkan LIMIT dan OFFSET
    if (limit !== "all") {
      query += " LIMIT ? OFFSET ?";
      params.push(parseInt(limit));
      params.push(parseInt(offset));
    }
    
    const [rows] = await db.execute(query, params);
    
    return {
      rows,
      totalCount
    };
  }

  // Fungsi untuk menghitung total baris laporan keluar (untuk pagination)
  static async countLaporanKeluar({ search = "", startDate, endDate }) {
    const query = `
      SELECT COUNT(*) AS total
      FROM (
        SELECT DISTINCT pk.id_keluar, dpk.exp_id, dpk.produk_id
        FROM produkkeluar pk
        JOIN karyawan k ON pk.karyawan_id = k.karyawan_id
        JOIN jeniskeluar jk ON pk.id_jeniskeluar = jk.id_jeniskeluar
        JOIN detailprodukkeluar dpk ON pk.id_keluar = dpk.id_keluar
        JOIN produk p ON dpk.produk_id = p.produk_id
        WHERE pk.tanggal_keluar BETWEEN ? AND ?
          AND (
            pk.id_keluar LIKE ? OR
            k.nama_karyawan LIKE ? OR
            p.nama_produk LIKE ? OR 
            jk.jenis_keluar LIKE ?
          )
      ) AS subquery
    `;
    const params = [
      startDate,
      endDate,
      `%${search}%`,
      `%${search}%`,
      `%${search}%`,
      `%${search}%`
    ];
    const [rows] = await db.execute(query, params);
    return rows[0].total;
  }

  // Fungsi untuk menghitung total jumlah keluar dalam periode (aggregate)
  static async getAggregateTotals({ search = "", startDate, endDate }) {
    const query = `
      SELECT 
        IFNULL(SUM(dpk.jumlah_keluar), 0) AS total_jumlah_keluar,
        COUNT(DISTINCT pk.id_keluar) AS total_transaksi
      FROM produkkeluar pk
      JOIN karyawan k ON pk.karyawan_id = k.karyawan_id
      JOIN jeniskeluar jk ON pk.id_jeniskeluar = jk.id_jeniskeluar
      JOIN detailprodukkeluar dpk ON pk.id_keluar = dpk.id_keluar
      JOIN produk p ON dpk.produk_id = p.produk_id
      WHERE pk.tanggal_keluar BETWEEN ? AND ?
        AND (
          pk.id_keluar LIKE ? OR 
          k.nama_karyawan LIKE ? OR 
          p.nama_produk LIKE ? OR 
          jk.jenis_keluar LIKE ?
        )
    `;
    const params = [
      startDate,
      endDate,
      `%${search}%`,
      `%${search}%`,
      `%${search}%`,
      `%${search}%`
    ];
    const [rows] = await db.execute(query, params);
    return rows[0];
  }
}

module.exports = LaporanKeluar;