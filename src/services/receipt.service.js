import axios from '../config/axios.config';

export const receiptService = {
  // Get all receipts with optional filters
  getReceipts: async (params = {}) => {
    try {
      const response = await axios.get('/receipts', { params });
      return response.data?.data || {};
    } catch (error) {
      console.error('Get receipts error:', error.response?.data || error.message);
      throw error;
    }
  },

  // Get single receipt by ID
  getReceipt: async (id) => {
    try {
      const response = await axios.get(`/receipts/${id}`);
      return response.data?.data || {};
    } catch (error) {
      console.error('Get receipt error:', error.response?.data || error.message);
      throw error;
    }
  },

  // Upload new receipt (with image file)
  uploadReceipt: async (formData) => {
    try {
      const response = await axios.post('/receipts', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        timeout: 60000, // 60 seconds for OCR processing
      });
      return response.data?.data || {};
    } catch (error) {
      console.error('Upload receipt error:', error.response?.data || error.message);
      throw error;
    }
  },

  // Update receipt
  updateReceipt: async (id, data) => {
    try {
      const response = await axios.patch(`/receipts/${id}`, data);
      return response.data?.data || {};
    } catch (error) {
      console.error('Update receipt error:', error.response?.data || error.message);
      throw error;
    }
  },

  // Delete receipt
  deleteReceipt: async (id) => {
    try {
      const response = await axios.delete(`/receipts/${id}`);
      return response.data?.data || {};
    } catch (error) {
      console.error('Delete receipt error:', error.response?.data || error.message);
      throw error;
    }
  },

  // Get analytics/stats
  getAnalytics: async (params = {}) => {
    try {
      const response = await axios.get('/receipts/analytics/stats', { params });
      return response.data?.data || {};
    } catch (error) {
      console.error('Get analytics error:', error.response?.data || error.message);
      throw error;
    }
  },

  // Get detailed report
  getDetailedReport: async (params = {}) => {
    try {
      const response = await axios.get('/receipts/analytics/detailed-report', { params });
      return response.data?.data || {};
    } catch (error) {
      console.error('Get detailed report error:', error.response?.data || error.message);
      throw error;
    }
  },

  // Export to Excel
  exportToExcel: async (params = {}) => {
    try {
      const response = await axios.get('/receipts/export/excel', { 
        params,
        responseType: 'blob'
      });
      return response.data;
    } catch (error) {
      console.error('Export to Excel error:', error.response?.data || error.message);
      throw error;
    }
  },

  // Export to PDF
  exportToPDF: async (params = {}) => {
    try {
      const response = await axios.get('/receipts/export/pdf', { 
        params,
        responseType: 'blob'
      });
      return response.data;
    } catch (error) {
      console.error('Export to PDF error:', error.response?.data || error.message);
      throw error;
    }
  },
};
