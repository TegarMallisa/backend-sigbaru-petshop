// Model Dahsboard.js
const db = require('../config/db');

class Dashboard {
  // Mendapatkan total produk yang aktif (tidak dihapus)
  static async getTotalProduk() {
    const [result] = await db.execute(
      'SELECT COUNT(*) as total FROM produk WHERE is_deleted = 0'
    );
    return result[0].total;
  }

  // Mendapatkan total produk dengan stok hampir habis (kurang dari 5)
  static async getTotalStokHampirHabis() {
    const [result] = await db.execute(`
      SELECT COUNT(DISTINCT p.produk_id) as total
      FROM produk p
      JOIN expiredbatch eb ON p.produk_id = eb.produk_id
      WHERE p.is_deleted = 0
      GROUP BY p.produk_id
      HAVING SUM(eb.jumlah) < 5
    `);
    
    return result.length;
  }

  // Mendapatkan total produk yang sudah expired
  static async getTotalProdukExpired() {
    const [result] = await db.execute(`
      SELECT COUNT(DISTINCT eb.exp_id) as total
      FROM expiredbatch eb
      JOIN produk p ON eb.produk_id = p.produk_id
      WHERE p.is_deleted = 0
      AND eb.jumlah > 0
      AND eb.tanggal_expired <= CURDATE()
    `);
    
    return result[0].total || 0;
  }

  // Mendapatkan total transaksi produk masuk
  static async getTotalProdukMasuk() {
    const [result] = await db.execute('SELECT COUNT(*) as total FROM produkmasuk');
    return result[0].total;
  }

  // Mendapatkan total transaksi produk keluar
  static async getTotalProdukKeluar() {
    const [result] = await db.execute('SELECT COUNT(*) as total FROM produkkeluar');
    return result[0].total;
  }

  // Mendapatkan total produk bulan lalu untuk perbandingan
  static async getTotalProdukBulanLalu() {
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth() + 1; // Bulan saat ini (1-12)
    const currentYear = currentDate.getFullYear();
    
    const previousMonth = currentMonth === 1 ? 12 : currentMonth - 1;
    const previousYear = currentMonth === 1 ? currentYear - 1 : currentYear;
    
    // Query untuk mendapatkan jumlah produk yang sudah ada di akhir bulan lalu
    const [result] = await db.execute(`
      SELECT COUNT(*) as total 
      FROM produk 
      WHERE is_deleted = 0 
      AND created_at < CONCAT(?, '-', ?, '-01')
    `, [currentYear, String(currentMonth).padStart(2, '0')]);
    
    return result[0].total;
  }

  // Mendapatkan total stok hampir habis bulan lalu
  static async getTotalStokHampirHabisBulanLalu() {
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth() + 1;
    const currentYear = currentDate.getFullYear();
    
    const previousMonth = currentMonth === 1 ? 12 : currentMonth - 1;
    const previousYear = currentMonth === 1 ? currentYear - 1 : currentYear;
    
    const [result] = await db.execute(`
      SELECT COUNT(DISTINCT p.produk_id) as total
      FROM produk p
      JOIN expiredbatch eb ON p.produk_id = eb.produk_id
      WHERE p.is_deleted = 0
      AND (eb.tanggal_expired <= LAST_DAY(DATE('${previousYear}-${previousMonth}-01')) OR
           eb.tanggal_expired IS NULL)
      GROUP BY p.produk_id
      HAVING SUM(eb.jumlah) < 5
    `);
    
    return result.length;
  }

  // Mendapatkan total produk expired bulan lalu
  static async getTotalProdukExpiredBulanLalu() {
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth() + 1;
    const currentYear = currentDate.getFullYear();
    
    const previousMonth = currentMonth === 1 ? 12 : currentMonth - 1;
    const previousYear = currentMonth === 1 ? currentYear - 1 : currentYear;
    
    const lastDayPrevMonth = new Date(previousYear, previousMonth, 0).getDate();
    
    const [result] = await db.execute(`
      SELECT COUNT(DISTINCT eb.exp_id) as total
      FROM expiredbatch eb
      JOIN produk p ON eb.produk_id = p.produk_id
      WHERE p.is_deleted = 0
      AND eb.jumlah > 0
      AND eb.tanggal_expired <= ?
    `, [`${previousYear}-${String(previousMonth).padStart(2, '0')}-${lastDayPrevMonth}`]);
    
    return result[0].total || 0;
  }

