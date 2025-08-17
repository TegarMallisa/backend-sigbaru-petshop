const TransaksiMasuk = require('../models/TransaksiMasuk');
const DetailProdukMasuk = require('../models/DetailProdukMasuk');
const ExpiredBatch = require('../models/ExpiredBatch');
const db = require('../config/db');

// Mendapatkan ID Transaksi Masuk berikutnya
exports.getNextIdMasuk = async (req, res) => {
  try {
    const nextId = await TransaksiMasuk.getNextIdMasuk();
    res.status(200).json({ next_id_masuk: nextId });
  } catch (error) {
    res.status(500).json({ message: 'Terjadi kesalahan saat mengambil ID Transaksi Masuk' });
  }
};

// Mengambil semua data transaksi masuk dengan pagination, search, dan filter
exports.getAllTransaksiMasuk = async (req, res) => {
  const { 
    page = 1, 
    limit = 10, 
    search = '',
    start_date: startDate,
    end_date: endDate,
    sort_by: sortBy = 'id_masuk',
    sort_order: sortOrder = 'ASC'
  } = req.query;

  if (startDate && !/^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
    return res.status(400).json({ message: 'Format tanggal tidak valid' });
  }

  if (endDate && !/^\d{4}-\d{2}-\d{2}$/.test(endDate)) {
    return res.status(400).json({ message: 'Format tanggal tidak valid' });
  }

  const offset = (page - 1) * limit;

  try {
    const transactions = await TransaksiMasuk.getAllTransaksiMasuk({
      limit,
      offset,
      search,
      startDate,
      endDate,
      sortBy,
      sortOrder
    });
    
    const total = await TransaksiMasuk.countTransaksiMasuk(search, startDate, endDate);
    const totalPages = Math.ceil(total / limit);

    res.status(200).json({
      transactions,
      pagination: {
        total,
        totalPages,
        currentPage: parseInt(page),
        perPage: parseInt(limit)
      }
    });
    
  } catch (error) {
    console.error('Error fetching transactions:', error);
    res.status(500).json({ message: 'Terjadi kesalahan saat mengambil data transaksi' });
  }
};

// Membuat transaksi produk masuk baru dengan detail produk dan expired batch
exports.createTransaksiMasuk = async (req, res) => {
  const { id_masuk, tanggal_masuk, karyawan_id, supplier_id, total, details } = req.body;

  if (!id_masuk || !tanggal_masuk || !karyawan_id || !supplier_id || !total || !details || details.length === 0) {
    return res.status(400).json({ message: 'Semua data harus diisi dengan benar' });
  }

  try {
    const transaksiMasuk = await TransaksiMasuk.createTransaksiMasuk(id_masuk, tanggal_masuk, karyawan_id, supplier_id, total);

    const expBatchDetails = [];
    
    for (const detail of details) {
      const { produk_id, jumlah_masuk, harga_beli, tanggal_expired } = detail;

      const sub_total = jumlah_masuk * harga_beli;

      const detailMasuk = await DetailProdukMasuk.createDetailProdukMasuk(id_masuk, produk_id, jumlah_masuk, harga_beli, sub_total);

      const [rows] = await db.execute(
        'SELECT exp_id, jumlah FROM expiredbatch WHERE produk_id = ? AND tanggal_expired = ?',
        [produk_id, tanggal_expired]
      );
      
      let exp_id;
      
      if (rows.length > 0) {
        const currentQuantity = rows[0].jumlah;
        const newQuantity = currentQuantity + jumlah_masuk;
        exp_id = rows[0].exp_id;
        await db.execute('UPDATE expiredbatch SET jumlah = ? WHERE exp_id = ?', [newQuantity, exp_id]);
      } else {
        exp_id = await ExpiredBatch.getNextExpId();
        await db.execute(
          'INSERT INTO expiredbatch (exp_id, produk_id, jumlah, tanggal_expired) VALUES (?, ?, ?, ?)', 
          [exp_id, produk_id, jumlah_masuk, tanggal_expired]
        );
      }
      
      const [produkData] = await db.execute('SELECT nama_produk FROM produk WHERE produk_id = ?', [produk_id]);
      const nama_produk = produkData[0]?.nama_produk || '';
      
      expBatchDetails.push({
        exp_id,
        produk_id,
        nama_produk,
        jumlah_masuk,
        tanggal_expired
      });
    }

    res.status(201).json({
      message: 'Transaksi Masuk berhasil disimpan',
      id_masuk,
      total,
      exp_batch_details: expBatchDetails
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Terjadi kesalahan saat menyimpan transaksi masuk' });
  }
};

// Mengambil detail transaksi masuk berdasarkan ID dengan pagination
exports.getDetailTransaksiMasuk = async (req, res) => {
  const { id_masuk } = req.params;
  const { 
    page = 1, 
    limit = 10
  } = req.query;
  
  const offset = (page - 1) * limit;

  try {
    const transaksi = await TransaksiMasuk.getDetailById(id_masuk);
    
    if (!transaksi) {
      return res.status(404).json({ message: 'Transaksi tidak ditemukan' });
    }

    const details = await TransaksiMasuk.getDetailProdukMasuk(id_masuk, { 
      limit,
      offset
    });
    
    const total = await TransaksiMasuk.countDetailProdukMasuk(id_masuk);
    const totalPages = Math.ceil(total / limit);

    const response = {
      ...transaksi,
      details,
      pagination: {
        total,
        totalPages,
        currentPage: parseInt(page),
        perPage: parseInt(limit)
      }
    };

    res.status(200).json(response);
  } catch (error) {
    console.error('Error fetching transaction details:', error);
    res.status(500).json({ message: 'Terjadi kesalahan saat mengambil detail transaksi' });
  }
};