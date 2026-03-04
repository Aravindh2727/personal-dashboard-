// D:\new\personal-dashboard\src\services\authService.js
import api from './api';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const authService = {
  // Google OAuth login
  loginWithGoogle: () => {
    const timestamp = Date.now();
    const authUrl = `${API_BASE}/auth/google?_t=${timestamp}`;
    window.location.href = authUrl;
  },

  // Handle OAuth callback
  handleCallback: async (token) => {
    try {
      localStorage.setItem('token', token);
      const response = await api.get('/auth/me');
      
      if (response.data?.data?.user) {
        const userData = response.data.data.user;
        console.log('AuthService: User data from callback:', {
          name: userData.name,
          email: userData.email,
          hasProfilePhoto: !!userData.profilePhoto
        });
        localStorage.setItem('user', JSON.stringify(userData));
      }
      return response.data;
    } catch (error) {
      console.error('Error in handleCallback:', error);
      localStorage.removeItem('token');
      throw error;
    }
  },

  // Get current user
  getCurrentUser: async () => {
    try {
      const response = await api.get('/auth/me');
      console.log('AuthService: getCurrentUser response:', response.data);
      return response.data;
    } catch (error) {
      console.error('Error fetching current user:', error);
      throw error;
    }
  },

  // Update profile
  updateProfile: async (userData) => {
    try {
      console.log('AuthService: Updating profile with:', userData);
      
      // Only send the fields that have changed
      // Don't send empty strings for fields that should be null
      const payload = {};
      
      if (userData.name !== undefined) payload.name = userData.name;
      if (userData.bio !== undefined) payload.bio = userData.bio;
      if (userData.profilePhoto !== undefined) payload.profilePhoto = userData.profilePhoto;
      if (userData.socialLinks !== undefined) payload.socialLinks = userData.socialLinks;
      
      console.log('AuthService: Sending payload:', payload);
      
      const response = await api.put('/auth/profile', payload, {
        headers: {
          'Content-Type': 'application/json',
        },
        timeout: 30000
      });
      
      console.log('AuthService: Update response:', response.data);
      
      if (response.data?.data?.user) {
        const updatedUser = response.data.data.user;
        console.log('AuthService: Updated user:', {
          name: updatedUser.name,
          email: updatedUser.email,
          hasProfilePhoto: !!updatedUser.profilePhoto,
          socialLinksCount: updatedUser.socialLinks?.length || 0
        });
        
        // Get existing user data from localStorage
        const existingUser = JSON.parse(localStorage.getItem('user') || '{}');
        
        // Merge the updated user with existing data
        const mergedUser = {
          ...existingUser,
          ...updatedUser,
          // Ensure arrays are properly handled
          socialLinks: updatedUser.socialLinks || existingUser.socialLinks || []
        };
        
        localStorage.setItem('user', JSON.stringify(mergedUser));
        return response.data;
      }
      
      return response.data;
    } catch (error) {
      console.error('AuthService: Update error:', error);
      
      if (error.code === 'ECONNABORTED') {
        throw new Error('Request timeout. Please try again.');
      }
      
      if (error.response) {
        console.error('Error response data:', error.response.data);
        
        switch (error.response.status) {
          case 413:
            throw new Error('Profile photo too large. Please use a smaller image.');
          case 400:
            throw new Error(error.response.data?.message || 'Invalid profile data.');
          case 401:
            throw new Error('Your session has expired. Please login again.');
          case 500:
            throw new Error('Server error. Please try again later.');
          default:
            throw new Error(error.response.data?.message || 'Failed to update profile.');
        }
      } else if (error.request) {
        throw new Error('No response from server. Please check your connection.');
      } else {
        throw new Error(error.message || 'Failed to update profile.');
      }
    }
  },

  // Logout
  logout: async () => {
    try {
      await api.post('/auth/logout');
    } catch (error) {
      console.error('Error during logout:', error);
    } finally {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    }
  },

  // Delete account
  deleteAccount: async () => {
    try {
      const response = await api.delete('/auth/account');
      return response.data;
    } catch (error) {
      console.error('Error deleting account:', error);
      throw error;
    } finally {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    }
  },

  // Check if user is authenticated
  isAuthenticated: () => {
    return !!localStorage.getItem('token');
  },

  // Get stored user data
  getStoredUser: () => {
    const userStr = localStorage.getItem('user');
    try {
      return userStr ? JSON.parse(userStr) : null;
    } catch {
      return null;
    }
  },

  // Clear all auth data
  clearAuthData: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  },

  // Validate token
  validateToken: async () => {
    try {
      await api.get('/auth/me');
      return true;
    } catch (error) {
      if (error.response?.status === 401) {
        authService.clearAuthData();
      }
      return false;
    }
  },

  // Get auth status with rate limit info
  getAuthStatus: async () => {
    try {
      const response = await api.get('/auth/me');
      return {
        authenticated: true,
        user: response.data?.data?.user,
        rateLimited: false
      };
    } catch (error) {
      if (error.response?.status === 429) {
        return {
          authenticated: false,
          user: null,
          rateLimited: true,
          retryAfter: error.response.headers['retry-after'] || 60
        };
      }
      return {
        authenticated: false,
        user: null,
        rateLimited: false
      };
    }
  }
};

export default authService;