const db = require('../config/db');

class Produk {
  // Generate ID produk berikutnya dengan format P001, P002, dst
  static async getNextProdukId() {
    try {
      const [rows] = await db.execute(
        'SELECT MAX(CAST(SUBSTRING(produk_id, 2) AS UNSIGNED)) AS max_id FROM produk'
      );
      const nextId = (rows[0].max_id || 0) + 1;
      return `P${String(nextId).padStart(3, '0')}`;
    } catch (error) {
      console.error('Error getting next produk ID:', error);
      throw error;
    }
  }

  // Menambahkan produk baru ke database
  static async create(produk_id, nama_produk, kategori_id, satuan_id) {
    try {
      const query = 'INSERT INTO produk (produk_id, nama_produk, kategori_id, satuan_id) VALUES (?, ?, ?, ?)';
      await db.execute(query, [produk_id, nama_produk, kategori_id, satuan_id]);
      return { produk_id, nama_produk, kategori_id, satuan_id };
    } catch (error) {
      console.error('Error creating produk:', error);
      throw error;
    }
  }

  // Mengupdate data produk berdasarkan produk_id
  static async update(produk_id, nama_produk, kategori_id, satuan_id) {
    try {
      const query = `
        UPDATE produk
        SET nama_produk = ?, kategori_id = ?, satuan_id = ?
        WHERE produk_id = ?
      `;
      await db.execute(query, [nama_produk, kategori_id, satuan_id, produk_id]);
      return { produk_id, nama_produk, kategori_id, satuan_id };
    } catch (error) {
      console.error('Error updating produk:', error);
      throw error;
    }
  }

  // Soft delete produk dengan pengecekan stok terlebih dahulu
  static async softDelete(produk_id) {
    try {
      const [rows] = await db.execute(
        'SELECT IFNULL(SUM(jumlah), 0) AS total_stok FROM expiredbatch WHERE produk_id = ?',
        [produk_id]
      );
      const totalStock = rows[0].total_stok || 0;
      if (totalStock > 0) {
        throw new Error("Produk tidak dapat dihapus karena masih memiliki sisa stok");
      }
      
      const query = `
        UPDATE produk
        SET is_deleted = 1
        WHERE produk_id = ?
      `;
      await db.execute(query, [produk_id]);
      return { produk_id, deleted: true };
    } catch (error) {
      console.error('Error soft deleting produk:', error);
      throw error;
    }
  }

  // Mendapatkan semua produk dengan fitur pagination, pencarian, filter, dan sorting
  static async getAllProduk({ limit, offset, search, kategori_id, satuan_id, sortBy = 'p.produk_id', sortOrder = 'DESC' }) {
    try {
      const allowedSortColumns = {
        'produk_id': 'p.produk_id',
        'nama_produk': 'p.nama_produk',
        'kategori_id': 'p.kategori_id',
        'satuan_id': 'p.satuan_id',
        'nama_kategori': 'k.nama_kategori',
        'nama_satuan': 's.nama_satuan',
        'total_stok': 'total_stok'
      };

      const order = (sortOrder && sortOrder.toUpperCase() === 'ASC') ? 'ASC' : 'DESC';
      const sortColumn = allowedSortColumns[sortBy] || 'p.produk_id';

      let baseQuery = `
        SELECT 
          p.produk_id, 
          p.nama_produk, 
          p.kategori_id,
          p.satuan_id,
          k.nama_kategori, 
          s.nama_satuan,
          (SELECT IFNULL(SUM(jumlah), 0) FROM expiredbatch WHERE produk_id = p.produk_id) AS total_stok
        FROM produk p
        JOIN kategori k ON p.kategori_id = k.kategori_id
        JOIN satuan s ON p.satuan_id = s.satuan_id
        WHERE p.is_deleted = 0
      `;
    
      const params = [];
      
      if (search && search.trim() !== '') {
        baseQuery += ` AND p.nama_produk LIKE ?`;
        params.push(`%${search.trim()}%`);
      }
      
      if (kategori_id && kategori_id.trim() !== '') {
        baseQuery += ` AND p.kategori_id = ?`;
        params.push(kategori_id.trim());
      }
      
      if (satuan_id && satuan_id.trim() !== '') {
        baseQuery += ` AND p.satuan_id = ?`;
        params.push(satuan_id.trim());
      }
      
      baseQuery += ` ORDER BY ${sortColumn} ${order}`;
      
      if (limit !== undefined && limit !== null && limit !== 'all') {
        const numericLimit = parseInt(limit);
        const numericOffset = parseInt(offset) || 0;
        
        if (!isNaN(numericLimit) && numericLimit > 0 && !isNaN(numericOffset) && numericOffset >= 0) {
          baseQuery += ` LIMIT ${numericLimit} OFFSET ${numericOffset}`;
        }
      }
    
      console.log('Query:', baseQuery);
      console.log('Params:', params);
      
      const [rows] = await db.execute(baseQuery, params);
      return rows;
    } catch (error) {
      console.error('Error in getAllProduk:', error);
      throw error;
    }
  }

