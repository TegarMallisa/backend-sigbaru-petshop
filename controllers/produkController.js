// controllers/produkController.js
const Produk = require('../models/Produk');
const PdfTable = require('pdfkit-table');

// Fungsi untuk mendapatkan produk_id berikutnya
exports.getNextProdukId = async (req, res) => {
  try {
    const nextId = await Produk.getNextProdukId();
    res.status(200).json({ next_produk_id: nextId });
  } catch (error) {
    console.error('Error getting next produk ID:', error);
    res.status(500).json({ message: 'Terjadi kesalahan saat mengambil ID produk selanjutnya' });
  }
};

// Fungsi untuk menambahkan produk
exports.createProduk = async (req, res) => {
  const { produk_id, nama_produk, kategori_id, satuan_id } = req.body;
  if (!produk_id || !nama_produk || !kategori_id || !satuan_id) {
    return res.status(400).json({ message: 'Produk ID, Nama Produk, Kategori, dan Satuan wajib diisi' });
  }
  try {
    const newProduk = await Produk.create(produk_id, nama_produk, kategori_id, satuan_id);
    res.status(201).json({
      message: 'Produk berhasil ditambahkan',
      produk_id: newProduk.produk_id,
      nama_produk: newProduk.nama_produk,
      kategori_id: newProduk.kategori_id,
      satuan_id: newProduk.satuan_id,
    });
  } catch (error) {
    console.error('Error creating produk:', error);
    res.status(500).json({ message: 'Terjadi kesalahan saat menambahkan produk' });
  }
};

// Fungsi untuk update produk
exports.updateProduk = async (req, res) => {
  const { produk_id } = req.params;
  const { nama_produk, kategori_id, satuan_id } = req.body;

  // Validasi
  if (!produk_id || !nama_produk || !kategori_id || !satuan_id) {
    return res.status(400).json({ message: 'Semua field wajib diisi (produk_id, nama_produk, kategori_id, satuan_id)' });
  }

  try {    
    const updated = await Produk.update(produk_id, nama_produk, kategori_id, satuan_id);
    res.status(200).json({
      message: 'Produk berhasil diperbarui',
      data: updated
    });
  } catch (error) {
    console.error('Gagal mengupdate produk:', error);
    res.status(500).json({ message: 'Terjadi kesalahan saat mengupdate produk' });
  }
};

// Fungsi untuk delete produk (soft delete)
exports.deleteProduk = async (req, res) => {
  const { produk_id } = req.params;
  if (!produk_id) {
    return res.status(400).json({ message: 'Produk ID wajib diberikan.' });
  }
  try {
    const result = await Produk.softDelete(produk_id);
    res.status(200).json({ message: 'Produk berhasil dihapus (soft delete).', data: result });
  } catch (error) {
    console.error('Error deleting produk:', error);
    res.status(400).json({ message: error.message });
  }
};

// Fungsi untuk menampilkan produk dengan filter, pagination, dan sorting
//Fungsi controller untuk menampilkan data produk.
exports.getAllProduk = async (req, res) => {
  try {
    // Validasi dan parsing parameter dengan fallback yang aman
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limitParam = req.query.limit;
    
    // Pastikan limit valid atau 'all'
    let limit;
    if (limitParam === 'all') {
      limit = 'all';
    } else {
      const parsedLimit = parseInt(limitParam);
      limit = isNaN(parsedLimit) || parsedLimit <= 0 ? 10 : parsedLimit;
    }
    
    // Pastikan offset adalah angka yang valid
    const offset = limit === 'all' ? 0 : Math.max(0, (page - 1) * limit);
    const { sortBy, sortOrder } = req.query;
    
    // Ambil filter dari body dengan validasi
    const { search, kategori_id, satuan_id } = req.body || {};
    
    const filters = {
      limit,
      offset,
      search: search ? String(search).trim() : '',
      kategori_id: kategori_id ? String(kategori_id).trim() : '',
      satuan_id: satuan_id ? String(satuan_id).trim() : '',
      sortBy: sortBy ? String(sortBy).trim() : 'produk_id',
      sortOrder: sortOrder ? String(sortOrder).trim() : 'DESC'
    };
    
    console.log('Filters being passed to getAllProduk:', filters);
    
    const produk = await Produk.getAllProduk(filters);
    
    const total = await Produk.countProduk({
      search: filters.search,
      kategori_id: filters.kategori_id,
      satuan_id: filters.satuan_id
    });
    
    const totalPages = limit === 'all' ? 1 : Math.ceil(total / limit);
    
    res.status(200).json({
      produk,
      pagination: {
        total,
        totalPages,
        currentPage: page,
        perPage: limit
      }
    });
  } catch (error) {
    console.error('Error fetching products:', error);
    res.status(500).json({ message: 'Terjadi kesalahan saat mengambil data produk' });
  }
};


