// controllers/notifikasiController.js
const Notifikasi = require('../models/Notifikasi');

// Mendapatkan semua notifikasi untuk user tertentu
exports.getAllNotifikasi = async (req, res) => {
  try {
    const { limit = 10, offset = 0, user_id } = req.query;
    
    if (!user_id) {
      return res.status(400).json({ message: 'Parameter user_id diperlukan' });
    }
    
    const notifikasi = await Notifikasi.getAllForUser(user_id, parseInt(limit), parseInt(offset));
    const unreadCount = await Notifikasi.getUnreadCountForUser(user_id);
    
    res.status(200).json({
      notifikasi,
      unreadCount
    });
  } catch (error) {
    console.error('Error getting notifikasi:', error);
    res.status(500).json({ message: 'Terjadi kesalahan saat mengambil notifikasi' });
  }
};

// Mendapatkan jumlah notifikasi yang belum dibaca
exports.getUnreadCount = async (req, res) => {
  try {
    const { user_id } = req.query;
    
    if (!user_id) {
      return res.status(400).json({ message: 'Parameter user_id diperlukan' });
    }
    
    const count = await Notifikasi.getUnreadCountForUser(user_id);
    res.status(200).json({ unreadCount: count });
  } catch (error) {
    console.error('Error getting unread count:', error);
    res.status(500).json({ message: 'Terjadi kesalahan saat mengambil jumlah notifikasi' });
  }
};

// Menandai notifikasi sebagai telah dibaca
exports.markAsRead = async (req, res) => {
  try {
    const { notifikasi_id } = req.params;
    const { user_id } = req.body;
    
    if (!user_id) {
      return res.status(400).json({ message: 'Parameter user_id diperlukan' });
    }
    
    await Notifikasi.markAsReadForUser(notifikasi_id, user_id);
    res.status(200).json({ message: 'Notifikasi berhasil ditandai telah dibaca' });
  } catch (error) {
    console.error('Error marking notification as read:', error);
    res.status(500).json({ message: 'Terjadi kesalahan saat menandai notifikasi' });
  }
};

// Menandai semua notifikasi sebagai telah dibaca
exports.markAllAsRead = async (req, res) => {
  try {
    const { user_id } = req.body;
    
    if (!user_id) {
      return res.status(400).json({ message: 'Parameter user_id diperlukan' });
    }
    
    await Notifikasi.markAllAsReadForUser(user_id);
    res.status(200).json({ message: 'Semua notifikasi berhasil ditandai telah dibaca' });
  } catch (error) {
    console.error('Error marking all notifications as read:', error);
    res.status(500).json({ message: 'Terjadi kesalahan saat menandai semua notifikasi' });
  }
};

// Menghapus notifikasi
exports.deleteNotifikasi = async (req, res) => {
  try {
    const { notifikasi_id } = req.params;
    const { user_id } = req.body;
    
    if (!user_id) {
      return res.status(400).json({ message: 'Parameter user_id diperlukan' });
    }
    
    await Notifikasi.deleteForUser(notifikasi_id, user_id);
    res.status(200).json({ message: 'Notifikasi berhasil dihapus' });
  } catch (error) {
    console.error('Error deleting notification:', error);
    res.status(500).json({ message: 'Terjadi kesalahan saat menghapus notifikasi' });
  }
};

// Menghapus semua notifikasi
exports.deleteAllNotifikasi = async (req, res) => {
  try {
    const { user_id } = req.body;
    
    if (!user_id) {
      return res.status(400).json({ message: 'Parameter user_id diperlukan' });
    }
    
    await Notifikasi.deleteAllForUser(user_id);
    res.status(200).json({ message: 'Semua notifikasi berhasil dihapus' });
  } catch (error) {
    console.error('Error deleting all notifications:', error);
    res.status(500).json({ message: 'Terjadi kesalahan saat menghapus semua notifikasi' });
  }
};

// Memeriksa dan membuat notifikasi baru
exports.checkAndCreateNotifications = async (req, res) => {
  try {
    const result = await Notifikasi.checkAndCreateNotifications();
    res.status(200).json({ 
      message: 'Pemeriksaan notifikasi berhasil', 
      data: result 
    });
  } catch (error) {
    console.error('Error checking notifications:', error);
    res.status(500).json({ message: 'Terjadi kesalahan saat memeriksa notifikasi' });
  }
};

// Fungsi untuk mengirim notifikasi WhatsApp
exports.sendWhatsAppNotification = async (req, res) => {
  try {
    const { notifikasi_id } = req.params;
    
    if (!notifikasi_id) {
      return res.status(400).json({ message: 'ID notifikasi diperlukan' });
    }
    
    // Asumsikan ini adalah fungsi yang diimpor dari model lama
    const result = await Notifikasi.sendWhatsAppNotification(notifikasi_id);
    
    if (result.success) {
      res.status(200).json({
        message: 'Notifikasi WhatsApp berhasil dikirim',
        data: result
      });
    } else {
      res.status(400).json({
        message: 'Gagal mengirim notifikasi WhatsApp',
        error: result.error
      });
    }
  } catch (error) {
    console.error('Error sending WhatsApp notification:', error);
    res.status(500).json({ 
      message: 'Terjadi kesalahan saat mengirim notifikasi WhatsApp',
      error: error.message 
    });
  }
};

