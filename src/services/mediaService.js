// D:\new\personal-dashboard\src\services\mediaService.js
import api from './api';

const mediaService = {
  // Get all media
  getMedia: async (type = null, page = 1, limit = 20) => {
    try {
      let url = `/media?page=${page}&limit=${limit}`;
      if (type) url += `&type=${type}`;
      
      const response = await api.get(url);
      return response.data;
    } catch (error) {
      console.error('Error in getMedia:', error);
      throw error;
    }
  },

  // Search media
  searchMedia: async (query) => {
    try {
      const response = await api.get(`/media/search?q=${query}`);
      return response.data;
    } catch (error) {
      console.error('Error in searchMedia:', error);
      throw error;
    }
  },

  // Get single media item
  getMediaItem: async (id) => {
    try {
      const response = await api.get(`/media/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error in getMediaItem:', error);
      throw error;
    }
  },

  // Upload single media
  uploadMedia: async (file, caption = '', tags = '') => {
    try {
      const formData = new FormData();
      formData.append('media', file);
      formData.append('caption', caption);
      formData.append('tags', tags);
      
      const response = await api.post('/media/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return response.data;
    } catch (error) {
      console.error('Error in uploadMedia:', error);
      throw error;
    }
  },

  // Upload multiple media
  uploadMultipleMedia: async (files, caption = '', tags = '') => {
    try {
      const formData = new FormData();
      files.forEach(file => formData.append('media', file));
      formData.append('caption', caption);
      formData.append('tags', tags);
      
      const response = await api.post('/media/upload-multiple', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return response.data;
    } catch (error) {
      console.error('Error in uploadMultipleMedia:', error);
      throw error;
    }
  },

  // Update media
  updateMedia: async (id, caption, tags) => {
    try {
      const response = await api.put(`/media/${id}`, { caption, tags });
      return response.data;
    } catch (error) {
      console.error('Error in updateMedia:', error);
      throw error;
    }
  },

  // Delete media
  deleteMedia: async (id) => {
    try {
      const response = await api.delete(`/media/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error in deleteMedia:', error);
      throw error;
    }
  },

  // Get media view URL
  getMediaViewUrl: (id) => {
    const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
    return `${API_BASE}/view/file/${id}`;
  }
};

export default mediaService;