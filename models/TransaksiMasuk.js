// Models/TransaksiMasuk.js
const db = require('../config/db');

class TransaksiMasuk {
  static async getNextIdMasuk() {
    const [rows] = await db.execute('SELECT MAX(CAST(SUBSTRING(id_masuk, 3) AS UNSIGNED)) AS max_id FROM produkmasuk');
    const nextId = rows[0].max_id + 1 || 1;
    return `TM${String(nextId).padStart(3, '0')}`;
  }

  static async createTransaksiMasuk(id_masuk, tanggal_masuk, karyawan_id, supplier_id, total) {
    const query = 'INSERT INTO produkmasuk (id_masuk, tanggal_masuk, karyawan_id, supplier_id, total) VALUES (?, ?, ?, ?, ?)';
    await db.execute(query, [id_masuk, tanggal_masuk, karyawan_id, supplier_id, total]);
    return { id_masuk, tanggal_masuk, karyawan_id, supplier_id, total };
  }

  static async getAllTransaksiMasuk({ limit, offset, search, startDate, endDate, sortBy = 'pm.id_masuk', sortOrder = 'ASC' }) {
    try {
      // Validasi column sorting untuk mencegah SQL injection
      const allowedSortColumns = {
        'id_masuk': 'pm.id_masuk',
        'tanggal_masuk': 'pm.tanggal_masuk',
        'nama_supplier': 's.nama_supplier',
        'penerima': 'k.nama_karyawan',
        'total': 'pm.total',
        'jumlah_produk': 'jumlah_produk'
      };

      // Validasi sortOrder
      const order = (sortOrder && sortOrder.toUpperCase() === 'DESC') ? 'DESC' : 'ASC';
      
      // Gunakan kolom default jika kolom yang diminta tidak valid
      const sortColumn = allowedSortColumns[sortBy] || 'pm.id_masuk';

      let query = `
        SELECT 
          pm.id_masuk,
          DATE_FORMAT(pm.tanggal_masuk, '%d/%m/%Y') AS tanggal_masuk,
          s.nama_supplier,
          k.nama_karyawan AS penerima,
          pm.total,
          COUNT(dpm.produk_id) AS jumlah_produk
        FROM produkmasuk pm
        JOIN supplier s ON pm.supplier_id = s.supplier_id
        JOIN karyawan k ON pm.karyawan_id = k.karyawan_id
        LEFT JOIN detailprodukmasuk dpm ON pm.id_masuk = dpm.id_masuk
        WHERE (
          pm.id_masuk LIKE ? 
          OR s.nama_supplier LIKE ? 
          OR k.nama_karyawan LIKE ?
        )
      `;

      const params = [`%${search}%`, `%${search}%`, `%${search}%`];

      if (startDate) {
        if (endDate) {
          query += ` AND pm.tanggal_masuk BETWEEN ? AND ?`;
          params.push(startDate, endDate);
        } else {
          query += ` AND pm.tanggal_masuk = ?`;
          params.push(startDate);
        }
      }

      query += ` GROUP BY pm.id_masuk`;
      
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
      
      // Karena query sudah mengembalikan tanggal_masuk dalam format dd/mm/yyyy,
      // kita cukup meng-convert field numerik saja tanpa memformat ulang tanggal_masuk.
      return rows.map(row => ({
        ...row,
        jumlah_produk: parseInt(row.jumlah_produk),
        total: parseFloat(row.total)
      }));
    } catch (error) {
      console.error('Error in getAllTransaksiMasuk:', error);
      throw error;
    }
  }

