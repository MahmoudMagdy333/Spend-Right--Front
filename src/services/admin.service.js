import axios from '../config/axios.config';

export const adminService = {
  // Get admin dashboard stats
  getAdminStats: async () => {
    try {
      const response = await axios.get('/users/admin/stats');
      return response.data?.data || {};
    } catch (error) {
      console.error('Get admin stats error:', error.response?.data || error.message);
      throw error;
    }
  },

  // Get category distribution for pie chart
  getCategoryDistribution: async () => {
    try {
      const response = await axios.get('/users/admin/categories');
      return response.data?.data || {};
    } catch (error) {
      console.error('Get category distribution error:', error.response?.data || error.message);
      throw error;
    }
  },

  // Get platform activity for line chart
  getPlatformActivity: async (days = 7) => {
    try {
      const response = await axios.get(`/users/admin/activity?days=${days}`);
      return response.data?.data || {};
    } catch (error) {
      console.error('Get platform activity error:', error.response?.data || error.message);
      throw error;
    }
  },

  // Get all users
  getAllUsers: async () => {
    try {
      const response = await axios.get('/users');
      return response.data?.data || {};
    } catch (error) {
      console.error('Get all users error:', error.response?.data || error.message);
      throw error;
    }
  },

  // Update user by admin
  updateUser: async (userId, userData) => {
    try {
      const response = await axios.patch(`/users/${userId}`, userData);
      return response.data?.data || {};
    } catch (error) {
      console.error('Update user error:', error.response?.data || error.message);
      throw error;
    }
  },

  // Delete user by admin
  deleteUser: async (userId) => {
    try {
      const response = await axios.delete(`/users/${userId}`);
      return response.data || {};
    } catch (error) {
      console.error('Delete user error:', error.response?.data || error.message);
      throw error;
    }
  },
};
