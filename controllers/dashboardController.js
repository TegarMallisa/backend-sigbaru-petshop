// controllers/dashboardController.js
const Dashboard = require('../models/Dashboard');

// Endpoint untuk data dashboard utama
exports.getDashboardData = async (req, res) => {
  try {
    const tahun = req.query.tahun ? parseInt(req.query.tahun) : null;
    const dashboardData = await Dashboard.getDashboardData(tahun);
    
    res.status(200).json({
      success: true,
      data: dashboardData
    });
  } catch (error) {
    console.error('Error fetching dashboard data:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Terjadi kesalahan saat mengambil data dashboard',
      error: error.message 
    });
  }
};

// Endpoint baru khusus untuk data transaksi bulanan
exports.getMonthlyTransactions = async (req, res) => {
  try {
    const tahun = req.query.tahun ? parseInt(req.query.tahun) : null;
    const monthlyData = await Dashboard.getMonthlyTransactionData(tahun);
    
    res.status(200).json({
      success: true,
      data: monthlyData
    });
  } catch (error) {
    console.error('Error fetching monthly transaction data:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Terjadi kesalahan saat mengambil data transaksi bulanan',
      error: error.message 
    });
  }
};

// Endpoint untuk mendapatkan daftar produk yang sudah expired dengan pagination
exports.getExpiredProducts = async (req, res) => {
  try {
    // Ambil parameter dari query string
    const limit = req.query.limit ? parseInt(req.query.limit) : 10;
    const page = req.query.page ? parseInt(req.query.page) : 1;
    const offset = (page - 1) * limit;
    const search = req.query.search || null;
    const sortBy = req.query.sortBy || 'tanggal_expired';
    const sortDirection = req.query.sortDirection || 'DESC';
    
    // Ambil data produk yang sudah expired
    const expiredProducts = await Dashboard.getExpiredProducts({
      limit,
      offset,
      search,
      sortBy,
      sortDirection
    });
    
    // Hitung total data untuk pagination
    const totalItems = await Dashboard.countExpiredProducts(search);
    
    // Hitung total halaman
    const totalPages = Math.ceil(totalItems / limit);
    
    res.status(200).json({
      success: true,
      data: expiredProducts,
      meta: {
        page,
        limit,
        total_items: totalItems,
        total_pages: totalPages
      }
    });
  } catch (error) {
    console.error('Error fetching expired products data:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Terjadi kesalahan saat mengambil data produk yang sudah expired',
      error: error.message 
    });
  }
};

// Tambahkan endpoint baru untuk produk yang sudah expired dengan pagination
// router.get('/expired-products', authenticate, dashboardController.getExpiredProducts);