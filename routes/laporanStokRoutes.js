const express = require('express');
const router = express.Router();
const laporanStokController = require('../controllers/laporanStokController');
const authenticate = require('../middlewares/auth');

router.get('/', authenticate, laporanStokController.getLaporanStok);

// Endpoint GET untuk export PDF
router.get('/export-pdf', authenticate, laporanStokController.exportLaporanStokPdf);

module.exports = router;