  // Mendapatkan total transaksi produk masuk bulan lalu
  static async getTotalProdukMasukBulanLalu() {
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth() + 1;
    const currentYear = currentDate.getFullYear();
    
    const previousMonth = currentMonth === 1 ? 12 : currentMonth - 1;
    const previousYear = currentMonth === 1 ? currentYear - 1 : currentYear;
    
    const [result] = await db.execute(`
      SELECT COUNT(*) as total 
      FROM produkmasuk 
      WHERE MONTH(tanggal_masuk) = ? AND YEAR(tanggal_masuk) = ?
    `, [previousMonth, previousYear]);
    
    return result[0].total;
  }

  // Mendapatkan total transaksi produk keluar bulan lalu
  static async getTotalProdukKeluarBulanLalu() {
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth() + 1;
    const currentYear = currentDate.getFullYear();
    
    const previousMonth = currentMonth === 1 ? 12 : currentMonth - 1;
    const previousYear = currentMonth === 1 ? currentYear - 1 : currentYear;
    
    const [result] = await db.execute(`
      SELECT COUNT(*) as total 
      FROM produkkeluar 
      WHERE MONTH(tanggal_keluar) = ? AND YEAR(tanggal_keluar) = ?
    `, [previousMonth, previousYear]);
    
    return result[0].total;
  }

  // Menghitung persentase perubahan
  static calculatePercentageChange(current, previous) {
    // Jika nilai sebelumnya 0
    if (previous === 0) {
      return current > 0 ? 100 : 0; // Jika sekarang ada data, tampilkan kenaikan 100%
    }
    
    // Hitung persentase perubahan
    const percentChange = ((current - previous) / previous * 100);
    
    // Jika kenaikan lebih dari 100%, batasi menjadi 100%
    if (percentChange > 100) {
      return 100;
    }
    
    // Jika penurunan lebih dari 100%, batasi menjadi -100%
    if (percentChange < -100) {
      return -100;
    }
    
    // Format ke 1 desimal dan kembalikan sebagai angka
    return parseFloat(percentChange.toFixed(1));
  }

  // Mendapatkan total supplier yang aktif
  static async getTotalSupplier() {
    const [result] = await db.execute(
      "SELECT COUNT(*) as total FROM supplier WHERE status = 'Aktif'"
    );
    return result[0].total;
  }

  // Mendapatkan total karyawan yang aktif
  static async getTotalKaryawan() {
    const [result] = await db.execute(
      "SELECT COUNT(*) as total FROM karyawan WHERE status_karyawan = 'aktif'"
    );
    return result[0].total;
  }

  // Mendapatkan total supplier bulan lalu untuk perbandingan
  static async getTotalSupplierBulanLalu() {
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth() + 1; // Bulan saat ini (1-12)
    const currentYear = currentDate.getFullYear();
    
    const previousMonth = currentMonth === 1 ? 12 : currentMonth - 1;
    const previousYear = currentMonth === 1 ? currentYear - 1 : currentYear;
    
    // Query untuk mendapatkan jumlah supplier yang aktif di akhir bulan lalu
    const [result] = await db.execute(`
      SELECT COUNT(*) as total 
      FROM supplier 
      WHERE status = 'Aktif'
      AND created_at < CONCAT(?, '-', ?, '-01')
    `, [currentYear, String(currentMonth).padStart(2, '0')]);
    
    return result[0].total;
  }

