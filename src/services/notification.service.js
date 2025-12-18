import axios from '../config/axios.config';

export const notificationService = {
  // Get all notifications for authenticated user
  getNotifications: async (params = {}) => {
    try {
      const response = await axios.get('/notifications', { params });
      return response.data;
    } catch (error) {
      console.error('Get notifications error:', error.response?.data || error.message);
      throw error;
    }
  },

  // Get count of unread notifications
  getUnreadCount: async () => {
    try {
      const response = await axios.get('/notifications/unread-count');
      return response.data;
    } catch (error) {
      console.error('Get unread count error:', error.response?.data || error.message);
      throw error;
    }
  },

  // Mark specific notifications as seen
  markAsSeen: async (notificationIds) => {
    try {
      const response = await axios.patch('/notifications/mark-seen', {
        notificationIds,
      });
      return response.data;
    } catch (error) {
      console.error('Mark as seen error:', error.response?.data || error.message);
      throw error;
    }
  },

  // Mark all notifications as seen
  markAllAsSeen: async () => {
    try {
      const response = await axios.patch('/notifications/mark-all-seen');
      return response.data;
    } catch (error) {
      console.error('Mark all as seen error:', error.response?.data || error.message);
      throw error;
    }
  },

  // Delete a specific notification
  deleteNotification: async (id) => {
    try {
      const response = await axios.delete(`/notifications/${id}`);
      return response.data;
    } catch (error) {
      console.error('Delete notification error:', error.response?.data || error.message);
      throw error;
    }
  },
};
