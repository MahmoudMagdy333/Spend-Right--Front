import axios from '../config/axios.config';

export const contactService = {
  // Submit contact message (public)
  submitMessage: async (data) => {
    try {
      const response = await axios.post('/contact', data);
      return response.data;
    } catch (error) {
      console.error('Submit contact message error:', error.response?.data || error.message);
      throw error;
    }
  },

  // Get all contact messages (admin only)
  getAllMessages: async (params = {}) => {
    try {
      const response = await axios.get('/contact', { params });
      return response.data?.data || {};
    } catch (error) {
      console.error('Get contact messages error:', error.response?.data || error.message);
      throw error;
    }
  },

  // Get single contact message (admin only)
  getMessage: async (id) => {
    try {
      const response = await axios.get(`/contact/${id}`);
      return response.data?.data || {};
    } catch (error) {
      console.error('Get contact message error:', error.response?.data || error.message);
      throw error;
    }
  },

  // Update message status (admin only)
  updateMessageStatus: async (id, data) => {
    try {
      const response = await axios.patch(`/contact/${id}`, data);
      return response.data?.data || {};
    } catch (error) {
      console.error('Update message status error:', error.response?.data || error.message);
      throw error;
    }
  },

  // Delete message (admin only)
  deleteMessage: async (id) => {
    try {
      const response = await axios.delete(`/contact/${id}`);
      return response.data;
    } catch (error) {
      console.error('Delete message error:', error.response?.data || error.message);
      throw error;
    }
  },

  // Get contact statistics (admin only)
  getStats: async () => {
    try {
      const response = await axios.get('/contact/stats');
      return response.data?.data || {};
    } catch (error) {
      console.error('Get contact stats error:', error.response?.data || error.message);
      throw error;
    }
  },
};

export default contactService;
