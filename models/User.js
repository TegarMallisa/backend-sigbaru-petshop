// models/User.js
const db = require('../config/db');

class User {
  static async findByUsername(username) {
    const [rows] = await db.execute('SELECT * FROM user WHERE username = ?', [username]);
    return rows[0];
  }
  
  static async findByUserId(user_id) {
    const [rows] = await db.execute('SELECT user_id, nama, username, email, no_whatsapp, ROLE FROM user WHERE user_id = ?', [user_id]);
    return rows[0];
  }

  static async create(user) {
    const { user_id, nama, username, email, password, no_whatsapp, role } = user;
    const query = 'INSERT INTO user (user_id, nama, username, email, PASSWORD, no_whatsapp, ROLE) VALUES (?, ?, ?, ?, ?, ?, ?)';
    await db.execute(query, [user_id, nama, username, email, password, no_whatsapp, role]);
  }

  // Fungsi untuk mengambil semua data user (DIPERBAIKI)
  static async getAllUsers({ limit, offset, search = "", sortBy = 'user_id', sortOrder = 'ASC' }) {
    try {
      // Validasi column sorting untuk mencegah SQL injection
      const allowedSortColumns = {
        'user_id': 'user_id',
        'nama': 'nama',
        'username': 'username',
        'email': 'email',
        'no_whatsapp': 'no_whatsapp',
        'role': 'ROLE'
      };

      // Validasi sortOrder
      const order = (sortOrder && sortOrder.toUpperCase() === 'DESC') ? 'DESC' : 'ASC';
      
      // Gunakan kolom default jika kolom yang diminta tidak valid
      const sortColumn = allowedSortColumns[sortBy] || 'user_id';

      let query = "SELECT user_id, nama, username, email, no_whatsapp, ROLE FROM user";
      const params = [];

      if (search && search.trim() !== '') {
        query += " WHERE user_id LIKE ? OR nama LIKE ? OR username LIKE ? OR ROLE LIKE ?";
        const searchParam = `%${search.trim()}%`;
        params.push(searchParam, searchParam, searchParam, searchParam);
      }

      // Tambahkan ORDER BY
      query += ` ORDER BY ${sortColumn} ${order}`;

      // PERBAIKAN: Tambahkan LIMIT dan OFFSET langsung ke query string (bukan sebagai parameter)
      if (limit !== undefined && limit !== null && limit !== 'all') {
        const numericLimit = parseInt(limit);
        const numericOffset = parseInt(offset) || 0;
        
        // Validasi bahwa limit dan offset adalah angka yang valid
        if (!isNaN(numericLimit) && numericLimit > 0 && !isNaN(numericOffset) && numericOffset >= 0) {
          query += ` LIMIT ${numericLimit} OFFSET ${numericOffset}`;
        }
      }

      console.log('Query:', query);
      console.log('Params:', params);

      const [rows] = await db.execute(query, params);
      return rows;
    } catch (error) {
      console.error('Error in getAllUsers:', error);
      throw error;
    }
  }

  // Fungsi untuk menghitung total jumlah user berdasarkan search (untuk pagination)
  static async countUsers({ search = "" }) {
    try {
      let query = "SELECT COUNT(*) AS total FROM user";
      const params = [];

      if (search && search.trim() !== '') {
        query += " WHERE user_id LIKE ? OR nama LIKE ? OR username LIKE ? OR ROLE LIKE ?";
        const searchParam = `%${search.trim()}%`;
        params.push(searchParam, searchParam, searchParam, searchParam);
      }

      const [rows] = await db.execute(query, params);
      return rows[0].total;
    } catch (error) {
      console.error('Error counting users:', error);
      throw error;
    }
  }

  // Fungsi untuk mendapatkan user_id berikutnya, misalnya "U001", "U002", dll.
  static async getNextUserId() {
    try {
      const [rows] = await db.execute('SELECT MAX(CAST(SUBSTRING(user_id, 2) AS UNSIGNED)) AS max_id FROM user');
      // Jika belum ada data, rows[0].max_id akan bernilai null, maka gunakan 0 sebagai default
      const nextId = (rows[0].max_id || 0) + 1;
      return `U${String(nextId).padStart(3, '0')}`;
    } catch (error) {
      console.error('Error getting next user ID:', error);
      throw error;
    }
  }

  // Fungsi untuk update data user (tanpa mengubah password)
  static async updateUser(user_id, { nama, username, email, no_whatsapp, role }) {
    try {
      const query = 'UPDATE user SET nama = ?, username = ?, email = ?, no_whatsapp = ?, ROLE = ? WHERE user_id = ?';
      await db.execute(query, [nama, username, email, no_whatsapp, role, user_id]);
    } catch (error) {
      console.error('Error updating user:', error);
      throw error;
    }
  }

  // Fungsi untuk menghapus user
  static async deleteUser(user_id) {
    try {
      const query = 'DELETE FROM user WHERE user_id = ?';
      await db.execute(query, [user_id]);
    } catch (error) {
      console.error('Error deleting user:', error);
      throw error;
    }
  }
}

module.exports = User;