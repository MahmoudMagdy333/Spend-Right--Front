import axios from 'axios';

const authBase = import.meta.env.VITE_AUTH_URL || 'https://spend-right-backend.vercel.app/api/v9/auth';

// Create a separate axios instance for auth endpoints (they use /api/v9/auth)
const authAxios = axios.create({
  baseURL: authBase,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

// Add interceptor for auth requests
authAxios.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Add response interceptor for auth
authAxios.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    }
    return Promise.reject(error);
  }
);

export const authService = {
  // Login user
  login: async (email, password) => {
    try {
      const response = await authAxios.post('/login', { email, password });
      
      const token = response.data?.token;
      const userData = response.data?.data?.user || response.data?.user;

      if (token) {
        localStorage.setItem('token', token);
      }

      if (userData) {
        localStorage.setItem('user', JSON.stringify(userData));
      }
      
      return response.data;
    } catch (error) {
      console.error('Login error:', error.response?.data || error.message);
      throw error;
    }
  },

  // Register new user (signup)
  signup: async (userData) => {
    try {
      const response = await authAxios.post('/signup', userData);
      const token = response.data?.token;
      const user = response.data?.data?.user || response.data?.user;

      if (token) {
        localStorage.setItem('token', token);
      }
      
      if (user) {
        localStorage.setItem('user', JSON.stringify(user));
      }
      
      return response.data;
    } catch (error) {
      console.error('Signup error:', error.response?.data || error.message);
      throw error;
    }
  },

  // Logout user
  logout: async () => {
    try {
      await authAxios.post('/logout');
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    } catch (error) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      console.error('Logout error:', error.response?.data || error.message);
    }
  },

  // Get current user info
  getCurrentUser: async () => {
    try {
      const response = await authAxios.get('/me');
      return response.data;
    } catch (error) {
      console.error('Get user error:', error.response?.data || error.message);
      throw error;
    }
  },

  // Check if user is authenticated
  isAuthenticated: () => {
    return !!localStorage.getItem('token');
  },

  // Get stored user
  getStoredUser: () => {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  },

  // Google OAuth login
  googleAuth: async (googleToken) => {
    try {
      const response = await authAxios.post('/google', { token: googleToken });
      
      const token = response.data?.token;
      const userData = response.data?.data?.user || response.data?.user;

      if (token) {
        localStorage.setItem('token', token);
      }

      if (userData) {
        localStorage.setItem('user', JSON.stringify(userData));
      }
      
      return response.data;
    } catch (error) {
      console.error('Google auth error:', error.response?.data || error.message);
      throw error;
    }
  },
};