  static async countTransaksiMasuk(search, startDate, endDate) {
    try {
      let query = `
        SELECT COUNT(*) AS total 
        FROM produkmasuk pm
        JOIN supplier s ON pm.supplier_id = s.supplier_id
        JOIN karyawan k ON pm.karyawan_id = k.karyawan_id
        WHERE (
          pm.id_masuk LIKE ? 
          OR s.nama_supplier LIKE ?
          OR k.nama_karyawan LIKE ?
        )
      `;

      const params = [`%${search}%`, `%${search}%`, `%${search}%`];

      if (startDate && endDate) {
        query += ` AND pm.tanggal_masuk BETWEEN ? AND ?`;
        params.push(startDate, endDate);
      } else if (startDate) {
        query += ` AND pm.tanggal_masuk = ?`;
        params.push(startDate);
      }

      const [rows] = await db.execute(query, params);
      return rows[0].total;
    } catch (error) {
      console.error('Error counting transaksi masuk:', error);
      throw error;
    }
  }

  static async getDetailById(id_masuk) {
    try {
      const query = `
        SELECT 
          DATE_FORMAT(pm.tanggal_masuk, '%d/%m/%Y') AS tanggal_masuk,
          pm.id_masuk,
          s.nama_supplier AS supplier,
          k.nama_karyawan AS penerima,
          COUNT(dpm.id_detailmasuk) AS jumlah_produk,
          pm.total
        FROM produkmasuk pm
        JOIN supplier s ON pm.supplier_id = s.supplier_id
        JOIN karyawan k ON pm.karyawan_id = k.karyawan_id
        JOIN detailprodukmasuk dpm ON pm.id_masuk = dpm.id_masuk
        WHERE pm.id_masuk = ?
        GROUP BY pm.id_masuk
      `;
    
      const [rows] = await db.execute(query, [id_masuk]);
      if (!rows[0]) return null;
    
      // Pastikan tipe data numerik di-convert
      return {
        ...rows[0],
        jumlah_produk: parseInt(rows[0].jumlah_produk),
        total: parseFloat(rows[0].total)
      };
    } catch (error) {
      console.error('Error getting detail by id:', error);
      throw error;
    }
  }
  
  // PERBAIKAN: Fungsi getDetailProdukMasuk dimodifikasi untuk mendukung pagination dan limit
  static async getDetailProdukMasuk(id_masuk, { limit = 10, offset = 0 } = {}) {
    try {
      let query = `
        SELECT 
          dpm.id_detailmasuk,
          dpm.produk_id,
          p.nama_produk,
          s.nama_satuan,
          dpm.jumlah_masuk,
          dpm.harga_beli,
          dpm.sub_total,
          DATE_FORMAT(MAX(eb.tanggal_expired), '%d/%m/%Y') AS tanggal_expired,
          eb.exp_id
        FROM detailprodukmasuk dpm
        JOIN produk p ON dpm.produk_id = p.produk_id
        LEFT JOIN satuan s ON p.satuan_id = s.satuan_id
        LEFT JOIN expiredbatch eb ON dpm.produk_id = eb.produk_id
        WHERE dpm.id_masuk = ?
        GROUP BY dpm.id_detailmasuk
      `;

      const params = [id_masuk];

      // PERBAIKAN: Tambahkan LIMIT dan OFFSET langsung ke query string
      if (limit !== undefined && limit !== null && limit !== 'all') {
        const numericLimit = parseInt(limit);
        const numericOffset = parseInt(offset) || 0;
        
        if (!isNaN(numericLimit) && numericLimit > 0 && !isNaN(numericOffset) && numericOffset >= 0) {
          query += ` LIMIT ${numericLimit} OFFSET ${numericOffset}`;
        }
      }

      const [rows] = await db.execute(query, params);
      return rows;
    } catch (error) {
      console.error('Error getting detail produk masuk:', error);
      throw error;
    }
  }

  // Fungsi baru untuk menghitung total detail produk masuk
  static async countDetailProdukMasuk(id_masuk) {
    try {
      const query = `
        SELECT COUNT(*) AS total
        FROM detailprodukmasuk
        WHERE id_masuk = ?
      `;

      const [rows] = await db.execute(query, [id_masuk]);
      return rows[0].total;
    } catch (error) {
      console.error('Error counting detail produk masuk:', error);
      throw error;
    }
  }
}

module.exports = TransaksiMasuk;