//routes/masterRoutes.js
const express = require('express');
const kategoriController = require('../controllers/kategoriController');
const satuanController = require('../controllers/satuanController');
const produkController = require('../controllers/produkController');
const jeniskeluarController = require('../controllers/jeniskeluarController');
const karyawanController = require('../controllers/karyawanController');
const supplierController = require('../controllers/supplierController');
const authenticate = require('../middlewares/auth'); // Middleware autentikasi
const router = express.Router();

// ----- Kategori Endpoints -----
router.get('/next-kategori-id', authenticate, kategoriController.getNextKategoriId);
router.post('/kategori', authenticate, kategoriController.createKategori);
router.get('/getkategori', authenticate, kategoriController.getAllKategori);
router.post('/getkategori-filter', authenticate, kategoriController.getKategoriFilter);
router.put('/kategori/:kategori_id', authenticate, kategoriController.updateKategori);
router.delete('/kategori/:kategori_id', authenticate, kategoriController.deleteKategori);

// ----- Satuan Endpoints -----
router.get('/next-satuan-id', authenticate, satuanController.getNextSatuanId);
router.post('/satuan', authenticate, satuanController.createSatuan);
router.get('/getsatuan', authenticate, satuanController.getAllSatuan);
router.post('/getsatuan-filter', authenticate, satuanController.getSatuanFilter);
router.put('/satuan/:satuan_id', authenticate, satuanController.updateSatuan);
router.delete('/satuan/:satuan_id', authenticate, satuanController.deleteSatuan);

// ----- Produk Endpoints -----
router.post('/produk', authenticate, produkController.createProduk);
router.post('/getproduk', authenticate, produkController.getAllProduk);
router.put('/produk/:produk_id', authenticate, produkController.updateProduk);
router.delete('/produk/:produk_id', authenticate, produkController.deleteProduk);
router.get('/next-produk-id', authenticate, produkController.getNextProdukId);
router.get('/detail/:produk_id', authenticate, produkController.getDetailProdukById);
router.get('/getproduk-dropdown', authenticate, produkController.getProdukDropdown);
router.get('/gettotalstok/:produk_id', authenticate, produkController.getTotalStok);
router.get('/getstokdetail/:produk_id', authenticate, produkController.getStokDetail);
router.post('/getproduk-expired', authenticate, produkController.getProdukExpired);
router.get('/export-produk-expired', authenticate, produkController.exportProdukExpiredPdf);

// ----- Jenis Keluar Endpoints -----
router.get('/next-jeniskeluar-id', authenticate, jeniskeluarController.getNextJenisKeluarId);
router.post('/jeniskeluar', authenticate, jeniskeluarController.createJenisKeluar);
router.post('/getjeniskeluar-filter', authenticate, jeniskeluarController.getJenisKeluarFilter);
router.get('/getjeniskeluar-dropdown', authenticate, jeniskeluarController.getJenisKeluarDropdown);
router.put('/jeniskeluar/:id_jeniskeluar', authenticate, jeniskeluarController.updateJenisKeluar);
router.delete('/jeniskeluar/:id_jeniskeluar', authenticate, jeniskeluarController.deleteJenisKeluar);

// ----- Karyawan Endpoints -----
router.get('/next-karyawan-id', authenticate, karyawanController.getNextKaryawanId);
router.post('/karyawan', authenticate, karyawanController.createKaryawan);
router.get('/getallkaryawan', authenticate, karyawanController.getAllKaryawan);
router.post('/getkaryawan-filter', authenticate, karyawanController.getKaryawanFilter);
router.put('/karyawan/:karyawan_id', authenticate, karyawanController.updateKaryawan);
router.delete('/karyawan/:karyawan_id', authenticate, karyawanController.deleteKaryawan);

// ----- Supplier Endpoints -----
router.get('/next-supplier-id', authenticate, supplierController.getNextSupplierId);
router.post('/supplier', authenticate, supplierController.createSupplier);
router.get('/getallsupplier', authenticate, supplierController.getAllSupplier);
router.post('/getsupplier-filter', authenticate, supplierController.getSupplierFilter);
router.put('/supplier/:supplier_id', authenticate, supplierController.updateSupplier);
router.delete('/supplier/:supplier_id', authenticate, supplierController.deleteSupplier);

module.exports = router;
