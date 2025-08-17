const express = require('express');
const transaksiMasukController = require('../controllers/transaksiMasukController');
const authenticate = require('../middlewares/auth'); // Middleware autentikasi
const router = express.Router();

// Endpoint untuk mendapatkan ID transaksi masuk berikutnya
router.get('/next-id-masuk', authenticate, transaksiMasukController.getNextIdMasuk);

// Endpoint untuk membuat transaksi produk masuk
router.post('/add-transaksi-masuk', authenticate, transaksiMasukController.createTransaksiMasuk);

// Endpoint untuk menampilkan semua transaksi produk masuk
router.get('/getall-transaksi-masuk', authenticate, transaksiMasukController.getAllTransaksiMasuk);

// Endpoint untuk menampilkan semua detail transaksi produk masuk
router.get('/detail/:id_masuk', authenticate, transaksiMasukController.getDetailTransaksiMasuk);

module.exports = router;
