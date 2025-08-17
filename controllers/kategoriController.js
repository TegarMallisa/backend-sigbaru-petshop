const Kategori = require('../models/Kategori');

// Fungsi untuk mendapatkan kategori_id berikutnya
exports.getNextKategoriId = async (req, res) => {
  try {
    const nextId = await Kategori.getNextKategoriId();
    res.status(200).json({ next_kategori_id: nextId });
  } catch (error) {
    res.status(500).json({ message: 'Terjadi kesalahan saat mengambil ID kategori selanjutnya' });
  }
};

// Fungsi untuk menambahkan kategori
exports.createKategori = async (req, res) => {
  const { kategori_id, nama_kategori } = req.body;

  // Validasi input
  if (!kategori_id || !nama_kategori) {
    return res.status(400).json({ message: 'Kategori ID dan Nama Kategori wajib diisi' });
  }

  try {
    const newKategori = await Kategori.createWithId(kategori_id, nama_kategori);
    res.status(201).json({
      message: 'Kategori berhasil ditambahkan',
      kategori_id: newKategori.kategori_id,
      nama_kategori: newKategori.nama_kategori,
    });
  } catch (error) {
    res.status(500).json({ message: 'Terjadi kesalahan saat menambahkan kategori' });
  }
};

// Fungsi untuk menampilkan semua kategori tanpa filter (semua kategori)
exports.getAllKategori = async (req, res) => {
  try {
    const kategori = await Kategori.getAllKategori();
    res.status(200).json(kategori);
  } catch (error) {
    res.status(500).json({ message: 'Terjadi kesalahan saat mengambil data kategori' });
  }
};

// Fungsi untuk menampilkan kategori dengan pagination dan search
exports.getKategoriFilter = async (req, res) => {
  const { page = 1, limit = 10 } = req.query;  // Pagination dari query string
  const { search = '' } = req.body;  // Search dari body request

  const offset = (page - 1) * limit;

  try {
    const categories = await Kategori.getKategoriFilter({ search, limit, offset });
    const total = await Kategori.countKategori({ search });

    const totalPages = Math.ceil(total / limit);

    res.status(200).json({
      kategori: categories,
      pagination: {
        total,
        totalPages,
        currentPage: page,
        perPage: limit
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Terjadi kesalahan saat mengambil data kategori' });
  }
};

// New Endpoint: PUT /api/master/kategori/:kategori_id untuk update
exports.updateKategori = async (req, res) => {
  const { kategori_id } = req.params;
  const { nama_kategori } = req.body;
  if (!kategori_id || !nama_kategori) {
    return res.status(400).json({ message: 'Semua field wajib diisi (kategori_id dan nama_kategori)' });
  }
  try {
    const updated = await Kategori.update(kategori_id, nama_kategori);
    res.status(200).json({
      message: 'Kategori berhasil diperbarui',
      data: updated
    });
  } catch (error) {
    console.error('Gagal mengupdate kategori:', error);
    res.status(500).json({ message: 'Terjadi kesalahan saat mengupdate kategori' });
  }
};

// New Endpoint: DELETE /api/master/kategori/:kategori_id untuk soft delete
exports.deleteKategori = async (req, res) => {
  const { kategori_id } = req.params;
  if (!kategori_id) {
    return res.status(400).json({ message: 'Kategori ID wajib diberikan.' });
  }
  try {
    const result = await Kategori.softDelete(kategori_id);
    res.status(200).json({
      message: 'Kategori berhasil dihapus (soft delete).',
      data: result
    });
  } catch (error) {
    console.error('Error deleting kategori:', error);
    res.status(500).json({ message: 'Terjadi kesalahan saat menghapus kategori', error: error.message });
  }
};