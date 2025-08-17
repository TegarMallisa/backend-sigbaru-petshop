const StockOpname = require('../models/StockOpname');

exports.getNextOpnameId = async (req, res) => {
    try {
      const nextId = await StockOpname.getNextOpnameId();
      res.status(200).json({ next_opname_id: nextId });
    } catch (error) {
      res.status(500).json({ message: 'Terjadi kesalahan saat mengambil ID opname berikutnya' });
    }
};

exports.createStockOpname = async (req, res) => {
  const {
    opname_id,
    tanggal_opname,
    karyawan_id,
    produk_id,
    stok_fisik,
    stok_sistem,
    selisih,
    keterangan
  } = req.body;

  if (!opname_id || !tanggal_opname || !karyawan_id || !produk_id || stok_fisik === undefined || stok_sistem === undefined || selisih === undefined) {
    return res.status(400).json({ message: "Semua field wajib diisi" });
  }

  try {
    const result = await StockOpname.createStockOpname({
      opname_id,
      tanggal_opname,
      karyawan_id,
      produk_id,
      stok_fisik,
      stok_sistem,
      selisih,
      keterangan
    });

    res.status(201).json({
      message: "Stock Opname berhasil dicatat",
      data: result
    });
  } catch (error) {
    console.error("Error creating stock opname:", error);
    res.status(500).json({ message: "Terjadi kesalahan saat mencatat stock opname" });
  }
};

// Endpoint baru: Mengambil semua data stock opname dengan filter dan pagination
exports.getAllStockOpname = async (req, res) => {
    const { page = 1, limit = 10, search = "", start_date: startDate, end_date: endDate } = req.query;
    const offset = (page - 1) * limit;
    try {
      const stockData = await StockOpname.getAllStockOpname({ 
        limit: limit === 'all' ? 'all' : parseInt(limit), 
        offset, 
        search, 
        startDate, 
        endDate 
      });
      
      const total = await StockOpname.countStockOpname(search, startDate, endDate);
      const totalPages = limit === 'all' ? 1 : Math.ceil(total / parseInt(limit));
      
      res.status(200).json({
        stockData,
        pagination: {
          total,
          totalPages,
          currentPage: parseInt(page),
          perPage: limit === 'all' ? total : parseInt(limit)
        }
      });
    } catch (error) {
      res.status(500).json({ message: "Terjadi kesalahan saat mengambil data stock opname", error: error.message });
    }
  };

  // Fungsi baru: Delete Stock Opname
  exports.deleteStockOpname = async (req, res) => {
    const { id } = req.params; // id adalah opname_id
    try {
      const result = await StockOpname.deleteStockOpname(id);
      if (result.affectedRows === 0) {
        return res.status(404).json({ message: 'Stock Opname tidak ditemukan' });
      }
      res.status(200).json({ message: 'Stock Opname berhasil dihapus' });
    } catch (error) {
      console.error('Error deleting stock opname:', error);
      res.status(500).json({ message: 'Terjadi kesalahan saat menghapus stock opname', error: error.message });
    }
  };

  // Fungsi baru: Mengambil detail stock opname berdasarkan opname_id
exports.getDetailStockOpname = async (req, res) => {
  const { id } = req.params;
  try {
    const detail = await StockOpname.getDetailStockOpname(id);
    if (!detail) {
      return res.status(404).json({ message: "Data stock opname tidak ditemukan" });
    }
    res.status(200).json(detail);
  } catch (error) {
    res.status(500).json({ message: "Terjadi kesalahan saat mengambil detail stock opname", error: error.message });
  }
};

exports.updateStockOpname = async (req, res) => {
  const { opname_id, tanggal_opname, karyawan_id, produk_id, stok_fisik, stok_sistem, selisih, keterangan } = req.body;
  if (!opname_id || !tanggal_opname || !karyawan_id || !produk_id ||
      stok_fisik === undefined || stok_sistem === undefined || selisih === undefined) {
    return res.status(400).json({ message: "Semua field wajib diisi" });
  }
  try {
    const result = await StockOpname.updateStockOpname({
      opname_id,
      tanggal_opname,
      karyawan_id,
      produk_id,
      stok_fisik,
      stok_sistem,
      selisih,
      keterangan
    });
    res.status(200).json({
      message: "Stock Opname berhasil diperbarui",
      data: result
    });
  } catch (error) {
    console.error("Error updating stock opname:", error);
    res.status(500).json({ message: "Terjadi kesalahan saat memperbarui stock opname", error: error.message });
  }
};