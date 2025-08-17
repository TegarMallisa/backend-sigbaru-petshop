const express = require('express');
const dashboardController = require('../controllers/dashboardController');
const authenticate = require('../middlewares/auth'); // Middleware autentikasi

const router = express.Router();

// Endpoint untuk mendapatkan data dashboard
router.get('/', authenticate, dashboardController.getDashboardData);

// Endpoint untuk data transaksi bulanan
router.get('/monthly-transactions', authenticate, dashboardController.getMonthlyTransactions);

router.get('/expired-products', authenticate, dashboardController.getExpiredProducts)

module.exports = router;