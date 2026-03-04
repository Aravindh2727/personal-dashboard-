// D:\new\personal-dashboard\src\services\resumeService.js
import api from './api';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const resumeService = {
  // Get resume
  getResume: async () => {
    try {
      const response = await api.get('/resume');
      return response.data;
    } catch (error) {
      console.error('Error in getResume:', error);
      throw error;
    }
  },

  // Upload resume
  uploadResume: async (file) => {
    try {
      const formData = new FormData();
      formData.append('resume', file);
      
      const response = await api.post('/resume/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return response.data;
    } catch (error) {
      console.error('Error in uploadResume:', error);
      throw error;
    }
  },

  // Download resume
  downloadResume: async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE}/resume/download`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (!response.ok) {
        throw new Error('Failed to download resume');
      }
      
      return response.blob();
    } catch (error) {
      console.error('Error in downloadResume:', error);
      throw error;
    }
  },

  // Delete resume
  deleteResume: async () => {
    try {
      const response = await api.delete('/resume');
      return response.data;
    } catch (error) {
      console.error('Error in deleteResume:', error);
      throw error;
    }
  },

  // Get resume view URL with token
  getResumeViewUrl: () => {
    const token = localStorage.getItem('token');
    return `${API_BASE}/view/resume?token=${token}`;
  },

  // Get resume download URL with token
  getResumeDownloadUrl: () => {
    const token = localStorage.getItem('token');
    return `${API_BASE}/view/resume?token=${token}&download=true`;
  },

  // Preview resume in new tab
  previewResume: () => {
    const url = resumeService.getResumeViewUrl();
    window.open(url, '_blank');
  },

  // Download resume in new tab
  downloadResumeInNewTab: () => {
    const url = resumeService.getResumeDownloadUrl();
    window.open(url, '_blank');
  }
};

export default resumeService;