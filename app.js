//app.js
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const dotenv = require('dotenv');
const authRoutes = require('./routes/authRoutes');
const masterRoutes = require('./routes/masterRoutes');  // Route untuk kategori, satuan, dan produk
const transaksiMasukRoutes = require('./routes/transaksiMasukRoutes'); // Route untuk transaksi masuk
const transaksiKeluarRoutes = require('./routes/transaksiKeluarRoutes');
const stockOpnameRoutes = require('./routes/stockOpnameRoutes');
const laporanMasukRoutes = require('./routes/laporanMasukRoutes');
const laporanKeluarRoutes = require('./routes/laporanKeluarRoutes');
const laporanStokRoutes = require('./routes/laporanStokRoutes');
const notifikasiRoutes = require('./routes/notifikasiRoutes'); // Tambahkan import rute notifikasi
const dashboardRoutes = require('./routes/dashboardRoutes');

dotenv.config();
const app = express();

// Middleware untuk CORS
app.use(cors({
  origin: ['https://bamburuncing.tegedev.my.id', 'http://localhost:3000'],
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Middleware untuk body parsing
app.use(bodyParser.json());

// Routes
app.use('/api/auth', authRoutes);           // Routes untuk autentikasi
app.use('/api/master', masterRoutes);              // Routes untuk kategori, satuan, dan produk
app.use('/api/transaksi-masuk', transaksiMasukRoutes);  // Routes untuk transaksi masuk
app.use('/api/transaksi-keluar', transaksiKeluarRoutes);
app.use('/api/stockopname', stockOpnameRoutes);
app.use('/api/laporan-masuk', laporanMasukRoutes);
app.use('/api/laporan-keluar', laporanKeluarRoutes);
app.use('/api/laporan-stok', laporanStokRoutes);
app.use('/api/notifikasi', notifikasiRoutes); // Tambahkan rute notifikasi
app.use('/api/dashboard', dashboardRoutes);

// Inisialisasi cron job untuk notifikasi
require('./services/cronJob'); // Tambahkan cron job untuk notifikasi

// Menjalankan server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  
  // Cek dan buat notifikasi awal saat server mulai
  const Notifikasi = require('./models/Notifikasi');
  Notifikasi.checkAndCreateNotifications()
    .then(result => console.log('Initial notification check completed:', result))
    .catch(err => console.error('Error in initial notification check:', err));
});