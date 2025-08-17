const db = require('../config/db');

class TransaksiKeluar {
  // Mendapatkan ID Keluar berikutnya, misalnya "TK001", "TK002", dst.
  static async getNextIdKeluar() {
    const [rows] = await db.execute(
      'SELECT MAX(CAST(SUBSTRING(id_keluar, 3) AS UNSIGNED)) AS max_id FROM produkkeluar'
    );
    const nextId = (rows[0].max_id || 0) + 1;
    return `TK${String(nextId).padStart(3, '0')}`;
  }

  // Fungsi untuk menyimpan header transaksi produk keluar
  static async createTransaksiKeluar(id_keluar, tanggal_keluar, karyawan_id, id_jeniskeluar) {
    const query = 'INSERT INTO produkkeluar (id_keluar, tanggal_keluar, karyawan_id, id_jeniskeluar) VALUES (?, ?, ?, ?)';
    await db.execute(query, [id_keluar, tanggal_keluar, karyawan_id, id_jeniskeluar]);
    return { id_keluar, tanggal_keluar, karyawan_id, id_jeniskeluar };
  }

  static async getAllTransaksiKeluar({ limit, offset, search, startDate, endDate, sortBy = 'pk.id_keluar', sortOrder = 'ASC' }) {
    try {
      // Validasi column sorting untuk mencegah SQL injection
      const allowedSortColumns = {
        'id_keluar': 'pk.id_keluar',
        'tanggal_keluar': 'pk.tanggal_keluar',
        'nama_karyawan': 'k.nama_karyawan',
        'jenis_keluar': 'jk.jenis_keluar',
        'total_produk_keluar': 'total_produk_keluar'
      };

      // Validasi sortOrder
      const order = (sortOrder && sortOrder.toUpperCase() === 'DESC') ? 'DESC' : 'ASC';
      
      // Gunakan kolom default jika kolom yang diminta tidak valid
      const sortColumn = allowedSortColumns[sortBy] || 'pk.id_keluar';

      let query = `
        SELECT 
           pk.id_keluar,
           DATE_FORMAT(pk.tanggal_keluar, '%d/%m/%Y') AS tanggal_keluar,
           k.nama_karyawan,
           jk.jenis_keluar,
           COUNT(dpk.produk_id) AS total_produk_keluar
        FROM produkkeluar pk
        JOIN karyawan k ON pk.karyawan_id = k.karyawan_id
        JOIN jeniskeluar jk ON pk.id_jeniskeluar = jk.id_jeniskeluar
        LEFT JOIN detailprodukkeluar dpk ON pk.id_keluar = dpk.id_keluar
        WHERE ( pk.id_keluar LIKE ? OR k.nama_karyawan LIKE ? OR jk.jenis_keluar LIKE ? )
      `;
      
      const params = [
        `%${search || ''}%`,
        `%${search || ''}%`,
        `%${search || ''}%`
      ];

      // Jika startDate dan/atau endDate disediakan, tambahkan filter tanggal
      if(startDate) {
        if(endDate) {
          query += " AND pk.tanggal_keluar BETWEEN ? AND ?";
          params.push(startDate, endDate);
        } else {
          query += " AND pk.tanggal_keluar = ?";
          params.push(startDate);
        }
      }

      query += " GROUP BY pk.id_keluar";
      
      // Tambahkan sorting
      query += ` ORDER BY ${sortColumn} ${order}`;
      
      // PERBAIKAN: Tambahkan LIMIT dan OFFSET langsung ke query string (bukan sebagai parameter)
      if (limit !== undefined && limit !== null && limit !== 'all') {
        const numericLimit = parseInt(limit);
        const numericOffset = parseInt(offset) || 0;
        
        // Validasi bahwa limit dan offset adalah angka yang valid
        if (!isNaN(numericLimit) && numericLimit > 0 && !isNaN(numericOffset) && numericOffset >= 0) {
          query += ` LIMIT ${numericLimit} OFFSET ${numericOffset}`;
        }
      }

      console.log('Query:', query);
      console.log('Params:', params);

      const [rows] = await db.execute(query, params);
      return rows;
    } catch (error) {
      console.error('Error in getAllTransaksiKeluar:', error);
      throw error;
    }
  }

