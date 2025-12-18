import axios from '../config/axios.config';

export const userService = {
  // Get current user budget goals
  getBudgetGoals: async () => {
    try {
      const response = await axios.get('/users/me/budget');
      return response.data?.data || {};
    } catch (error) {
      console.error('Get budget goals error:', error.response?.data || error.message);
      throw error;
    }
  },

  // Update budget goals
  updateBudgetGoals: async (budgetData) => {
    try {
      const response = await axios.patch('/users/me/budget', budgetData);
      return response.data?.data || {};
    } catch (error) {
      console.error('Update budget goals error:', error.response?.data || error.message);
      throw error;
    }
  },

  // Get current user profile
  getProfile: async () => {
    try {
      const response = await axios.get('/users/me');
      return response.data?.data || {};
    } catch (error) {
      console.error('Get profile error:', error.response?.data || error.message);
      throw error;
    }
  },

  // Update user profile
  updateProfile: async (userData) => {
    try {
      const response = await axios.patch('/users/me', userData);
      return response.data?.data || {};
    } catch (error) {
      console.error('Update profile error:', error.response?.data || error.message);
      throw error;
    }
  },
};