exports.getDetailProdukById = async (req, res) => {
  const { produk_id } = req.params;
  const { sortBy, sortOrder } = req.query;
  
  try {
    const details = await Produk.getDetailByProdukId(produk_id, {
      sortBy: sortBy ? String(sortBy).trim() : undefined,
      sortOrder: sortOrder ? String(sortOrder).trim() : undefined
    });
    
    res.status(200).json(details);
  } catch (error) {
    console.error('Gagal mengambil detail produk:', error);
    res.status(500).json({ message: 'Terjadi kesalahan saat mengambil detail produk' });
  }
};

// Fungsi untuk mendapatkan produk dalam bentuk dropdown
exports.getProdukDropdown = async (req, res) => {
  try {
    const produkDropdown = await Produk.getProdukDropdown();
    res.status(200).json(produkDropdown);
  } catch (error) {
    console.error('Error getting produk dropdown:', error);
    res.status(500).json({ message: 'Terjadi kesalahan saat mengambil data produk untuk dropdown' });
  }
};

// Mengambil total stok produk
exports.getTotalStok = async (req, res) => {
  const { produk_id } = req.params;
  try {
    const total_stok = await Produk.getTotalStok(produk_id);
    res.status(200).json({ produk_id, total_stok });
  } catch (error) {
    console.error('Error getting total stok:', error);
    res.status(500).json({ message: 'Terjadi kesalahan saat mengambil total stok', error: error.message });
  }
};

// Mengambil detail stok produk per expired batch
exports.getStokDetail = async (req, res) => {
  const { produk_id } = req.params;
  try {
    const stokDetail = await Produk.getStokDetail(produk_id);
    res.status(200).json(stokDetail);
  } catch (error) {
    console.error('Error getting stok detail:', error);
    res.status(500).json({ message: 'Terjadi kesalahan saat mengambil detil stok produk', error: error.message });
  }
};

// Fungsi untuk menampilkan produk expired dengan filter dan pagination
exports.getProdukExpired = async (req, res) => {
  const { 
    page = 1, 
    limit = 10,
    sortBy,
    sortDirection
  } = req.query;
  const { search, jangkaWaktu, startDate, endDate } = req.body || {};
  
  try {
    // Validasi dan parsing parameter
    const validPage = Math.max(1, parseInt(page) || 1);
    
    let validLimit;
    if (limit === 'all') {
      validLimit = 'all';
    } else {
      const parsedLimit = parseInt(limit);
      validLimit = isNaN(parsedLimit) || parsedLimit <= 0 ? 10 : parsedLimit;
    }
    
    const offset = validLimit === 'all' ? 0 : (validPage - 1) * validLimit;

    const filters = {
      limit: validLimit,
      offset: offset,
      search: search ? String(search).trim() : '',
      jangkaWaktu: jangkaWaktu ? parseInt(jangkaWaktu) : null,
      startDate: startDate ? String(startDate).trim() : null,
      endDate: endDate ? String(endDate).trim() : null,
      sortBy: sortBy ? String(sortBy).trim() : undefined,
      sortDirection: sortDirection ? String(sortDirection).trim() : undefined
    };

    const produkExpired = await Produk.getProdukExpired(filters);
    const total = await Produk.countProdukExpired({
      search: filters.search,
      jangkaWaktu: filters.jangkaWaktu,
      startDate: filters.startDate,
      endDate: filters.endDate
    });

    const totalPages = validLimit === 'all' ? 1 : Math.ceil(total / validLimit);

    res.status(200).json({
      produkExpired,
      pagination: {
        total,
        totalPages,
        currentPage: validPage,
        perPage: validLimit
      }
    });
  } catch (error) {
    console.error('Gagal mengambil data produk expired:', error);
    res.status(500).json({ 
      message: 'Terjadi kesalahan saat mengambil data produk expired', 
      error: error.message 
    });
  }
};

