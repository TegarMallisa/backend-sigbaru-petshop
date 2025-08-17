// File: routes/stockOpnameRoutes.js
const express = require('express');
const router = express.Router();
const stockOpnameController = require('../controllers/stockOpnameController');
const authenticate = require('../middlewares/auth');

router.get('/next-id-opname', authenticate, stockOpnameController.getNextOpnameId);
router.post('/create-stockopname', authenticate, stockOpnameController.createStockOpname);
router.get('/getall-stockopname', authenticate, stockOpnameController.getAllStockOpname);
router.delete('/:id', authenticate, stockOpnameController.deleteStockOpname);
router.get('/detail/:id', authenticate, stockOpnameController.getDetailStockOpname);
router.put('/update-stockopname', authenticate, stockOpnameController.updateStockOpname);

module.exports = router;