  // Mendapatkan total karyawan bulan lalu untuk perbandingan
  static async getTotalKaryawanBulanLalu() {
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth() + 1;
    const currentYear = currentDate.getFullYear();
    
    const previousMonth = currentMonth === 1 ? 12 : currentMonth - 1;
    const previousYear = currentMonth === 1 ? currentYear - 1 : currentYear;
    
    // Query untuk mendapatkan jumlah karyawan yang aktif di akhir bulan lalu
    const [result] = await db.execute(`
      SELECT COUNT(*) as total 
      FROM karyawan 
      WHERE status_karyawan = 'aktif'
      AND created_at < CONCAT(?, '-', ?, '-01')
    `, [currentYear, String(currentMonth).padStart(2, '0')]);
    
    return result[0].total;
  }
  

  static async getMonthlyProdukMasuk(tahun = null) {
    // Jika tahun tidak disediakan, gunakan tahun saat ini
    if (!tahun) {
      tahun = new Date().getFullYear();
    }
    
    const [result] = await db.execute(`
      SELECT 
        MONTH(tanggal_masuk) as bulan,
        COUNT(*) as total_transaksi
      FROM 
        produkmasuk
      WHERE 
        YEAR(tanggal_masuk) = ?
      GROUP BY 
        MONTH(tanggal_masuk)
      ORDER BY 
        MONTH(tanggal_masuk)
    `, [tahun]);
    
    // Format hasil ke array 12 bulan dengan nilai 0 jika tidak ada data
    const monthlyData = Array(12).fill(0);
    result.forEach(item => {
      // Bulan dari database dimulai dari 1, tapi array kita dimulai dari 0
      monthlyData[item.bulan - 1] = item.total_transaksi;
    });
    
    return monthlyData;
  }

  // Mendapatkan data produk keluar bulanan berdasarkan tahun
  static async getMonthlyProdukKeluar(tahun = null) {
    // Jika tahun tidak disediakan, gunakan tahun saat ini
    if (!tahun) {
      tahun = new Date().getFullYear();
    }
    
    const [result] = await db.execute(`
      SELECT 
        MONTH(tanggal_keluar) as bulan,
        COUNT(*) as total_transaksi
      FROM 
        produkkeluar
      WHERE 
        YEAR(tanggal_keluar) = ?
      GROUP BY 
        MONTH(tanggal_keluar)
      ORDER BY 
        MONTH(tanggal_keluar)
    `, [tahun]);
    
    // Format hasil ke array 12 bulan dengan nilai 0 jika tidak ada data
    const monthlyData = Array(12).fill(0);
    result.forEach(item => {
      // Bulan dari database dimulai dari 1, tapi array kita dimulai dari 0
      monthlyData[item.bulan - 1] = item.total_transaksi;
    });
    
    return monthlyData;
  }
  
  // Endpoint khusus untuk data grafik bulanan
  static async getMonthlyTransactionData(tahun = null) {
    try {
      // Jika tahun tidak disediakan, gunakan tahun saat ini
      if (!tahun) {
        tahun = new Date().getFullYear();
      }
      
      // Ambil data bulanan produk masuk dan keluar
      const [monthlyProdukMasuk, monthlyProdukKeluar] = await Promise.all([
        this.getMonthlyProdukMasuk(tahun),
        this.getMonthlyProdukKeluar(tahun)
      ]);
      
      return {
        monthlyProdukMasuk,
        monthlyProdukKeluar,
        tahun
      };
    } catch (error) {
      console.error('Error getting monthly transaction data:', error);
      throw error;
    }
  }
  
  static async getMonthlyPurchaseCost(tahun = null) {
    // Jika tahun tidak disediakan, gunakan tahun saat ini
    if (!tahun) {
      tahun = new Date().getFullYear();
    }
    
    const [result] = await db.execute(`
      SELECT 
        MONTH(pm.tanggal_masuk) as bulan,
        SUM(pm.total) as total_biaya
      FROM 
        produkmasuk pm
      WHERE 
        YEAR(pm.tanggal_masuk) = ?
      GROUP BY 
        MONTH(pm.tanggal_masuk)
      ORDER BY 
        MONTH(pm.tanggal_masuk)
    `, [tahun]);
    
    // Format hasil ke array 12 bulan dengan nilai 0 jika tidak ada data
    const monthlyData = Array(12).fill(0);
    result.forEach(item => {
      // Bulan dari database dimulai dari 1, tapi array kita dimulai dari 0
      monthlyData[item.bulan - 1] = parseFloat(item.total_biaya);
    });
    
    return monthlyData;
  }
  
