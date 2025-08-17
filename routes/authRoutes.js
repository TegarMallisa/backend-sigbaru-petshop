const express = require('express');
const authController = require('../controllers/authController');
const authenticate = require('../middlewares/auth');  // Memasukkan middleware untuk autentikasi
const router = express.Router();

router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/logout', authController.logout);

// Tambahkan route untuk menampilkan data user login
router.get('/me', authenticate, authController.getUserInfo);  // Endpoint baru untuk mendapatkan informasi user

// Endpoint untuk menampilkan semua data user
router.get('/users', authenticate, authController.getAllUsers);

// Endpoint untuk mendapatkan user_id berikutnya
router.get('/next-user-id', authenticate, authController.getNextUserId);

// Endpoint untuk update user (tanpa mengubah password)
router.put('/user/:user_id', authenticate, authController.updateUser);

// Endpoint untuk delete user
router.delete('/user/:user_id', authenticate, authController.deleteUser);

module.exports = router;
