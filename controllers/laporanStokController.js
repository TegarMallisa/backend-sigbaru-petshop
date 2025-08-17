const LaporanStok = require('../models/LaporanStok');
const PdfTable = require('pdfkit-table');

exports.exportLaporanStokPdf = async (req, res) => {
  const { start_date: startDate, end_date: endDate, search = "" } = req.query;

  // Validasi periode
  if (!startDate || !endDate) {
    return res.status(400).json({ message: "Start date dan end date wajib diisi untuk laporan stok." });
  }

  try {
    // Ambil data laporan stok dari model, dengan limit "all" untuk mendapatkan semua data
    const laporanData = await LaporanStok.getLaporanStok({
      limit: "all",
      offset: 0,
      search,
      startDate,
      endDate
    });

    // Buat dokumen PDF baru menggunakan PdfTable
    const doc = new PdfTable({ margin: 30, size: 'A4' });
    
    // Atur header respons agar mendownload file PDF
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="LaporanStok_${startDate}_${endDate}.pdf"`);

    // Pipe dokumen ke response
    doc.pipe(res);

    // Tambahkan judul dan periode laporan
    doc.fontSize(16).text("Laporan Stok Produk", { align: "center" });
    doc.fontSize(12).text(`Periode: ${startDate} s/d ${endDate}`, { align: "center" });
    doc.moveDown(1.5);

    // Header tabel
    const headers = [
      "ID Produk",
      "Nama Produk",
      "Satuan",
      "Stok Awal",
      "Jumlah Masuk",
      "Jumlah Keluar",
      "Stok Akhir"
    ];

    // Konversi data laporan menjadi array sesuai urutan header
    const rows = laporanData.map(item => [
      item.produk_id,
      item.nama_produk,
      item.nama_satuan,
      item.stok_awal,
      item.jumlah_masuk,
      item.jumlah_keluar,
      item.stok_akhir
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
      }
    });

    // Tidak ada agregat/ringkasan, jadi kita langsung end
    doc.end();
  } catch (error) {
    console.error("Error generating PDF stok:", error);
    if (!res.headersSent) {
      res.status(500).json({ message: "Terjadi kesalahan saat mengekspor PDF stok", error: error.message });
    }
  }
};

exports.getLaporanStok = async (req, res) => {
  const { page = 1, limit = 10, search = "", start_date: startDate, end_date: endDate } = req.query;
  
  if (!startDate || !endDate) {
    return res.status(400).json({ message: "Start date dan end date wajib diisi sebagai periode laporan" });
  }
  
  const offset = (page - 1) * limit;
  
  try {
    const laporan = await LaporanStok.getLaporanStok({ 
      limit: limit === "all" ? "all" : parseInt(limit), 
      offset: parseInt(offset), 
      search, 
      startDate, 
      endDate 
    });
    const totalRows = await LaporanStok.countLaporanStok({ search });
    const totalPages = limit === "all" ? 1 : Math.ceil(totalRows / limit);
    
    res.status(200).json({
      laporan,
      pagination: {
        total: totalRows,
        totalPages,
        currentPage: parseInt(page),
        perPage: limit === "all" ? totalRows : parseInt(limit)
      }
    });
  } catch (error) {
    console.error("Error fetching laporan stok:", error);
    res.status(500).json({ message: "Terjadi kesalahan saat mengambil laporan stok", error: error.message });
  }
};