  // Modifikasi fungsi getMonthlyTransactionData untuk menambahkan data biaya pembelian
  static async getMonthlyTransactionData(tahun = null) {
    try {
      // Jika tahun tidak disediakan, gunakan tahun saat ini
      if (!tahun) {
        tahun = new Date().getFullYear();
      }
      
      // Ambil data bulanan produk masuk, keluar, dan biaya pembelian
      const [monthlyProdukMasuk, monthlyProdukKeluar, monthlyPurchaseCost] = await Promise.all([
        this.getMonthlyProdukMasuk(tahun),
        this.getMonthlyProdukKeluar(tahun),
        this.getMonthlyPurchaseCost(tahun)
      ]);
      
      return {
        monthlyProdukMasuk,
        monthlyProdukKeluar,
        monthlyPurchaseCost,
        tahun
      };
    } catch (error) {
      console.error('Error getting monthly transaction data:', error);
      throw error;
    }
  }
  
  static async getDashboardData(tahun = null) {
    try {
      // Jika tahun tidak disediakan, gunakan tahun saat ini
      if (!tahun) {
        tahun = new Date().getFullYear();
      }
      
      // Data statistik
      const [
        totalProduk,
        totalStokHampirHabis,
        totalProdukMasuk,
        totalProdukKeluar,
        totalSupplier,
        totalKaryawan,
        totalProdukExpired
      ] = await Promise.all([
        this.getTotalProduk(),
        this.getTotalStokHampirHabis(),
        this.getTotalProdukMasuk(),
        this.getTotalProdukKeluar(),
        this.getTotalSupplier(),
        this.getTotalKaryawan(),
        this.getTotalProdukExpired()
      ]);
      
      // Data bulan lalu
      const [
        totalProdukBulanLalu,
        totalStokHampirHabisBulanLalu,
        totalProdukMasukBulanLalu,
        totalProdukKeluarBulanLalu,
        totalSupplierBulanLalu,
        totalKaryawanBulanLalu,
        totalProdukExpiredBulanLalu
      ] = await Promise.all([
        this.getTotalProdukBulanLalu(),
        this.getTotalStokHampirHabisBulanLalu(),
        this.getTotalProdukMasukBulanLalu(),
        this.getTotalProdukKeluarBulanLalu(),
        this.getTotalSupplierBulanLalu(),
        this.getTotalKaryawanBulanLalu(),
        this.getTotalProdukExpiredBulanLalu()
      ]);
      
      // Data bulanan untuk grafik
      const [monthlyProdukMasuk, monthlyProdukKeluar, monthlyPurchaseCost] = await Promise.all([
        this.getMonthlyProdukMasuk(tahun),
        this.getMonthlyProdukKeluar(tahun),
        this.getMonthlyPurchaseCost(tahun)
      ]);
      
      // Hitung persentase perubahan
      const percentChanges = {
        totalProduk: this.calculatePercentageChange(totalProduk, totalProdukBulanLalu),
        totalStokHampirHabis: this.calculatePercentageChange(totalStokHampirHabis, totalStokHampirHabisBulanLalu),
        totalProdukMasuk: this.calculatePercentageChange(totalProdukMasuk, totalProdukMasukBulanLalu),
        totalProdukKeluar: this.calculatePercentageChange(totalProdukKeluar, totalProdukKeluarBulanLalu),
        totalSupplier: this.calculatePercentageChange(totalSupplier, totalSupplierBulanLalu),
        totalKaryawan: this.calculatePercentageChange(totalKaryawan, totalKaryawanBulanLalu),
        totalProdukExpired: this.calculatePercentageChange(totalProdukExpired, totalProdukExpiredBulanLalu)
      };
  
      return {
        totalProduk,
        totalStokHampirHabis,
        totalProdukMasuk,
        totalProdukKeluar,
        totalSupplier,
        totalKaryawan,
        totalProdukExpired,
        percentChanges,
        monthlyProdukMasuk,
        monthlyProdukKeluar,
        monthlyPurchaseCost,
        tahun
      };
    } catch (error) {
      console.error('Error getting dashboard data:', error);
      throw error;
    }
  }

