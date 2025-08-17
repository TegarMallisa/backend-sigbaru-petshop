// models/LaporanMasuk.js
const db = require('../config/db');

class LaporanMasuk {
  // Fungsi untuk mendapatkan data laporan transaksi masuk sesuai periode dan filter
  static async getAllLaporan({ limit, offset, search, startDate, endDate, sortField = 'tanggal_masuk', sortDirection = 'ASC' }) {
    // Query menggabungkan tabel transaksi masuk, detail, supplier, karyawan, produk, satuan
    // Gunakan DATE_FORMAT untuk menampilkan tanggal dalam format dd/mm/yyyy
    
    // Validasi field untuk sorting (mencegah SQL injection)
    const allowedSortFields = [
      'tanggal_masuk', 'id_masuk', 'produk_id', 'nama_produk', 
      'nama_satuan', 'jumlah_masuk', 'harga_beli', 'sub_total', 
      'nama_supplier', 'penerima'
    ];
    
    const sortDir = sortDirection.toUpperCase() === 'DESC' ? 'DESC' : 'ASC';
    const validSortField = allowedSortFields.includes(sortField) ? sortField : 'tanggal_masuk';
    
    const query = `
      SELECT 
        DATE_FORMAT(pm.tanggal_masuk, '%d/%m/%Y') AS tanggal_masuk,
        pm.id_masuk,
        dpm.produk_id,
        p.nama_produk,
        s.nama_satuan,
        dpm.jumlah_masuk,
        dpm.harga_beli,
        dpm.sub_total,
        sup.nama_supplier,
        k.nama_karyawan AS penerima,
        CONCAT(pm.id_masuk, '-', dpm.produk_id) AS unique_id
      FROM produkmasuk pm
      JOIN supplier sup ON pm.supplier_id = sup.supplier_id
      JOIN karyawan k ON pm.karyawan_id = k.karyawan_id
      JOIN detailprodukmasuk dpm ON pm.id_masuk = dpm.id_masuk
      JOIN produk p ON dpm.produk_id = p.produk_id
      LEFT JOIN satuan s ON p.satuan_id = s.satuan_id
      WHERE pm.tanggal_masuk BETWEEN ? AND ?
        AND (
          pm.id_masuk LIKE ? OR 
          sup.nama_supplier LIKE ? OR 
          k.nama_karyawan LIKE ? OR 
          p.nama_produk LIKE ?
        )
      ORDER BY 
        ${validSortField === 'tanggal_masuk' ? 'pm.tanggal_masuk' : validSortField} ${sortDir},
        pm.id_masuk ASC
      ${limit === 'all' ? '' : 'LIMIT ? OFFSET ?'}
    `;
    
    let params = [
      startDate,
      endDate,
      `%${search}%`,
      `%${search}%`,
      `%${search}%`,
      `%${search}%`,
    ];
    
    if (limit !== 'all') {
      params.push(parseInt(limit), parseInt(offset));
    }
    
    const [rows] = await db.execute(query, params);
    return rows;
  }

  // Fungsi untuk menghitung total baris data laporan (untuk pagination)
  static async countLaporan({ search, startDate, endDate }) {
    const query = `
      SELECT COUNT(*) AS total
      FROM (
        SELECT CONCAT(pm.id_masuk, '-', dpm.produk_id) AS unique_id
        FROM produkmasuk pm
        JOIN supplier sup ON pm.supplier_id = sup.supplier_id
        JOIN karyawan k ON pm.karyawan_id = k.karyawan_id
        JOIN detailprodukmasuk dpm ON pm.id_masuk = dpm.id_masuk
        JOIN produk p ON dpm.produk_id = p.produk_id
        WHERE pm.tanggal_masuk BETWEEN ? AND ?
          AND (
            pm.id_masuk LIKE ? OR 
            sup.nama_supplier LIKE ? OR 
            k.nama_karyawan LIKE ? OR 
            p.nama_produk LIKE ?
          )
      ) AS count_table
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

  // Fungsi untuk menghitung total produk (jumlah_masuk) dan total harga (sum sub_total) dalam periode
  static async getAggregateTotals({ startDate, endDate, search }) {
    const query = `
      SELECT 
        IFNULL(SUM(dpm.jumlah_masuk), 0) AS total_produk,
        IFNULL(SUM(dpm.sub_total), 0) AS total_harga
      FROM produkmasuk pm
      JOIN supplier sup ON pm.supplier_id = sup.supplier_id
      JOIN karyawan k ON pm.karyawan_id = k.karyawan_id
      JOIN detailprodukmasuk dpm ON pm.id_masuk = dpm.id_masuk
      JOIN produk p ON dpm.produk_id = p.produk_id
      WHERE pm.tanggal_masuk BETWEEN ? AND ?
        AND (
          pm.id_masuk LIKE ? OR 
          sup.nama_supplier LIKE ? OR 
          k.nama_karyawan LIKE ? OR 
          p.nama_produk LIKE ?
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

module.exports = LaporanMasuk;