// Fungsi untuk export PDF produk expired
exports.exportProdukExpiredPdf = async (req, res) => {
  const { 
    jangkaWaktu,
    search = "",
    startDate,
    endDate
  } = req.query;

  try {
    // Ambil data produk expired dari model, tanpa pagination (limit = 'all')
    const filters = {
      limit: 'all', // Selalu gunakan 'all' untuk export PDF
      offset: 0,
      search: search ? String(search).trim() : '',
      jangkaWaktu: jangkaWaktu ? parseInt(jangkaWaktu) : null,
      startDate: startDate ? String(startDate).trim() : null,
      endDate: endDate ? String(endDate).trim() : null
    };

    const produkExpired = await Produk.getProdukExpired(filters);

    // Buat dokumen PDF baru menggunakan PdfTable
    const doc = new PdfTable({ margin: 30, size: 'A4' });
    
    // Atur header respons agar mendownload file PDF
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="LaporanProdukExpired_${new Date().toISOString().split('T')[0]}.pdf"`);

    // Pipe dokumen ke response
    doc.pipe(res);

    // Tambahkan judul dan filter laporan
    doc.fontSize(16).text("Laporan Produk Expired", { align: "center" });
    
    // Tambahkan sub judul filter
    let filterText = '';
    if (startDate && endDate) {
      filterText = `Produk dengan tanggal expired dari ${startDate} hingga ${endDate}`;
    } else if (startDate) {
      filterText = `Produk dengan tanggal expired ${startDate}`;
    } else if (jangkaWaktu) {
      filterText = `Produk akan expired dalam ${jangkaWaktu} hari`;
    } else {
      filterText = 'Semua Produk Expired';
    }
    
    doc.fontSize(12).text(filterText, { align: "center" });
    doc.moveDown(1.5);

    // Header tabel
    const headers = [
      "Exp ID",
      "Nama Produk", 
      "Jumlah",
      "Tanggal Expired",
      "Jangka Waktu (Hari)"
    ];

    // Konversi data produk expired menjadi array sesuai urutan header
    const rows = produkExpired.map(item => [
      item.exp_id,
      item.nama_produk,
      item.jumlah.toString(),
      item.tanggal_expired,
      item.jangka_waktu.toString()
    ]);

    // Gambar tabel menggunakan pdfkit-table
    await doc.table({
      headers: headers,
      rows: rows
    }, {
      prepareHeader: () => {
        doc.font("Helvetica-Bold").fontSize(9);
      },
      prepareRow: (row, i) => {
        doc.font("Helvetica").fontSize(9);
        // Tambahkan pewarnaan berdasarkan jangka waktu
        if (parseFloat(row[4]) <= 0) {
          doc.fillColor('red');
        } else if (parseFloat(row[4]) <= 30) {
          doc.fillColor('orange');
        } else {
          doc.fillColor('black');
        }
      }
    });

    // Finalisasi dokumen
    doc.end();
  } catch (error) {
    console.error("Error generating PDF produk expired:", error);
    if (!res.headersSent) {
      res.status(500).json({ 
        message: "Terjadi kesalahan saat mengekspor PDF produk expired", 
        error: error.message 
      });
    }
  }
};