  // Metode untuk mendapatkan produk yang sudah expired (menggantikan mendekati expired)
  static async getExpiredProducts({
    limit = 10,
    offset = 0,
    search = null,
    sortBy = 'tanggal_expired',
    sortDirection = 'DESC'
  }) {
    try {
      // Validasi kolom sorting untuk mencegah SQL injection
      const allowedSortColumns = [
        'exp_id',
        'produk_id',
        'nama_produk',
        'jumlah',
        'tanggal_expired',
        'days_expired'
      ];
      
      const validSortBy = allowedSortColumns.includes(sortBy) ? sortBy : 'tanggal_expired';
      const validSortDirection = ['ASC', 'DESC'].includes(sortDirection.toUpperCase())
        ? sortDirection.toUpperCase()
        : 'DESC';
      
      // Mapping kolom untuk sorting yang tepat
      const sortMapping = {
        'exp_id': 'eb.exp_id',
        'produk_id': 'eb.produk_id',
        'nama_produk': 'p.nama_produk',
        'jumlah': 'eb.jumlah',
        'tanggal_expired': 'eb.tanggal_expired',
        'days_expired': 'days_expired'
      };

      let query = `
        SELECT 
          eb.exp_id,
          eb.produk_id,
          p.nama_produk,
          eb.jumlah,
          DATE_FORMAT(eb.tanggal_expired, '%d/%m/%Y') AS tanggal_expired,
          eb.tanggal_expired AS raw_tanggal_expired,
          DATEDIFF(CURDATE(), eb.tanggal_expired) AS days_expired
        FROM 
          expiredbatch eb
        JOIN 
          produk p ON eb.produk_id = p.produk_id
        WHERE 
          p.is_deleted = 0
          AND eb.jumlah > 0
          AND eb.tanggal_expired <= CURDATE()
      `;
      
      const params = [];
      
      // Tambahkan filter search jika ada
      if (search) {
        query += ` AND (p.nama_produk LIKE ? OR eb.produk_id LIKE ?)`;
        params.push(`%${search}%`, `%${search}%`);
      }
      
      // Tambahkan sorting
      query += ` ORDER BY ${sortMapping[validSortBy]} ${validSortDirection}`;
      
      // Tambahkan limit dan offset untuk pagination
      query += ` LIMIT ? OFFSET ?`;
      params.push(Number(limit), Number(offset));
      
      const [result] = await db.execute(query, params);
      
      return result;
    } catch (error) {
      console.error('Error getting expired products:', error);
      throw error;
    }
  }

  // Metode untuk menghitung total produk yang sudah expired (untuk pagination)
  static async countExpiredProducts(search = null) {
    try {
      let query = `
        SELECT 
          COUNT(*) as total
        FROM 
          expiredbatch eb
        JOIN 
          produk p ON eb.produk_id = p.produk_id
        WHERE 
          p.is_deleted = 0
          AND eb.jumlah > 0
          AND eb.tanggal_expired <= CURDATE()
      `;
      
      const params = [];
      
      // Tambahkan filter search jika ada
      if (search) {
        query += ` AND (p.nama_produk LIKE ? OR eb.produk_id LIKE ?)`;
        params.push(`%${search}%`, `%${search}%`);
      }
      
      const [result] = await db.execute(query, params);
      
      return result[0].total;
    } catch (error) {
      console.error('Error counting expired products:', error);
      throw error;
    }
  }
}

module.exports = Dashboard;