  // Fungsi untuk menghitung total baris transaksi produk keluar yang sesuai dengan filter
  static async countTransaksiKeluar(search, startDate, endDate) {
    try {
      let query = `
        SELECT COUNT(DISTINCT pk.id_keluar) AS total
        FROM produkkeluar pk
        JOIN karyawan k ON pk.karyawan_id = k.karyawan_id
        JOIN jeniskeluar jk ON pk.id_jeniskeluar = jk.id_jeniskeluar
        WHERE ( pk.id_keluar LIKE ? OR k.nama_karyawan LIKE ? OR jk.jenis_keluar LIKE ? )
      `;
      
      const params = [
        `%${search || ''}%`,
        `%${search || ''}%`,
        `%${search || ''}%`
      ];
      
      if(startDate) {
        if(endDate) {
          query += " AND pk.tanggal_keluar BETWEEN ? AND ?";
          params.push(startDate, endDate);
        } else {
          query += " AND pk.tanggal_keluar = ?";
          params.push(startDate);
        }
      }
      
      const [rows] = await db.execute(query, params);
      return rows[0].total;
    } catch (error) {
      console.error('Error counting transaksi keluar:', error);
      throw error;
    }
  }

  // Fungsi untuk mengambil detail transaksi keluar berdasarkan id_keluar
  static async getDetailTransaksiKeluar(id_keluar, { limit = 10, offset = 0, search = '' } = {}) {
    try {
      // First, get the header information
      const headerQuery = `
        SELECT 
           DATE_FORMAT(pk.tanggal_keluar, '%d/%m/%Y') AS tanggal_keluar,
           pk.id_keluar,
           k.nama_karyawan,
           jk.jenis_keluar,
           (SELECT COUNT(*) FROM detailprodukkeluar WHERE id_keluar = pk.id_keluar) AS total_produk_keluar
        FROM produkkeluar pk
        JOIN karyawan k ON pk.karyawan_id = k.karyawan_id
        JOIN jeniskeluar jk ON pk.id_jeniskeluar = jk.id_jeniskeluar
        WHERE pk.id_keluar = ?
      `;
      
      const [headerRows] = await db.execute(headerQuery, [id_keluar]);
      if (headerRows.length === 0) return null;
      
      const header = {
        tanggal_keluar: headerRows[0].tanggal_keluar,
        id_keluar: headerRows[0].id_keluar,
        nama_karyawan: headerRows[0].nama_karyawan,
        jenis_keluar: headerRows[0].jenis_keluar,
        total_produk_keluar: headerRows[0].total_produk_keluar
      };
      
      // Now get the details with pagination and search
      let detailsQuery = `
        SELECT 
           dpk.id_detailkeluar,
           dpk.exp_id,
           dpk.produk_id,
           p.nama_produk,
           s.nama_satuan,
           dpk.jumlah_keluar,
           DATE_FORMAT(eb.tanggal_expired, '%d/%m/%Y') AS tanggalexpired
        FROM detailprodukkeluar dpk
        JOIN produk p ON dpk.produk_id = p.produk_id
        LEFT JOIN satuan s ON p.satuan_id = s.satuan_id
        LEFT JOIN expiredbatch eb ON dpk.exp_id = eb.exp_id
        WHERE dpk.id_keluar = ?
          AND (
            dpk.produk_id LIKE ? OR 
            p.nama_produk LIKE ? OR 
            dpk.exp_id LIKE ?
          )
      `;

      const detailParams = [
        id_keluar, 
        `%${search}%`, 
        `%${search}%`, 
        `%${search}%`
      ];

      // PERBAIKAN: Tambahkan LIMIT dan OFFSET langsung ke query string
      if (limit !== 'all') {
        const numericLimit = parseInt(limit);
        const numericOffset = parseInt(offset) || 0;
        
        if (!isNaN(numericLimit) && numericLimit > 0 && !isNaN(numericOffset) && numericOffset >= 0) {
          detailsQuery += ` LIMIT ${numericLimit} OFFSET ${numericOffset}`;
        }
      }
      
      const [detailsRows] = await db.execute(detailsQuery, detailParams);
      
      // Count total filtered rows for pagination
      const countQuery = `
        SELECT COUNT(*) AS total
        FROM detailprodukkeluar dpk
        JOIN produk p ON dpk.produk_id = p.produk_id
        LEFT JOIN expiredbatch eb ON dpk.exp_id = eb.exp_id
        WHERE dpk.id_keluar = ?
          AND (
            dpk.produk_id LIKE ? OR 
            p.nama_produk LIKE ? OR 
            dpk.exp_id LIKE ?
          )
      `;
      
      const [countRows] = await db.execute(
        countQuery, 
        [
          id_keluar, 
          `%${search}%`, 
          `%${search}%`, 
          `%${search}%`
        ]
      );
      
      const totalFilteredItems = countRows[0].total;
      const totalPages = limit === 'all' ? 1 : Math.ceil(totalFilteredItems / parseInt(limit));
      
      return {
        ...header,
        details: detailsRows,
        pagination: {
          total: totalFilteredItems,
          totalPages,
          perPage: limit === 'all' ? totalFilteredItems : Number(limit)
        }
      };
    } catch (error) {
      console.error('Error in getDetailTransaksiKeluar:', error);
      throw error;
    }
  }
}

module.exports = TransaksiKeluar;