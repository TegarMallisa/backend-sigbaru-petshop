// routes/laporanMasukRoutes.js
const express = require('express');
const router = express.Router();
const laporanMasukController = require('../controllers/laporanMasukController');
const authenticate = require('../middlewares/auth');

// Endpoint untuk mengambil laporan transaksi masuk
router.get('/', authenticate, laporanMasukController.getLaporanMasuk);

// Endpoint untuk export PDF (opsional, sebagai placeholder)
router.get('/export-pdf', authenticate, laporanMasukController.exportLaporanMasukPdf);

module.exports = router;
