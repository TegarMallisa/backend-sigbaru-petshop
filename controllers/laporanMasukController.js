const LaporanMasuk = require('../models/LaporanMasuk');
const PdfTable = require('pdfkit-table');

exports.exportLaporanMasukPdf = async (req, res) => {
  const { start_date: startDate, end_date: endDate, search = "" } = req.query;

  // Validasi periode
  if (!startDate || !endDate) {
    return res.status(400).json({ message: "Start date dan end date wajib diisi untuk laporan" });
  }

  try {
    // Ambil data laporan berdasarkan periode (tanpa pagination: ambil seluruh data dalam periode)
    // Gunakan limit 'all' untuk mendapatkan semua data
    const laporanData = await LaporanMasuk.getAllLaporan({
      limit: 'all',
      offset: 0,
      search,
      startDate,
      endDate
    });
    const totals = await LaporanMasuk.getAggregateTotals({ startDate, endDate, search });

    // Buat dokumen PDF dengan pdfkit-table sebagai gantinya dari PDFDocument standar
    const doc = new PdfTable({ margin: 30, size: 'A4' });
    
    // Atur header respons untuk mengirim file PDF
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="LaporanTransaksiMasuk_${startDate}_${endDate}.pdf"`);

    // Pipe dokumen ke respons
    doc.pipe(res);
    
    // Tambahkan judul laporan
    doc.fontSize(16).text("Laporan Transaksi Masuk", { align: "center" });
    doc.fontSize(12).text(`Periode: ${startDate} s/d ${endDate}`, { align: "center" });
    doc.moveDown(1.5);
    
    // Siapkan header tabel
    const headers = [
      "Tanggal Masuk",
      "ID Masuk",
      "ID Produk",
      "Nama Produk",
      "Satuan",
      "Jumlah Masuk",
      "Harga Beli",
      "Sub Total",
      "Supplier",
      "Penerima"
    ];
    // Konversi data laporan dari objek ke array (sesuai urutan header)
    const rows = laporanData.map(row => [
      row.tanggal_masuk,
      row.id_masuk,
      row.produk_id,
      row.nama_produk,
      row.nama_satuan || "-",
      row.jumlah_masuk,
      row.harga_beli,
      row.sub_total,
      row.nama_supplier,
      row.penerima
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

    // Tambahkan informasi total langsung di bawah tabel (bukan di halaman baru)
    doc.moveDown(1);
    doc.font("Helvetica-Bold").fontSize(12)
       .text(`Total Produk: ${totals.total_produk}`, { align: "right" })
       .moveDown(0.5)
       .text(`Total Harga: Rp ${totals.total_harga}`, { align: "right" });
    
    doc.end();
  } catch (error) {
    console.error("Error generating PDF:", error);
    res.status(500).json({ message: "Terjadi kesalahan saat mengekspor PDF", error: error.message });
  }
};

exports.getLaporanMasuk = async (req, res) => {
  const { 
    page = 1, 
    limit = 10, 
    search = "", 
    start_date: startDate, 
    end_date: endDate,
    sort_field: sortField = "tanggal_masuk",
    sort_direction: sortDirection = "asc"
  } = req.query;

  // Pastikan periode (startDate dan endDate) telah diisi
  if (!startDate || !endDate) {
    return res.status(400).json({ message: "Start date dan end date wajib diisi sebagai periode laporan" });
  }

  try {
    // Cek jika limit adalah 'all'
    const limitValue = limit === 'all' ? 'all' : parseInt(limit);
    const offsetValue = (parseInt(page) - 1) * (limitValue === 'all' ? 0 : limitValue);
    
    const laporan = await LaporanMasuk.getAllLaporan({ 
      limit: limitValue, 
      offset: offsetValue, 
      search, 
      startDate, 
      endDate,
      sortField,
      sortDirection 
    });
    
    const totalRows = await LaporanMasuk.countLaporan({ search, startDate, endDate });
    const aggregate = await LaporanMasuk.getAggregateTotals({ startDate, endDate, search });
    
    // Kalkulasi pagination info
    const totalPages = limitValue === 'all' ? 1 : Math.ceil(totalRows / limitValue);
    
    res.status(200).json({
      laporan,
      totals: aggregate,
      pagination: {
        total: totalRows,
        totalPages,
        currentPage: parseInt(page),
        perPage: limitValue === 'all' ? totalRows : limitValue
      }
    });
  } catch (error) {
    console.error('Error fetching laporan transaksi masuk:', error);
    res.status(500).json({ message: 'Terjadi kesalahan saat mengambil data laporan transaksi masuk', error: error.message });
  }
};