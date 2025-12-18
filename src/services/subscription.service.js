import axios from '../config/axios.config';

export const subscriptionService = {
  // Get available subscription plans
  getPlans: async () => {
    try {
      const response = await axios.get('/subscriptions/plans');
      return response.data?.data || {};
    } catch (error) {
      console.error('Get plans error:', error.response?.data || error.message);
      throw error;
    }
  },

  // Create Stripe checkout session
  createCheckoutSession: async (plan) => {
    try {
      const response = await axios.post('/subscriptions/create-checkout-session', { plan });
      return response.data?.data || {};
    } catch (error) {
      console.error('Create checkout session error:', error.response?.data || error.message);
      throw error;
    }
  },

  // Get current subscription
  getCurrentSubscription: async () => {
    try {
      const response = await axios.get('/subscriptions/current');
      return response.data?.data || {};
    } catch (error) {
      console.error('Get current subscription error:', error.response?.data || error.message);
      throw error;
    }
  },

  // Cancel subscription
  cancelSubscription: async () => {
    try {
      const response = await axios.post('/subscriptions/cancel');
      return response.data?.data || {};
    } catch (error) {
      console.error('Cancel subscription error:', error.response?.data || error.message);
      throw error;
    }
  },

  // Reactivate subscription
  reactivateSubscription: async () => {
    try {
      const response = await axios.post('/subscriptions/reactivate');
      return response.data?.data || {};
    } catch (error) {
      console.error('Reactivate subscription error:', error.response?.data || error.message);
      throw error;
    }
  },

  // Get user subscription by userId (admin only)
  getUserSubscription: async (userId) => {
    try {
      const response = await axios.get(`/users/${userId}/subscription`);
      return response.data?.data || {};
    } catch (error) {
      console.error('Get user subscription error:', error.response?.data || error.message);
      throw error;
    }
  },
};
