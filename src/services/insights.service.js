import axios from '../config/axios.config';

export const insightsService = {
  // Generate AI-powered weekly financial insights
  generateWeeklyInsights: async (userId, userName = '') => {
    try {
      const response = await axios.post('/insights/weekly', {
        userId,
        userName,
      });
      return response.data;
    } catch (error) {
      console.error('Generate weekly insights error:', error.response?.data || error.message);
      throw error;
    }
  },

  // Get historical spending data (last 8 weeks)
  getInsightsHistory: async (userId) => {
    try {
      const response = await axios.get('/insights/history', {
        params: { userId },
      });
      return response.data;
    } catch (error) {
      console.error('Get insights history error:', error.response?.data || error.message);
      throw error;
    }
  },
};
