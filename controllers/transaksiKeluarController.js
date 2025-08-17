const TransaksiKeluar = require('../models/TransaksiKeluar');
const DetailProdukKeluar = require('../models/DetailProdukKeluar');
const ExpiredBatch = require('../models/ExpiredBatch');
const db = require('../config/db');

// Mengambil ID keluar berikutnya
exports.getNextIdKeluar = async (req, res) => {
  try {
    const nextId = await TransaksiKeluar.getNextIdKeluar();
    res.status(200).json({ next_id_keluar: nextId });
  } catch (error) {
    res.status(500).json({ message: 'Terjadi kesalahan saat mengambil ID Keluar', error: error.message });
  }
};

// Mengambil rekomendasi FEFO berdasarkan transaksi keluar
exports.getFefoRecommendation = async (req, res) => {
  const { id_keluar } = req.params;
  
  try {
    const [rows] = await db.execute(`
      SELECT 
        dpk.produk_id,
        p.nama_produk,
        dpk.exp_id,
        eb.tanggal_expired,
        DATE_FORMAT(eb.tanggal_expired, '%d/%m/%Y') AS tanggal_expired_formatted
      FROM detailprodukkeluar dpk
      JOIN produk p ON dpk.produk_id = p.produk_id
      JOIN expiredbatch eb ON dpk.exp_id = eb.exp_id
      WHERE dpk.id_keluar = ?
    `, [id_keluar]);
    
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Transaksi tidak ditemukan' });
    }
    
    res.status(200).json(rows);
  } catch (error) {
    console.error('Error fetching FEFO recommendation:', error);
    res.status(500).json({ message: 'Terjadi kesalahan saat mengambil rekomendasi FEFO', error: error.message });
  }
};

// Membuat transaksi produk keluar dengan dukungan FEFO
exports.createTransaksiKeluar = async (req, res) => {
  const { id_keluar, tanggal_keluar, karyawan_id, id_jeniskeluar, details } = req.body;
  
  if (!id_keluar || !tanggal_keluar || !karyawan_id || !id_jeniskeluar || !details || details.length === 0) {
    return res.status(400).json({ message: 'Semua data harus diisi dengan benar' });
  }
  
  try {
    await TransaksiKeluar.createTransaksiKeluar(id_keluar, tanggal_keluar, karyawan_id, id_jeniskeluar);
    
    const [rowsJenis] = await db.execute(
      "SELECT fefo FROM jeniskeluar WHERE id_jeniskeluar = ?",
      [id_jeniskeluar]
    );
    if (rowsJenis.length === 0) {
      return res.status(400).json({ message: 'Jenis Keluar tidak ditemukan' });
    }
    const fefoValue = rowsJenis[0].fefo;

    const usedExpIds = [];
    
    for (const detail of details) {
      const { produk_id, jumlah_keluar, exp_id: inputExpId } = detail;
      let remainingQty = Number(jumlah_keluar);

      if (fefoValue === 'aktif') {
        while (remainingQty > 0) {
          const [batchRows] = await db.execute(
            "SELECT exp_id, jumlah FROM expiredbatch WHERE produk_id = ? AND jumlah > tanggal_expired >= CURDATE() ORDER BY DATEDIFF(tanggal_expired, CURDATE()) ASC LIMIT 1",
            [produk_id]
          );
          if (batchRows.length === 0) {
            return res.status(400).json({ message: `Stok tidak mencukupi untuk produk ${produk_id}` });
          }
          const batch = batchRows[0];
          const availableInBatch = Number(batch.jumlah);
          const qtyToDeduct = remainingQty <= availableInBatch ? remainingQty : availableInBatch;

          await ExpiredBatch.decrementExpiredBatch(batch.exp_id, qtyToDeduct);

          const id_detailkeluar = await DetailProdukKeluar.getNextIdDetailKeluar();
          await DetailProdukKeluar.createDetailProdukKeluar(id_detailkeluar, id_keluar, produk_id, batch.exp_id, qtyToDeduct);
          
          usedExpIds.push(batch.exp_id);

          remainingQty -= qtyToDeduct;
        }
      } else {
        if (!inputExpId) {
          return res.status(400).json({ message: `Exp ID harus diinputkan untuk produk ${produk_id} karena FEFO nonaktif` });
        }
        const [batchRows] = await db.execute(
          "SELECT jumlah FROM expiredbatch WHERE exp_id = ? AND produk_id = ?",
          [inputExpId, produk_id]
        );
        if (batchRows.length === 0) {
          return res.status(400).json({ message: `Expired batch ${inputExpId} tidak ditemukan untuk produk ${produk_id}` });
        }
        const availableStock = Number(batchRows[0].jumlah);
        if (availableStock < remainingQty) {
          return res.status(400).json({ message: `Stok pada expired batch ${inputExpId} tidak mencukupi untuk produk ${produk_id}` });
        }
        await ExpiredBatch.decrementExpiredBatch(inputExpId, remainingQty);
        const id_detailkeluar = await DetailProdukKeluar.getNextIdDetailKeluar();
        await DetailProdukKeluar.createDetailProdukKeluar(id_detailkeluar, id_keluar, produk_id, inputExpId, remainingQty);
        
        usedExpIds.push(inputExpId);
      }
    }
    
    const [produkData] = await db.execute(`
      SELECT 
        dpk.produk_id,
        p.nama_produk,
        dpk.exp_id,
        dpk.jumlah_keluar,
        DATE_FORMAT(eb.tanggal_expired, '%d/%m/%Y') AS tanggal_expired
      FROM detailprodukkeluar dpk
      JOIN produk p ON dpk.produk_id = p.produk_id
      JOIN expiredbatch eb ON dpk.exp_id = eb.exp_id
      WHERE dpk.id_keluar = ?
    `, [id_keluar]);
    
    res.status(201).json({ 
      message: 'Transaksi Produk Keluar berhasil disimpan', 
      id_keluar,
      fefoData: produkData
    });
  } catch (error) {
    console.error('Error in createTransaksiKeluar:', error);
    res.status(500).json({ message: 'Terjadi kesalahan saat menyimpan transaksi produk keluar', error: error.message });
  }
};