  // Menghitung total produk untuk pagination
  static async countProduk({ search, kategori_id, satuan_id }) {
    try {
      let query = `
        SELECT COUNT(*) AS total
        FROM produk p
        JOIN kategori k ON p.kategori_id = k.kategori_id
        JOIN satuan s ON p.satuan_id = s.satuan_id
        WHERE p.is_deleted = 0
      `;
      
      const params = [];
      
      if (search && search.trim() !== '') {
        query += ` AND p.nama_produk LIKE ?`;
        params.push(`%${search.trim()}%`);
      }
      
      if (kategori_id && kategori_id.trim() !== '') {
        query += ` AND p.kategori_id = ?`;
        params.push(kategori_id.trim());
      }
      
      if (satuan_id && satuan_id.trim() !== '') {
        query += ` AND p.satuan_id = ?`;
        params.push(satuan_id.trim());
      }
      
      const [rows] = await db.execute(query, params);
      return rows[0].total;
    } catch (error) {
      console.error('Error counting produk:', error);
      throw error;
    }
  }

  // Mendapatkan detail batch expired berdasarkan produk_id
  static async getDetailByProdukId(produk_id, { sortBy = 'eb.tanggal_expired', sortOrder = 'ASC' } = {}) {
    try {
      const allowedSortColumns = {
        'exp_id': 'eb.exp_id',
        'nama_produk': 'p.nama_produk',
        'jumlah': 'eb.jumlah',
        'tanggal_expired': 'eb.tanggal_expired',
        'jangka_waktu': 'jangka_waktu'
      };

      const order = (sortOrder && sortOrder.toUpperCase() === 'DESC') ? 'DESC' : 'ASC';
      const sortColumn = allowedSortColumns[sortBy] || 'eb.tanggal_expired';

      const query = `
        SELECT DISTINCT
          eb.exp_id,
          p.nama_produk,
          eb.jumlah,
          DATE_FORMAT(eb.tanggal_expired, '%d/%m/%Y') AS tanggal_expired,
          DATEDIFF(eb.tanggal_expired, CURDATE()) AS jangka_waktu
        FROM expiredbatch eb
        JOIN produk p ON eb.produk_id = p.produk_id
        WHERE eb.produk_id = ? AND eb.jumlah > 0
        ORDER BY ${sortColumn} ${order}
      `;
    
      const [rows] = await db.execute(query, [produk_id]);
      return rows;
    } catch (error) {
      console.error('Error getting detail by produk ID:', error);
      throw error;
    }
  }

  // Mendapatkan data produk untuk dropdown/select options
  static async getProdukDropdown() {
    try {
      const query = `
        SELECT p.produk_id, p.nama_produk, k.nama_kategori, s.nama_satuan
        FROM produk p
        JOIN kategori k ON p.kategori_id = k.kategori_id
        JOIN satuan s ON p.satuan_id = s.satuan_id
        WHERE p.is_deleted = 0
      `;
      const [rows] = await db.execute(query);
      return rows;
    } catch (error) {
      console.error('Error getting produk dropdown:', error);
      throw error;
    }
  }

  // Mendapatkan total stok produk dari tabel expiredbatch
  static async getTotalStok(produk_id) {
    try {
      const [rows] = await db.execute(
        'SELECT SUM(jumlah) AS total_stok FROM expiredbatch WHERE produk_id = ?',
        [produk_id]
      );
      return rows[0].total_stok || 0;
    } catch (error) {
      console.error('Error getting total stok:', error);
      throw error;
    }
  }

  // Mendapatkan detail stok produk per batch
  static async getStokDetail(produk_id) {
    try {
      const [rows] = await db.execute(
        'SELECT exp_id, jumlah, tanggal_expired FROM expiredbatch WHERE produk_id = ? AND jumlah > 0 ORDER BY tanggal_expired ASC',
        [produk_id]
      );
      return rows;
    } catch (error) {
      console.error('Error getting stok detail:', error);
      throw error;
    }
  }

