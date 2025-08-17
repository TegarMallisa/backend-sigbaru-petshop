// models/Notifikasi.js
const db = require('../config/db'); // Koneksi ke database
const fonnteService = require('../services/fonnteService');

class Notifikasi {
  // Membuat notifikasi baru dan menyebarkannya ke semua user
  static async create(jenis_notifikasi, judul, pesan, jumlah_produk, redirect_url) {
    const conn = await db.getConnection();
    
    try {
      await conn.beginTransaction();
      
      // Insert notifikasi utama - dihapus field user_id karena tidak ada di skema database
      const [result] = await conn.execute(`
        INSERT INTO notifikasi 
        (jenis_notifikasi, judul, pesan, jumlah_produk, redirect_url, is_sent_whatsapp) 
        VALUES (?, ?, ?, ?, ?, 0)
      `, [jenis_notifikasi, judul, pesan, jumlah_produk, redirect_url]);
      
      const notifikasiId = result.insertId;
      
      // Dapatkan semua user aktif
      const [users] = await conn.execute('SELECT user_id FROM user');
      
      // Buat entri NotifikasiUser untuk setiap user
      if (users.length > 0) {
        const values = users.map(user => `(${notifikasiId}, '${user.user_id}')`).join(',');
        await conn.execute(`
          INSERT INTO NotifikasiUser (notifikasi_id, user_id) 
          VALUES ${values}
        `);
      }
      
      await conn.commit();
      return notifikasiId;
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
  }

  // Membuat notifikasi untuk user tertentu saja
  static async createForSpecificUsers(jenis_notifikasi, judul, pesan, jumlah_produk, redirect_url, userIds) {
    const conn = await db.getConnection();
    
    try {
      await conn.beginTransaction();
      
      // Insert notifikasi utama - dihapus field user_id karena tidak ada di skema database
      const [result] = await conn.execute(`
        INSERT INTO notifikasi 
        (jenis_notifikasi, judul, pesan, jumlah_produk, redirect_url, is_sent_whatsapp) 
        VALUES (?, ?, ?, ?, ?, 0)
      `, [jenis_notifikasi, judul, pesan, jumlah_produk, redirect_url]);
      
      const notifikasiId = result.insertId;
      
      // Buat entri NotifikasiUser hanya untuk user yang ditentukan
      if (userIds && userIds.length > 0) {
        const values = userIds.map(userId => `(${notifikasiId}, '${userId}')`).join(',');
        await conn.execute(`
          INSERT INTO NotifikasiUser (notifikasi_id, user_id) 
          VALUES ${values}
        `);
      }
      
      await conn.commit();
      return notifikasiId;
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
  }

  // Mendapatkan semua notifikasi untuk satu user dengan pagination
  static async getAllForUser(userId, limit = 10, offset = 0) {
    const query = `
      SELECT n.*, nu.is_read 
      FROM notifikasi n
      JOIN NotifikasiUser nu ON n.notifikasi_id = nu.notifikasi_id
      WHERE nu.user_id = ?
      ORDER BY n.tanggal_dibuat DESC
      LIMIT ? OFFSET ?
    `;
    const [rows] = await db.execute(query, [userId, Number(limit), Number(offset)]);
    return rows;
  }

  // Mendapatkan jumlah notifikasi yang belum dibaca untuk satu user
  static async getUnreadCountForUser(userId) {
    const [rows] = await db.execute(`
      SELECT COUNT(*) AS count 
      FROM NotifikasiUser 
      WHERE user_id = ? AND is_read = 0
    `, [userId]);
    
    return rows[0].count;
  }

  // Menandai notifikasi sebagai telah dibaca untuk satu user
  static async markAsReadForUser(notifikasiId, userId) {
    await db.execute(`
      UPDATE NotifikasiUser 
      SET is_read = 1 
      WHERE notifikasi_id = ? AND user_id = ?
    `, [notifikasiId, userId]);
    
    return { success: true };
  }

  // Menandai semua notifikasi sebagai telah dibaca untuk satu user
  static async markAllAsReadForUser(userId) {
    await db.execute(`
      UPDATE NotifikasiUser 
      SET is_read = 1 
      WHERE user_id = ?
    `, [userId]);
    
    return { success: true };
  }

  // Menghapus notifikasi untuk satu user
  static async deleteForUser(notifikasiId, userId) {
    await db.execute(`
      DELETE FROM NotifikasiUser 
      WHERE notifikasi_id = ? AND user_id = ?
    `, [notifikasiId, userId]);
    
    // Jika tidak ada lagi user yang memiliki notifikasi ini, hapus notifikasi utama
    const [remainingUsers] = await db.execute(
      'SELECT COUNT(*) AS count FROM NotifikasiUser WHERE notifikasi_id = ?',
      [notifikasiId]
    );
    
    if (remainingUsers[0].count === 0) {
      await db.execute('DELETE FROM notifikasi WHERE notifikasi_id = ?', [notifikasiId]);
    }
    
    return { success: true };
  }

  // Menghapus semua notifikasi untuk satu user
  static async deleteAllForUser(userId) {
    // Ambil daftar notifikasi yang dimiliki user
    const [userNotifs] = await db.execute(
      'SELECT notifikasi_id FROM NotifikasiUser WHERE user_id = ?',
      [userId]
    );
    
    // Hapus semua notifikasi user
    await db.execute(`
      DELETE FROM NotifikasiUser 
      WHERE user_id = ?
    `, [userId]);
    
    // Periksa dan hapus notifikasi utama yang tidak lagi terkait dengan user manapun
    for (const notif of userNotifs) {
      const [remainingUsers] = await db.execute(
        'SELECT COUNT(*) AS count FROM NotifikasiUser WHERE notifikasi_id = ?',
        [notif.notifikasi_id]
      );
      
      if (remainingUsers[0].count === 0) {
        await db.execute('DELETE FROM notifikasi WHERE notifikasi_id = ?', [notif.notifikasi_id]);
      }
    }
    
    return { success: true };
  }

  // Mendapatkan detail satu notifikasi untuk user tertentu
  static async getByIdForUser(notifikasiId, userId) {
    const [rows] = await db.execute(`
      SELECT n.*, nu.is_read 
      FROM notifikasi n
      JOIN NotifikasiUser nu ON n.notifikasi_id = nu.notifikasi_id
      WHERE n.notifikasi_id = ? AND nu.user_id = ?
    `, [notifikasiId, userId]);
    
    if (rows.length === 0) {
      return null;
    }
    
    return rows[0];
  }

  // Fungsi untuk memeriksa produk expired dan membuat notifikasi
  static async checkAndCreateNotifications() {
    // 1. Cek produk yang expired 
    const [expiredProducts] = await db.execute(`
      SELECT COUNT(DISTINCT produk_id) AS jumlah_produk 
      FROM expiredbatch 
      WHERE DATEDIFF(tanggal_expired, CURDATE()) <= 0 AND jumlah > 0
    `);
    
    // 2. Cek produk yang akan expired dalam 30 hari
    const [nearExpiredProducts] = await db.execute(`
      SELECT COUNT(DISTINCT produk_id) AS jumlah_produk 
      FROM expiredbatch 
      WHERE DATEDIFF(tanggal_expired, CURDATE()) BETWEEN 1 AND 30 AND jumlah > 0
    `);
    
    const jumlahExpired = expiredProducts[0].jumlah_produk;
    const jumlahMendekatiExpired = nearExpiredProducts[0].jumlah_produk;
    
    // Ambil notifikasi terakhir untuk expired
    const [lastExpiredNotif] = await db.execute(`
      SELECT jumlah_produk FROM notifikasi 
      WHERE jenis_notifikasi = 'expired' 
      ORDER BY tanggal_dibuat DESC LIMIT 1
    `);
    
    // Ambil notifikasi terakhir untuk mendekati expired
    const [lastNearExpiredNotif] = await db.execute(`
      SELECT jumlah_produk FROM notifikasi 
      WHERE jenis_notifikasi = 'mendekati_expired' 
      ORDER BY tanggal_dibuat DESC LIMIT 1
    `);
    
    const lastExpiredCount = lastExpiredNotif.length > 0 ? lastExpiredNotif[0].jumlah_produk : 0;
    const lastNearExpiredCount = lastNearExpiredNotif.length > 0 ? lastNearExpiredNotif[0].jumlah_produk : 0;
    
    // Buat notifikasi baru jika jumlah produk berubah
    let whatsappResults = { expired: null, mendekatiExpired: null };
    
    if (jumlahExpired > 0 && jumlahExpired !== lastExpiredCount) {
      const notifId = await this.create(
        'expired', 
        'Produk Expired', 
        `Terdapat ${jumlahExpired} jenis produk yang sudah expired`, 
        jumlahExpired, 
        '/ExpiredBatch'
      );
      
      // Kirim notifikasi WhatsApp ke semua user
      whatsappResults.expired = await this.sendWhatsAppNotificationToAllUsers(notifId);
    }
    
    if (jumlahMendekatiExpired > 0 && jumlahMendekatiExpired !== lastNearExpiredCount) {
      const notifId = await this.create(
        'mendekati_expired', 
        'Produk Mendekati Expired', 
        `Terdapat ${jumlahMendekatiExpired} jenis produk yang akan expired dalam 30 hari`, 
        jumlahMendekatiExpired, 
        '/ExpiredBatch?jangkaWaktu=30'
      );
      
      // Kirim notifikasi WhatsApp ke semua user
      whatsappResults.mendekatiExpired = await this.sendWhatsAppNotificationToAllUsers(notifId);
    }
      
    return { 
      expired: jumlahExpired, 
      mendekatiExpired: jumlahMendekatiExpired,
      notifications: {
        created: {
          expired: jumlahExpired !== lastExpiredCount,
          mendekatiExpired: jumlahMendekatiExpired !== lastNearExpiredCount
        }
      },
      whatsapp: whatsappResults
    };
  }

  // Fungsi untuk mengirim notifikasi WhatsApp ke semua user 
  static async sendWhatsAppNotificationToAllUsers(notifikasi_id) {
    try {
      // Ambil detail notifikasi
      const [notification] = await db.execute(
        'SELECT * FROM notifikasi WHERE notifikasi_id = ?',
        [notifikasi_id]
      );
      
      if (!notification || notification.length === 0) {
        throw new Error('Notifikasi tidak ditemukan');
      }
      
      const notify = notification[0];
      
      // Format pesan WhatsApp
      let message = `*${notify.judul}*\n\n`;
      message += `${notify.pesan}\n\n`;
      
      if (notify.jenis_notifikasi === 'expired') {
        message += `Silakan buka halaman Expired Batch untuk melihat produk yang sudah expired.`;
      } else if (notify.jenis_notifikasi === 'mendekati_expired') {
        message += `Silakan buka halaman Expired Batch untuk melihat produk yang akan expired dalam 30 hari.`;
      }
      
      // Ambil semua user yang memiliki nomor WhatsApp
      const [users] = await db.execute(
        'SELECT user_id, username, no_whatsapp FROM user WHERE no_whatsapp IS NOT NULL AND no_whatsapp != ""'
      );
      
      if (users.length === 0) {
        return { 
          success: false, 
          message: 'Tidak ada user dengan nomor WhatsApp yang terdaftar' 
        };
      }
      
      // Kirim pesan ke semua user
      const results = [];
      for (const user of users) {
        if (!user.no_whatsapp) continue;
        
        try {
          const result = await fonnteService.sendMessage(user.no_whatsapp, message);
          results.push({
            user_id: user.user_id,
            username: user.username,
            success: result.success,
            details: result
          });
        } catch (error) {
          console.error(`Error sending WhatsApp to user ${user.username}:`, error);
          results.push({
            user_id: user.user_id,
            username: user.username,
            success: false,
            error: error.message
          });
        }
      }
      
      // Update status pengiriman WhatsApp di database
      await db.execute(
        'UPDATE notifikasi SET is_sent_whatsapp = 1, tanggal_sent_whatsapp = NOW() WHERE notifikasi_id = ?',
        [notifikasi_id]
      );
      
      // Juga kirim ke nomor perusahaan
      const companyNumber = '081540052395';
      const companyResult = await fonnteService.sendMessage(companyNumber, message);
      
      return {
        success: true,
        totalUsers: users.length,
        results: results,
        companyResult: companyResult
      };
    } catch (error) {
      console.error('Error sending WhatsApp notification to all users:', error);
      return { success: false, error: error.message };
    }
  }

  // Mengirim laporan detail produk expired via WhatsApp
  static async sendExpiredProductsWhatsAppNotification() {
    try {
      // Ambil produk yang expired
      const [expiredProducts] = await db.execute(`
        SELECT 
          p.nama_produk,
          COUNT(DISTINCT eb.exp_id) as batch_count,
          SUM(eb.jumlah) as total_qty
        FROM expiredbatch eb
        JOIN produk p ON eb.produk_id = p.produk_id
        WHERE DATEDIFF(eb.tanggal_expired, CURDATE()) <= 0 
        AND eb.jumlah > 0
        GROUP BY p.produk_id
        LIMIT 10
      `);
      
      // Hitung total produk yang expired
      const [totalCount] = await db.execute(`
        SELECT COUNT(DISTINCT p.produk_id) as total
        FROM expiredbatch eb
        JOIN produk p ON eb.produk_id = p.produk_id
        WHERE DATEDIFF(eb.tanggal_expired, CURDATE()) <= 0 
        AND eb.jumlah > 0
      `);
      
      const totalExpired = totalCount[0].total;
      
      if (totalExpired === 0) {
        return { success: false, message: 'Tidak ada produk yang expired' };
      }
      
      // Format pesan
      let message = `*LAPORAN PRODUK EXPIRED*\n\n`;
      message += `Terdapat *${totalExpired}* jenis produk yang sudah expired:\n\n`;
      
      // Tambahkan daftar produk (max 10)
      expiredProducts.forEach((product, index) => {
        message += `${index + 1}. ${product.nama_produk}\n`;
        message += `   Jumlah: ${product.total_qty} unit (${product.batch_count} batch)\n`;
      });
      
      if (totalExpired > 10) {
        message += `\n... dan ${totalExpired - 10} produk lainnya\n`;
      }
      
      message += `\nSilakan cek sistem untuk informasi lebih detail.`;
      
      // Kirim pesan
      const companyNumber = '081540052395';
      const result = await fonnteService.sendMessage(companyNumber, message);
      
      return result;
    } catch (error) {
      console.error('Error sending expired products notification:', error);
      return { success: false, error: error.message };
    }
  }
}

module.exports = Notifikasi;