// Fungsi untuk mengirim notifikasi WhatsApp ke semua user
exports.sendWhatsAppToAllUsers = async (req, res) => {
  try {
    const { notifikasi_id } = req.params;
    
    if (!notifikasi_id) {
      return res.status(400).json({ message: 'ID notifikasi diperlukan' });
    }
    
    const result = await Notifikasi.sendWhatsAppNotificationToAllUsers(notifikasi_id);
    
    if (result.success) {
      res.status(200).json({
        message: `Notifikasi WhatsApp berhasil dikirim ke ${result.totalUsers} user`,
        data: result
      });
    } else {
      res.status(400).json({
        message: 'Gagal mengirim notifikasi WhatsApp ke semua user',
        error: result.error || result.message
      });
    }
  } catch (error) {
    console.error('Error sending WhatsApp to all users:', error);
    res.status(500).json({ 
      message: 'Terjadi kesalahan saat mengirim notifikasi WhatsApp ke semua user',
      error: error.message 
    });
  }
};

// Fungsi untuk mengirim notifikasi WhatsApp ke nomor tertentu
exports.sendCustomWhatsAppNotification = async (req, res) => {
  try {
    const { phoneNumber, message } = req.body;
    
    if (!phoneNumber || !message) {
      return res.status(400).json({ 
        message: 'Nomor telepon dan pesan diperlukan' 
      });
    }
    
    const fonnteService = require('../services/fonnteService');
    const result = await fonnteService.sendMessage(phoneNumber, message);
    
    if (result.success) {
      res.status(200).json({
        message: 'Pesan WhatsApp berhasil dikirim',
        data: result
      });
    } else {
      res.status(400).json({
        message: 'Gagal mengirim pesan WhatsApp',
        error: result.error
      });
    }
  } catch (error) {
    console.error('Error sending custom WhatsApp message:', error);
    res.status(500).json({ 
      message: 'Terjadi kesalahan saat mengirim pesan WhatsApp',
      error: error.message 
    });
  }
};

// Mengirim laporan produk expired via WhatsApp 
exports.sendExpiredProductsReport = async (req, res) => {
  try {
    const result = await Notifikasi.sendExpiredProductsWhatsAppNotification();
    
    if (result.success) {
      res.status(200).json({
        message: 'Laporan produk expired berhasil dikirim via WhatsApp',
        data: result
      });
    } else {
      res.status(400).json({
        message: 'Gagal mengirim laporan produk expired',
        error: result.error || result.message
      });
    }
  } catch (error) {
    console.error('Error sending expired products report:', error);
    res.status(500).json({ 
      message: 'Terjadi kesalahan saat mengirim laporan produk expired',
      error: error.message 
    });
  }
};

// Membuat notifikasi untuk user tertentu
exports.createNotificationForUsers = async (req, res) => {
  try {
    const { judul, pesan, redirect_url, user_ids } = req.body;
    
    if (!judul || !pesan || !redirect_url || !user_ids || !Array.isArray(user_ids) || user_ids.length === 0) {
      return res.status(400).json({ 
        message: 'Data tidak lengkap. Judul, pesan, redirect_url, dan minimal satu user_id diperlukan' 
      });
    }
    
    const notifId = await Notifikasi.createForSpecificUsers(
      'custom', // jenis notifikasi custom
      judul,
      pesan,
      0, // jumlah produk tidak relevan untuk notifikasi custom
      redirect_url,
      user_ids
    );
    
    res.status(201).json({
      message: 'Notifikasi berhasil dibuat untuk user yang dipilih',
      notifikasi_id: notifId
    });
  } catch (error) {
    console.error('Error creating notification for specific users:', error);
    res.status(500).json({ 
      message: 'Terjadi kesalahan saat membuat notifikasi',
      error: error.message 
    });
  }
};

// Mendapatkan detail notifikasi tertentu
exports.getNotifikasiById = async (req, res) => {
  try {
    const { notifikasi_id } = req.params;
    const { user_id } = req.query;
    
    if (!user_id) {
      return res.status(400).json({ message: 'Parameter user_id diperlukan' });
    }
    
    const notifikasi = await Notifikasi.getByIdForUser(notifikasi_id, user_id);
    
    if (!notifikasi) {
      return res.status(404).json({ message: 'Notifikasi tidak ditemukan' });
    }
    
    res.status(200).json({
      notifikasi
    });
  } catch (error) {
    console.error('Error getting notification by id:', error);
    res.status(500).json({ message: 'Terjadi kesalahan saat mengambil detail notifikasi' });
  }
};