// services/fonnteService.js
const axios = require('axios');
const dotenv = require('dotenv');

dotenv.config();

class FonnteService {
  constructor() {
    this.apiKey = process.env.FONNTE_API_KEY;
    this.baseUrl = 'https://api.fonnte.com/send';
    
    if (!this.apiKey) {
      console.error('FONNTE_API_KEY not found in environment variables');
    }
  }

  /**
   * Mengirim pesan WhatsApp melalui Fonnte API
   * @param {string} phoneNumber - Format: 081540052395 atau 6281540052395
   * @param {string} message - Teks pesan yang akan dikirim
   * @returns {Promise<object>} - Hasil pengiriman pesan
   */
  async sendMessage(phoneNumber, message) {
    try {
      // Format nomor telepon (pastikan diawali dengan kode negara)
      const formattedNumber = phoneNumber.startsWith('62') 
        ? phoneNumber 
        : phoneNumber.startsWith('0') 
          ? `62${phoneNumber.substring(1)}` 
          : phoneNumber;
      
      const response = await axios.post(this.baseUrl, {
        target: formattedNumber,
        message: message,
        countryCode: '62', // Kode negara Indonesia
      }, {
        headers: {
          'Authorization': this.apiKey,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.data && response.data.status === true) {
        return {
          success: true,
          messageId: response.data.id || null,
          message: response.data.message || 'Pesan berhasil dikirim',
          detail: response.data
        };
      } else {
        return {
          success: false,
          error: response.data.reason || 'Gagal mengirim pesan',
          detail: response.data
        };
      }
    } catch (error) {
      console.error('Error sending WhatsApp message via Fonnte:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.reason || error.message,
        detail: error.response?.data || {}
      };
    }
  }
  
  /**
   * Mengirim pesan dengan template dan gambar (opsional)
   * @param {string} phoneNumber - Nomor telepon penerima
   * @param {string} templateName - Nama template yang telah dibuat di Fonnte
   * @param {Object} variables - Variabel yang akan disubstitusi pada template
   * @param {string} imageUrl - URL gambar (opsional)
   */
  async sendTemplateMessage(phoneNumber, templateName, variables = {}, imageUrl = null) {
    try {
      const formattedNumber = phoneNumber.startsWith('62') 
        ? phoneNumber 
        : phoneNumber.startsWith('0') 
          ? `62${phoneNumber.substring(1)}` 
          : phoneNumber;
      
      const payload = {
        target: formattedNumber,
        templateName: templateName,
        variables: variables,
        countryCode: '62'
      };
      
      if (imageUrl) {
        payload.url = imageUrl;
      }
      
      const response = await axios.post(
        'https://api.fonnte.com/send-template', 
        payload, 
        {
          headers: {
            'Authorization': this.apiKey,
            'Content-Type': 'application/json'
          }
        }
      );
      
      if (response.data && response.data.status === true) {
        return {
          success: true,
          messageId: response.data.id || null,
          message: response.data.message || 'Pesan template berhasil dikirim',
          detail: response.data
        };
      } else {
        return {
          success: false,
          error: response.data.reason || 'Gagal mengirim pesan template',
          detail: response.data
        };
      }
    } catch (error) {
      console.error('Error sending template message via Fonnte:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.reason || error.message,
        detail: error.response?.data || {}
      };
    }
  }
}

// Singleton instance
const fonnteService = new FonnteService();
module.exports = fonnteService;