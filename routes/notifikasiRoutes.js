const express = require('express');
const notifikasiController = require('../controllers/notifikasiController');
const router = express.Router();

// Route untuk notifikasi
router.get('/', notifikasiController.getAllNotifikasi);
router.get('/unread-count', notifikasiController.getUnreadCount);
router.get('/:notifikasi_id', notifikasiController.getNotifikasiById);
router.put('/mark-read/:notifikasi_id', notifikasiController.markAsRead);
router.put('/mark-all-read', notifikasiController.markAllAsRead);
router.delete('/:notifikasi_id', notifikasiController.deleteNotifikasi);
router.delete('/', notifikasiController.deleteAllNotifikasi);
router.post('/check', notifikasiController.checkAndCreateNotifications);

// Route untuk mengirim notifikasi WhatsApp
router.post('/send-whatsapp/:notifikasi_id', notifikasiController.sendWhatsAppNotification);

// Route untuk mengirim pesan WhatsApp kustom
router.post('/send-custom-whatsapp', notifikasiController.sendCustomWhatsAppNotification);

// Route untuk mengirim notifikasi WhatsApp ke semua user
router.post('/send-whatsapp-all-users/:notifikasi_id', notifikasiController.sendWhatsAppToAllUsers);

// Route baru untuk notifikasi yang ditambahkan
router.post('/send-expired-report', notifikasiController.sendExpiredProductsReport);
router.post('/create-for-users', notifikasiController.createNotificationForUsers);

module.exports = router;