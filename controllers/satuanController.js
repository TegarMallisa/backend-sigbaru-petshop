const Satuan = require('../models/Satuan');

// Fungsi untuk mendapatkan satuan_id berikutnya
exports.getNextSatuanId = async (req, res) => {
  try {
    const nextId = await Satuan.getNextSatuanId();
    res.status(200).json({ next_satuan_id: nextId });
  } catch (error) {
    res.status(500).json({ message: 'Terjadi kesalahan saat mengambil ID satuan selanjutnya' });
  }
};

// Fungsi untuk menambahkan satuan
exports.createSatuan = async (req, res) => {
  const { satuan_id, nama_satuan } = req.body;

  // Validasi input
  if (!satuan_id || !nama_satuan) {
    return res.status(400).json({ message: 'Satuan ID dan Nama Satuan wajib diisi' });
  }

  try {
    const newSatuan = await Satuan.createWithId(satuan_id, nama_satuan);
    res.status(201).json({
      message: 'Satuan berhasil ditambahkan',
      satuan_id: newSatuan.satuan_id,
      nama_satuan: newSatuan.nama_satuan,
    });
  } catch (error) {
    res.status(500).json({ message: 'Terjadi kesalahan saat menambahkan satuan' });
  }
};

// Fungsi untuk menampilkan semua satuan tanpa filter
exports.getAllSatuan = async (req, res) => {
  try {
    const satuan = await Satuan.getAllSatuan();
    res.status(200).json(satuan);
  } catch (error) {
    res.status(500).json({ message: 'Terjadi kesalahan saat mengambil data satuan' });
  }
};

// Fungsi untuk menampilkan satuan dengan filter, pagination, dan search
exports.getSatuanFilter = async (req, res) => {
  const { page = 1, limit = 10 } = req.query;  // Pagination dari query string
  const { search = '' } = req.body;  // Search dari body request

  const offset = (page - 1) * limit;

  try {
    const satuan = await Satuan.getSatuanFilter({ search, limit, offset });
    const total = await Satuan.countSatuan({ search });

    const totalPages = Math.ceil(total / limit);

    res.status(200).json({
      satuan,
      pagination: {
        total,
        totalPages,
        currentPage: page,
        perPage: limit
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Terjadi kesalahan saat mengambil data satuan' });
  }
};

// Fungsi untuk update satuan (hanya update nama_satuan)
exports.updateSatuan = async (req, res) => {
  const { satuan_id } = req.params;
  const { nama_satuan } = req.body;
  if (!satuan_id || !nama_satuan) {
    return res.status(400).json({ message: 'Semua field wajib diisi (satuan_id dan nama_satuan)' });
  }
  try {
    const updated = await Satuan.update(satuan_id, nama_satuan);
    res.status(200).json({
      message: 'Satuan berhasil diperbarui',
      data: updated
    });
  } catch (error) {
    console.error('Gagal mengupdate satuan:', error);
    res.status(500).json({ message: 'Terjadi kesalahan saat mengupdate satuan' });
  }
};

// Fungsi untuk soft delete satuan
exports.deleteSatuan = async (req, res) => {
  const { satuan_id } = req.params;
  if (!satuan_id) {
    return res.status(400).json({ message: 'Satuan ID wajib diberikan.' });
  }
  try {
    const result = await Satuan.softDelete(satuan_id);
    res.status(200).json({
      message: 'Satuan berhasil dihapus (soft delete).',
      data: result
    });
  } catch (error) {
    console.error('Error deleting satuan:', error);
    res.status(500).json({ message: 'Terjadi kesalahan saat menghapus satuan', error: error.message });
  }
};
