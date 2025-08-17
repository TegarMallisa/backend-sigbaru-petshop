const LaporanKeluar = require('../models/LaporanKeluar');
const PdfTable = require('pdfkit-table');

exports.exportLaporanKeluarPdf = async (req, res) => {
  const { start_date: startDate, end_date: endDate, search = "" } = req.query;

  // Validasi bahwa periode (startDate dan endDate) telah diisi
  if (!startDate || !endDate) {
    return res.status(400).json({ message: "Start date dan end date wajib diisi untuk laporan" });
  }

  try {
    // Ambil seluruh data laporan keluar dalam periode yang diminta dengan limit "all"
    const { rows: laporanData } = await LaporanKeluar.getAllLaporanKeluar({
      limit: "all", // Menggunakan "all" untuk mendapatkan semua data
      offset: 0,
      search,
      startDate,
      endDate
    });
    // Ambil total agregat, misalnya total jumlah keluar dalam periode tersebut
    const totals = await LaporanKeluar.getAggregateTotals({ search, startDate, endDate });

    // Buat dokumen PDF baru menggunakan PdfTable
    const doc = new PdfTable({ margin: 30, size: 'A4' });
    
    // Atur header respons untuk mengunduh file PDF
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="LaporanTransaksiKeluar_${startDate}_${endDate}.pdf"`);

    // Pipe dokumen ke response
    doc.pipe(res);

    // Tambahkan judul dan periode laporan
    doc.fontSize(16).text("Laporan Transaksi Keluar", { align: "center" });
    doc.fontSize(12).text(`Periode: ${startDate} s/d ${endDate}`, { align: "center" });
    doc.moveDown(1.5);

    // Siapkan header tabel
    const headers = [
      "Tanggal Keluar",
      "Exp ID",
      "ID Produk",
      "Nama Produk",
      "Satuan",
      "Jumlah Keluar",
      "Tanggal Expired",
      "Jenis Keluar",
      "Nama Karyawan"
    ];

    // Konversi setiap data laporan (objek) menjadi array sesuai urutan header
    const rows = laporanData.map(row => [
      row.tanggal_keluar,
      row.exp_id,
      row.produk_id,
      row.nama_produk,
      row.nama_satuan || "-",
      row.jumlah_keluar,
      row.tanggal_expired || "-",
      row.jenis_keluar,
      row.nama_karyawan
    ]);

    // Gambar tabel menggunakan metode table dari pdfkit-table
    await doc.table({
      headers: headers,
      rows: rows
    }, {
      prepareHeader: () => {
        doc.font("Helvetica-Bold").fontSize(9);
      },
      prepareRow: (row, i) => {
        doc.font("Helvetica").fontSize(9);
      }
    });

    // Tambahkan jarak kosong sebelum total, lalu tampilkan total agregat tepat di bawah tabel
    doc.moveDown(1);
    doc.font("Helvetica-Bold").fontSize(12)
       .text(`Total Transaksi: ${totals.total_transaksi}`, { align: "right" });
    doc.font("Helvetica-Bold").fontSize(12)
       .text(`Total Jumlah Keluar: ${totals.total_jumlah_keluar}`, { align: "right" });
       
    // Akhiri dokumen
    doc.end();
  } catch (error) {
    console.error("Error generating PDF:", error);
    // Gunakan headersSent untuk menghindari "write after end" error
    if (!res.headersSent) {
      res.status(500).json({ message: "Terjadi kesalahan saat mengekspor PDF", error: error.message });
    }
  }
};

exports.getLaporanKeluar = async (req, res) => {
  const { page = 1, limit = 10, search = "", start_date: startDate, end_date: endDate } = req.query;

  if (!startDate || !endDate) {
    return res.status(400).json({ message: "Start date dan end date wajib diisi sebagai periode laporan" });
  }

  const offset = (page - 1) * limit;

  try {
    const { rows: laporan, totalCount } = await LaporanKeluar.getAllLaporanKeluar({ 
      limit: limit === "all" ? "all" : parseInt(limit), 
      offset, 
      search, 
      startDate, 
      endDate 
    });
    
    const aggregate = await LaporanKeluar.getAggregateTotals({ search, startDate, endDate });
    
    // Hitung total pages hanya jika limit tidak "all"
    const totalPages = limit === "all" ? 1 : Math.ceil(totalCount / parseInt(limit));

    res.status(200).json({
      laporan,
      totals: aggregate,
      pagination: {
        total: totalCount,
        totalPages,
        currentPage: parseInt(page),
        perPage: limit === "all" ? totalCount : parseInt(limit)
      }
    });
  } catch (error) {
    console.error("Error fetching laporan transaksi keluar:", error);
    res.status(500).json({ message: "Terjadi kesalahan saat mengambil data laporan transaksi keluar", error: error.message });
  }
};