// controllers/authController.js
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
require('dotenv').config();

exports.login = async (req, res) => {
  const { username, password } = req.body;

  const user = await User.findByUsername(username);
  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }

  const isMatch = await bcrypt.compare(password, user.PASSWORD);
  if (!isMatch) {
    return res.status(401).json({ message: 'Invalid credentials' });
  }

  // Membuat token dengan masa berlaku 1 hari
  const token = jwt.sign(
    { user_id: user.user_id, username: user.username, role: user.ROLE },
    process.env.JWT_SECRET,
    { expiresIn: '1d' }
  );
  
  res.status(200).json({
    token,
    user: {
      nama: user.nama,
      username: user.username,
      email: user.email,
      no_whatsapp: user.no_whatsapp,
      role: user.ROLE,
    }
  });
};

// Register
exports.register = async (req, res) => {
  const { user_id, nama, username, email, password, no_whatsapp, role } = req.body;

  try {
    // Encrypt password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    await User.create({ 
      user_id, 
      nama, 
      username, 
      email, 
      password: hashedPassword, 
      no_whatsapp, 
      role 
    });

    res.status(201).json({ message: 'Akun Berhasil Dibuat' });
  } catch (error) {
    console.error('Error registering user:', error);
    res.status(500).json({ message: 'Terjadi kesalahan saat mendaftar akun' });
  }
};

// Get Data User
exports.getUserInfo = async (req, res) => {
  const { user_id } = req.user;

  try {
    const user = await User.findByUserId(user_id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.status(200).json({
      message: 'User info fetched successfully',
      user
    });
  } catch (error) {
    console.error('Error getting user info:', error);
    res.status(500).json({ 
      message: 'Terjadi kesalahan saat mengambil data user', 
      error: error.message 
    });
  }
};

// Logout (optional, front-end can clear token)
exports.logout = (req, res) => {
  res.status(200).json({ message: 'Logout Berhasil' });
};

// Fungsi untuk mengambil seluruh data user dengan pagination & search (DIPERBAIKI)
exports.getAllUsers = async (req, res) => {
  try {
    // Validasi dan parsing parameter dengan fallback yang aman
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limitParam = req.query.limit;
    
    // Pastikan limit valid atau 'all'
    let limit;
    if (limitParam === 'all') {
      limit = 'all';
    } else {
      const parsedLimit = parseInt(limitParam);
      limit = isNaN(parsedLimit) || parsedLimit <= 0 ? 10 : parsedLimit;
    }
    
    // Pastikan offset adalah angka yang valid
    const offset = limit === 'all' ? 0 : Math.max(0, (page - 1) * limit);
    const { sortBy, sortOrder } = req.query;
    
    // Ambil search dari query parameter atau body
    const search = req.query.search || req.body?.search || '';
    
    const filters = {
      limit,
      offset,
      search: search ? String(search).trim() : '',
      sortBy: sortBy ? String(sortBy).trim() : 'user_id',
      sortOrder: sortOrder ? String(sortOrder).trim() : 'ASC'
    };
    
    console.log('Filters being passed to getAllUsers:', filters);
    
    const users = await User.getAllUsers(filters);
    
    const total = await User.countUsers({
      search: filters.search
    });
    
    const totalPages = limit === 'all' ? 1 : Math.ceil(total / limit);
    
    res.status(200).json({
      users,
      pagination: {
        total,
        totalPages,
        currentPage: page,
        perPage: limit
      }
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ 
      message: 'Terjadi kesalahan saat mengambil data user', 
      error: error.message 
    });
  }
};

// Endpoint untuk mendapatkan user_id berikutnya
exports.getNextUserId = async (req, res) => {
  try {
    const nextId = await User.getNextUserId();
    res.status(200).json({ next_user_id: nextId });
  } catch (error) {
    console.error('Error getting next user ID:', error);
    res.status(500).json({ 
      message: 'Terjadi kesalahan saat mengambil ID user berikutnya', 
      error: error.message 
    });
  }
};

// Fungsi untuk update data user tanpa mengubah password
exports.updateUser = async (req, res) => {
  const { user_id } = req.params;
  const { nama, username, email, no_whatsapp, role } = req.body;
  
  if (!nama || !username || !email || !role) {
    return res.status(400).json({ 
      message: 'Nama, username, email, dan role wajib diisi' 
    });
  }
  
  try {
    await User.updateUser(user_id, { nama, username, email, no_whatsapp, role });
    res.status(200).json({ message: 'User berhasil diperbarui' });
  } catch (error) {
    console.error('Error updating user:', error);
    res.status(500).json({ 
      message: 'Gagal memperbarui user', 
      error: error.message 
    });
  }
};

// Fungsi untuk delete user
exports.deleteUser = async (req, res) => {
  const { user_id } = req.params;
  try {
    await User.deleteUser(user_id);
    res.status(200).json({ message: 'User berhasil dihapus' });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({ 
      message: 'Gagal menghapus user', 
      error: error.message 
    });
  }
};