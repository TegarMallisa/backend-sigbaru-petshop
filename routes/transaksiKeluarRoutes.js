// routes/transaksiKeluarRoutes.js
const express = require('express');
const transaksiKeluarController = require('../controllers/transaksiKeluarController');
const authenticate = require('../middlewares/auth'); // Pastikan middleware autentikasi tersedia
const router = express.Router();

// Endpoint untuk mendapatkan ID transaksi keluar berikutnya
router.get('/next-id-keluar', authenticate, transaksiKeluarController.getNextIdKeluar);

// Endpoint untuk membuat transaksi produk keluar
router.post('/add-transaksi-keluar', authenticate, transaksiKeluarController.createTransaksiKeluar);

// Endpoint untuk mengambil semua transaksi produk keluar
router.get('/getall-transaksi-keluar', authenticate, transaksiKeluarController.getAllTransaksiKeluar);

router.get('/detail/:id_keluar', authenticate, transaksiKeluarController.getDetailTransaksiKeluar);

router.get('/fefo-recommendation/:id_keluar', authenticate, transaksiKeluarController.getFefoRecommendation);

module.exports = router;
