// Implementasi cron job untuk memeriksa produk expired setiap hari
const cron = require('node-cron');
const Notifikasi = require('../models/Notifikasi');

// Jalankan cron job setiap hari pada pukul 00:01
cron.schedule('1 0 * * *', async () => {
  console.log('Menjalankan cron job untuk memeriksa produk expired...');
  try {
    // Periksa produk expired dan buat notifikasi baru jika diperlukan
    const result = await Notifikasi.checkAndCreateNotifications();
    console.log('Hasil pemeriksaan produk expired:', result);
  } catch (error) {
    console.error('Error pada cron job produk expired:', error);
  }
});

module.exports = cron;