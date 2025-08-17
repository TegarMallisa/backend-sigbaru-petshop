const Supplier = require('../models/Supplier');

// Fungsi untuk mendapatkan supplier_id berikutnya
exports.getNextSupplierId = async (req, res) => {
  try {
    const nextId = await Supplier.getNextSupplierId();
    res.status(200).json({ next_supplier_id: nextId });
  } catch (error) {
    res.status(500).json({ message: 'Terjadi kesalahan saat mengambil ID Supplier' });
  }
};

// Fungsi untuk menambahkan supplier
exports.createSupplier = async (req, res) => {
  const { supplier_id, nama_supplier, alamat_supplier, telepon_supplier, status } = req.body;

  // Validasi input
  if (!supplier_id || !nama_supplier || !status) {
    return res.status(400).json({ message: 'Supplier ID, Nama Supplier, dan Status wajib diisi' });
  }

  try {
    const newSupplier = await Supplier.create(supplier_id, nama_supplier, alamat_supplier, telepon_supplier, status);
    res.status(201).json({
      message: 'Supplier berhasil ditambahkan',
      supplier_id: newSupplier.supplier_id,
      nama_supplier: newSupplier.nama_supplier,
      alamat_supplier: newSupplier.alamat_supplier,
      telepon_supplier: newSupplier.telepon_supplier,
      status: newSupplier.status
    });
  } catch (error) {
    res.status(500).json({ message: 'Terjadi kesalahan saat menambahkan Supplier' });
  }
};

// Fungsi untuk menampilkan semua supplier tanpa filter
exports.getAllSupplier = async (req, res) => {
  try {
    const supplier = await Supplier.getAllSupplier();
    res.status(200).json(supplier);
  } catch (error) {
    res.status(500).json({ message: 'Terjadi kesalahan saat mengambil data Supplier' });
  }
};

// Fungsi untuk menampilkan supplier dengan filter, limit, dan page
exports.getSupplierFilter = async (req, res) => {
  const { page = 1, limit = 10 } = req.query; // Pagination dari query string
  const { search = '', status = '' } = req.body; // Search dan filter status dari body request

  const offset = (page - 1) * limit;

  try {
    const supplier = await Supplier.getSupplierFilter({ search, status, limit, offset });
    const total = await Supplier.countSupplier({ search, status });
    const totalPages = Math.ceil(total / limit);

    res.status(200).json({
      supplier,
      pagination: {
        total,
        totalPages,
        currentPage: page,
        perPage: limit
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Terjadi kesalahan saat mengambil data Supplier' });
  }
};

// Fungsi untuk update supplier
exports.updateSupplier = async (req, res) => {
  const { supplier_id } = req.params;
  const { nama_supplier, alamat_supplier, telepon_supplier } = req.body;
  if (!supplier_id || !nama_supplier) {
    return res.status(400).json({ message: 'Supplier ID dan Nama Supplier wajib diisi' });
  }
  try {
    const updated = await Supplier.update(supplier_id, { nama_supplier, alamat_supplier, telepon_supplier });
    res.status(200).json({
      message: 'Supplier berhasil diperbarui',
      data: updated
    });
  } catch (error) {
    console.error('Gagal mengupdate supplier:', error);
    res.status(500).json({ message: 'Terjadi kesalahan saat mengupdate supplier' });
  }
};

// Fungsi untuk soft delete supplier (ubah status dari 'Aktif' menjadi 'Nonaktif')
exports.deleteSupplier = async (req, res) => {
  const { supplier_id } = req.params;
  if (!supplier_id) {
    return res.status(400).json({ message: 'Supplier ID wajib diberikan.' });
  }
  try {
    const result = await Supplier.softDelete(supplier_id);
    res.status(200).json({
      message: 'Supplier berhasil dihapus (soft delete).',
      data: result
    });
  } catch (error) {
    console.error('Error deleting supplier:', error);
    res.status(500).json({ message: 'Terjadi kesalahan saat menghapus supplier', error: error.message });
  }
};
