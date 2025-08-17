const Karyawan = require('../models/Karyawan');

// Fungsi untuk mendapatkan karyawan_id berikutnya
exports.getNextKaryawanId = async (req, res) => {
  try {
    const nextId = await Karyawan.getNextKaryawanId();
    res.status(200).json({ next_karyawan_id: nextId });
  } catch (error) {
    res.status(500).json({ message: 'Terjadi kesalahan saat mengambil ID Karyawan' });
  }
};

// Fungsi untuk menambahkan karyawan
exports.createKaryawan = async (req, res) => {
  const { karyawan_id, nama_karyawan, jabatan, no_handphone, alamat, status_karyawan } = req.body;

  // Validasi input
  if (!karyawan_id || !nama_karyawan || !jabatan || !status_karyawan) {
    return res.status(400).json({ message: 'ID Karyawan, Nama Karyawan, Jabatan, dan Status Karyawan wajib diisi' });
  }

  try {
    const newKaryawan = await Karyawan.create(karyawan_id, nama_karyawan, jabatan, no_handphone, alamat, status_karyawan);
    res.status(201).json({
      message: 'Karyawan berhasil ditambahkan',
      karyawan_id: newKaryawan.karyawan_id,
      nama_karyawan: newKaryawan.nama_karyawan,
      jabatan: newKaryawan.jabatan,
      no_handphone: newKaryawan.no_handphone,
      alamat: newKaryawan.alamat,
      status_karyawan: newKaryawan.status_karyawan
    });
  } catch (error) {
    res.status(500).json({ message: 'Terjadi kesalahan saat menambahkan Karyawan' });
  }
};

// Fungsi untuk menampilkan semua karyawan tanpa filter
exports.getAllKaryawan = async (req, res) => {
  try {
    const karyawan = await Karyawan.getAllKaryawan();
    res.status(200).json(karyawan);
  } catch (error) {
    res.status(500).json({ message: 'Terjadi kesalahan saat mengambil data karyawan' });
  }
};

// Fungsi untuk menampilkan karyawan dengan filter, limit, dan page (pencarian berdasarkan nama_karyawan atau jabatan)
exports.getKaryawanFilter = async (req, res) => {
  const { page = 1, limit = 10 } = req.query;  // Pagination dari query string
  const { search = '', status_karyawan = '' } = req.body;  // Search dan filter status_karyawan dari body request

  const offset = (page - 1) * limit;

  try {
    const karyawan = await Karyawan.getKaryawanFilter({ search, status_karyawan, limit, offset });
    const total = await Karyawan.countKaryawan({ search, status_karyawan });
    const totalPages = Math.ceil(total / limit);

    res.status(200).json({
      karyawan,
      pagination: {
        total,
        totalPages,
        currentPage: page,
        perPage: limit
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Terjadi kesalahan saat mengambil data Karyawan' });
  }
};

// Fungsi untuk update karyawan
exports.updateKaryawan = async (req, res) => {
  const { karyawan_id } = req.params;
  const { nama_karyawan, jabatan, no_handphone, alamat } = req.body;
  
  if (!karyawan_id || !nama_karyawan || !jabatan) {
    return res.status(400).json({ message: 'Karyawan ID, Nama Karyawan, dan Jabatan wajib diisi' });
  }
  
  try {
    const updated = await Karyawan.update(karyawan_id, { nama_karyawan, jabatan, no_handphone, alamat });
    res.status(200).json({
      message: 'Karyawan berhasil diperbarui',
      data: updated
    });
  } catch (error) {
    console.error('Gagal mengupdate karyawan:', error);
    res.status(500).json({ message: 'Terjadi kesalahan saat mengupdate karyawan' });
  }
};

// Fungsi untuk soft delete karyawan (ubah status_karyawan menjadi 'Nonaktif')
exports.deleteKaryawan = async (req, res) => {
  const { karyawan_id } = req.params;
  if (!karyawan_id) {
    return res.status(400).json({ message: 'Karyawan ID wajib diberikan.' });
  }
  
  try {
    const result = await Karyawan.softDelete(karyawan_id);
    res.status(200).json({
      message: 'Karyawan berhasil dihapus (soft delete).',
      data: result
    });
  } catch (error) {
    console.error('Error deleting karyawan:', error);
    res.status(500).json({ message: 'Terjadi kesalahan saat menghapus karyawan', error: error.message });
  }
};