// Mengambil semua transaksi produk keluar dengan filtering dan pagination
exports.getAllTransaksiKeluar = async (req, res) => {
  const { 
    page = 1, 
    limit = 10, 
    search = '', 
    start_date: startDate, 
    end_date: endDate,
    sort_by: sortBy = 'id_keluar',
    sort_order: sortOrder = 'ASC'
  } = req.query;
  
  const offset = (page - 1) * limit;
  
  try {
    const transactions = await TransaksiKeluar.getAllTransaksiKeluar({ 
      limit, 
      offset, 
      search, 
      startDate, 
      endDate,
      sortBy,
      sortOrder
    });
    const total = await TransaksiKeluar.countTransaksiKeluar(search, startDate, endDate);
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
    console.error('Error fetching transaksi keluar:', error);
    res.status(500).json({ message: 'Terjadi kesalahan saat mengambil data transaksi keluar', error: error.message });
  }
};

// Mengambil detail transaksi produk keluar berdasarkan ID
exports.getDetailTransaksiKeluar = async (req, res) => {
  const { id_keluar } = req.params;
  const { page = 1, limit = 10, search = '' } = req.query;
  const offset = (page - 1) * limit;
  
  try {
    const transaksi = await TransaksiKeluar.getDetailTransaksiKeluar(id_keluar, { 
      limit, 
      offset, 
      search 
    });
    
    if (!transaksi) {
      return res.status(404).json({ message: 'Transaksi tidak ditemukan' });
    }
    
    transaksi.pagination.currentPage = Number(page);
    
    res.status(200).json(transaksi);
  } catch (error) {
    console.error('Error fetching detail transaksi keluar:', error);
    res.status(500).json({ message: 'Terjadi kesalahan saat mengambil detail transaksi keluar', error: error.message });
  }
};