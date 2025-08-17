// routes/laporanKeluarRoutes.js
const express = require('express');
const router = express.Router();
const laporanKeluarController = require('../controllers/laporanKeluarController');
const authenticate = require('../middlewares/auth');

// Endpoint untuk mengambil laporan transaksi keluar
router.get('/', authenticate, laporanKeluarController.getLaporanKeluar);

// Endpoint untuk export PDF (opsional, sebagai placeholder)
router.get('/export-pdf', authenticate, laporanKeluarController.exportLaporanKeluarPdf);

module.exports = router;
