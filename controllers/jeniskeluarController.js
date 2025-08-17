const JenisKeluar = require('../models/jeniskeluar');

// Fungsi untuk mendapatkan jenis_keluar_id berikutnya
exports.getNextJenisKeluarId = async (req, res) => {
  try {
    const nextId = await JenisKeluar.getNextJenisKeluarId();
    res.status(200).json({ next_jeniskeluar_id: nextId });
  } catch (error) {
    res.status(500).json({ message: 'Terjadi kesalahan saat mengambil ID Jenis Keluar' });
  }
};

// Fungsi untuk menambahkan jenis keluar
exports.createJenisKeluar = async (req, res) => {
  const { id_jeniskeluar, jenis_keluar, fefo } = req.body;

  // Validasi input
  if (!id_jeniskeluar || !jenis_keluar || !fefo) {
    return res.status(400).json({ message: 'ID Jenis Keluar, Nama Jenis Keluar, dan Fefo wajib diisi' });
  }

  try {
    const newJenisKeluar = await JenisKeluar.create(id_jeniskeluar, jenis_keluar, fefo);
    res.status(201).json({
      message: 'Jenis Keluar berhasil ditambahkan',
      id_jeniskeluar: newJenisKeluar.id_jeniskeluar,
      jenis_keluar: newJenisKeluar.jenis_keluar,
      fefo: newJenisKeluar.fefo
    });
  } catch (error) {
    res.status(500).json({ message: 'Terjadi kesalahan saat menambahkan Jenis Keluar' });
  }
};

// Fungsi untuk menampilkan jenis keluar dengan filter, limit, dan page
exports.getJenisKeluarFilter = async (req, res) => {
  const { page = 1, limit = 10 } = req.query;
  const { search = '' } = req.body;
  const offset = (page - 1) * limit;

  try {
    const jenisKeluar = await JenisKeluar.getJenisKeluarFilter({ search, limit, offset });
    const total = await JenisKeluar.countJenisKeluar({ search });
    const totalPages = Math.ceil(total / limit);
    res.status(200).json({
      jenisKeluar,
      pagination: {
        total,
        totalPages,
        currentPage: page,
        perPage: limit
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Terjadi kesalahan saat mengambil data Jenis Keluar' });
  }
};

exports.getJenisKeluarDropdown = async (req, res) => {
  try {
    const jenisKeluarDropdown = await JenisKeluar.getJenisKeluarDropdown();
    res.status(200).json(jenisKeluarDropdown);
  } catch (error) {
    res.status(500).json({ message: 'Terjadi kesalahan saat mengambil data jenis keluar untuk dropdown' });
  }
};

// Fungsi untuk update jenis keluar (hanya update jenis_keluar dan fefo)
exports.updateJenisKeluar = async (req, res) => {
  const { id_jeniskeluar } = req.params;
  const { jenis_keluar, fefo } = req.body;
  if (!id_jeniskeluar || !jenis_keluar || !fefo) {
    return res.status(400).json({ message: 'ID Jenis Keluar, Jenis Keluar, dan Fefo wajib diisi' });
  }
  try {
    const updated = await JenisKeluar.update(id_jeniskeluar, jenis_keluar, fefo);
    res.status(200).json({
      message: 'Jenis Keluar berhasil diperbarui',
      data: updated
    });
  } catch (error) {
    console.error('Gagal mengupdate Jenis Keluar:', error);
    res.status(500).json({ message: 'Terjadi kesalahan saat mengupdate Jenis Keluar' });
  }
};

// Fungsi untuk soft delete jenis keluar
exports.deleteJenisKeluar = async (req, res) => {
  const { id_jeniskeluar } = req.params;
  if (!id_jeniskeluar) {
    return res.status(400).json({ message: 'ID Jenis Keluar wajib diberikan.' });
  }
  try {
    const result = await JenisKeluar.softDelete(id_jeniskeluar);
    res.status(200).json({
      message: 'Jenis Keluar berhasil dihapus (soft delete).',
      data: result
    });
  } catch (error) {
    console.error('Error deleting Jenis Keluar:', error);
    res.status(500).json({ message: 'Terjadi kesalahan saat menghapus Jenis Keluar', error: error.message });
  }
};