  // Mendapatkan produk yang sudah expired atau akan expired dengan filter dan pagination
  static async getProdukExpired({ 
    limit, 
    offset, 
    search, 
    jangkaWaktu,
    startDate,
    endDate,
    sortBy = 'tanggal_expired',
    sortDirection = 'ASC'
  }) {
    try {
      const allowedSortColumns = [
        'exp_id', 
        'nama_produk', 
        'jumlah', 
        'tanggal_expired', 
        'jangka_waktu'
      ];
      const validSortBy = allowedSortColumns.includes(sortBy) ? sortBy : 'tanggal_expired';
      const validSortDirection = ['ASC', 'DESC'].includes(sortDirection.toUpperCase()) 
        ? sortDirection.toUpperCase() 
        : 'ASC';
    
      let query = `
        SELECT 
          eb.exp_id,
          p.nama_produk,
          eb.jumlah,
          DATE_FORMAT(eb.tanggal_expired, '%d/%m/%Y') AS tanggal_expired,
          DATEDIFF(eb.tanggal_expired, CURDATE()) AS jangka_waktu
        FROM expiredbatch eb
        JOIN produk p ON eb.produk_id = p.produk_id
        WHERE eb.jumlah > 0
      `;
    
      const params = [];
    
      if (search && search.trim() !== '') {
        query += ' AND p.nama_produk LIKE ?';
        params.push(`%${search.trim()}%`);
      }
    
      if (startDate && startDate.trim() !== '') {
        if (endDate && endDate.trim() !== '') {
          query += ' AND (eb.tanggal_expired BETWEEN ? AND ?)';
          params.push(startDate.trim(), endDate.trim());
        } else {
          query += ' AND DATE(eb.tanggal_expired) = ?';
          params.push(startDate.trim());
        }
      } else if (jangkaWaktu !== null && jangkaWaktu !== undefined) {
        const numericJangkaWaktu = parseInt(jangkaWaktu);
        if (!isNaN(numericJangkaWaktu)) {
          query += ' AND DATEDIFF(eb.tanggal_expired, CURDATE()) <= ?';
          params.push(numericJangkaWaktu);
        }
      } else {
        query += ' AND DATEDIFF(eb.tanggal_expired, CURDATE()) <= 0';
      }
    
      const sortMapping = {
        'exp_id': 'eb.exp_id',
        'nama_produk': 'p.nama_produk',
        'jumlah': 'eb.jumlah',
        'tanggal_expired': 'eb.tanggal_expired',
        'jangka_waktu': 'jangka_waktu'
      };
    
      query += ` ORDER BY ${sortMapping[validSortBy]} ${validSortDirection}`;
    
      if (limit !== null && limit !== undefined && limit !== 'all') {
        const numericLimit = parseInt(limit);
        const numericOffset = parseInt(offset) || 0;
        
        if (!isNaN(numericLimit) && numericLimit > 0 && !isNaN(numericOffset) && numericOffset >= 0) {
          query += ` LIMIT ${numericLimit} OFFSET ${numericOffset}`;
        }
      }
    
      const [rows] = await db.execute(query, params);
      return rows;
    } catch (error) {
      console.error('Error getting produk expired:', error);
      throw error;
    }
  }
  
  // Menghitung total produk expired untuk pagination
  static async countProdukExpired({ 
    search, 
    jangkaWaktu,
    startDate,
    endDate
  }) {
    try {
      let query = `
        SELECT COUNT(*) AS total
        FROM expiredbatch eb
        JOIN produk p ON eb.produk_id = p.produk_id
        WHERE eb.jumlah > 0
      `;
    
      const params = [];
    
      if (search && search.trim() !== '') {
        query += ' AND p.nama_produk LIKE ?';
        params.push(`%${search.trim()}%`);
      }
    
      if (startDate && startDate.trim() !== '') {
        if (endDate && endDate.trim() !== '') {
          query += ' AND (eb.tanggal_expired BETWEEN ? AND ?)';
          params.push(startDate.trim(), endDate.trim());
        } else {
          query += ' AND DATE(eb.tanggal_expired) = ?';
          params.push(startDate.trim());
        }
      } else if (jangkaWaktu !== null && jangkaWaktu !== undefined) {
        const numericJangkaWaktu = parseInt(jangkaWaktu);
        if (!isNaN(numericJangkaWaktu)) {
          query += ' AND DATEDIFF(eb.tanggal_expired, CURDATE()) <= ?';
          params.push(numericJangkaWaktu);
        }
      } else {
        query += ' AND DATEDIFF(eb.tanggal_expired, CURDATE()) <= 0';
      }
    
      const [rows] = await db.execute(query, params);
      return rows[0].total;
    } catch (error) {
      console.error('Error counting produk expired:', error);
      throw error;
    }
  }
}

module.exports = Produk;