// File: models/StockOpname.js
const db = require("../config/db");

class StockOpname {
  static async getNextOpnameId() {
    const [rows] = await db.execute(
      `SELECT MAX(CAST(SUBSTRING(opname_id, 3) AS UNSIGNED)) AS max_id FROM stockopname`
    );
    const nextId = (rows[0].max_id || 0) + 1;
    return `OP${String(nextId).padStart(3, "0")}`;
  }
  
  static async createStockOpname({
    opname_id,
    tanggal_opname,
    karyawan_id,
    produk_id,
    stok_fisik,
    stok_sistem,
    selisih,
    keterangan,
  }) {
    const query = `
      INSERT INTO stockopname 
      (opname_id, tanggal_opname, karyawan_id, produk_id, stok_fisik, stok_sistem, selisih, keterangan)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;
    await db.execute(query, [
      opname_id,
      tanggal_opname,
      karyawan_id,
      produk_id,
      stok_fisik,
      stok_sistem,
      selisih,
      keterangan,
    ]);
    return {
      opname_id,
      tanggal_opname,
      produk_id,
      stok_fisik,
      stok_sistem,
      selisih,
      keterangan,
    };
  }

  // Fungsi untuk mengambil semua data stock opname dengan join ke Karyawan dan Produk, filter dan pagination
  static async getAllStockOpname({ limit, offset, search = "", startDate, endDate }) {
    let query = `
      SELECT 
        so.opname_id,
        DATE_FORMAT(so.tanggal_opname, '%d/%m/%Y') AS tanggal_opname,
        k.nama_karyawan,
        p.nama_produk,
        so.stok_fisik,
        so.stok_sistem,
        so.selisih,
        so.keterangan
      FROM stockopname so
      JOIN karyawan k ON so.karyawan_id = k.karyawan_id
      JOIN produk p ON so.produk_id = p.produk_id
      WHERE (so.opname_id LIKE ? OR k.nama_karyawan LIKE ? OR p.nama_produk LIKE ?)
    `;
    const params = [
      `%${search}%`,
      `%${search}%`,
      `%${search}%`
    ];
    if (startDate) {
      if (endDate) {
        query += " AND so.tanggal_opname BETWEEN ? AND ?";
        params.push(startDate, endDate);
      } else {
        query += " AND so.tanggal_opname = ?";
        params.push(startDate);
      }
    }
    query += " ORDER BY so.tanggal_opname DESC";
    
    // Hanya tambahkan LIMIT jika bukan "all"
    if (limit !== 'all') {
      query += " LIMIT ? OFFSET ?";
      params.push(parseInt(limit), parseInt(offset));
    }
    
    const [rows] = await db.execute(query, params);
    return rows;
  }

  // Fungsi untuk menghitung total baris data stock opname (untuk pagination)
  static async countStockOpname(search = "", startDate, endDate) {
    let query = `
      SELECT COUNT(*) AS total
      FROM stockopname so
      JOIN karyawan k ON so.karyawan_id = k.karyawan_id
      JOIN produk p ON so.produk_id = p.produk_id
      WHERE (so.opname_id LIKE ? OR k.nama_karyawan LIKE ? OR p.nama_produk LIKE ?)
    `;
    const params = [
      `%${search}%`,
      `%${search}%`,
      `%${search}%`
    ];
    if (startDate) {
      if (endDate) {
        query += " AND so.tanggal_opname BETWEEN ? AND ?";
        params.push(startDate, endDate);
      } else {
        query += " AND so.tanggal_opname = ?";
        params.push(startDate);
      }
    }
    const [rows] = await db.execute(query, params);
    return rows[0].total;
  }

  // Fungsi baru: Menghapus data stock opname berdasarkan opname_id
  static async deleteStockOpname(opname_id) {
    const [result] = await db.execute(
      'DELETE FROM stockopname WHERE opname_id = ?',
      [opname_id]
    );
    return result;
  }

  // Fungsi untuk mengambil detail stock opname berdasarkan opname_id
  static async getDetailStockOpname(opname_id) {
    const query = `
      SELECT 
        so.opname_id,
        DATE_FORMAT(so.tanggal_opname, '%Y-%m-%d') AS tanggal_opname,
        so.karyawan_id,
        so.produk_id,
        so.stok_fisik,
        so.stok_sistem,
        so.selisih,
        so.keterangan
      FROM stockopname so
      WHERE so.opname_id = ?
    `;
    const [rows] = await db.execute(query, [opname_id]);
    return rows[0];
  }

   // Fungsi update untuk stock opname
   static async updateStockOpname({
    opname_id,
    tanggal_opname,
    karyawan_id,
    produk_id,
    stok_fisik,
    stok_sistem,
    selisih,
    keterangan,
  }) {
    const query = `
      UPDATE stockopname 
      SET tanggal_opname = ?,
          karyawan_id = ?,
          produk_id = ?,
          stok_fisik = ?,
          stok_sistem = ?,
          selisih = ?,
          keterangan = ?
      WHERE opname_id = ?
    `;
    await db.execute(query, [
      tanggal_opname,
      karyawan_id,
      produk_id,
      stok_fisik,
      stok_sistem,
      selisih,
      keterangan,
      opname_id
    ]);
    return {
      opname_id,
      tanggal_opname,
      karyawan_id,
      produk_id,
      stok_fisik,
      stok_sistem,
      selisih,
      keterangan,
    };
  }
}

module.exports = StockOpname;