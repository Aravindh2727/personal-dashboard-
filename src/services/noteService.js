// D:\new\personal-dashboard\src\services\noteService.js
import api from './api';

const noteService = {
  /// D:\new\personal-dashboard\src\services\noteService.js

// In the getNotes method, ensure it returns the full response
getNotes: async (page = 1, limit = 10, type = null, search = null) => {
  try {
    let url = `/notes?page=${page}&limit=${limit}`;
    if (type) url += `&type=${type}`;
    if (search) url += `&search=${search}`;
    
    console.log('Fetching notes from:', url);
    const response = await api.get(url);
    console.log('Notes response:', response.data);
    return response.data; // Return full response
  } catch (error) {
    console.error('Error in getNotes:', error);
    throw error;
  }
},

  // Get notes by type
  getNotesByType: async (type, page = 1, limit = 10) => {
    try {
      const response = await api.get(`/notes/types/${type}?page=${page}&limit=${limit}`);
      return response.data;
    } catch (error) {
      console.error('Error in getNotesByType:', error);
      throw error;
    }
  },

  // Get single note
  getNote: async (id) => {
    try {
      const response = await api.get(`/notes/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error in getNote:', error);
      throw error;
    }
  },

  // Create note
  createNote: async (noteData) => {
    try {
      // Ensure we're not sending userId
      const { userId, ...cleanData } = noteData;
      
      console.log('Creating note with data:', cleanData);
      const response = await api.post('/notes', cleanData);
      console.log('Create note response:', response.data);
      return response.data;
    } catch (error) {
      console.error('Error in createNote:', error.response?.data || error);
      throw error;
    }
  },

  // Update note
  updateNote: async (id, noteData) => {
    try {
      // Ensure we're not sending userId
      const { userId, ...cleanData } = noteData;
      
      console.log('Updating note with data:', cleanData);
      const response = await api.put(`/notes/${id}`, cleanData);
      console.log('Update note response:', response.data);
      return response.data;
    } catch (error) {
      console.error('Error in updateNote:', error.response?.data || error);
      throw error;
    }
  },

  // Delete note
  deleteNote: async (id) => {
    try {
      const response = await api.delete(`/notes/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error in deleteNote:', error);
      throw error;
    }
  },

  // Toggle pin
  togglePin: async (id) => {
    try {
      const response = await api.patch(`/notes/${id}/pin`);
      return response.data;
    } catch (error) {
      console.error('Error in togglePin:', error);
      throw error;
    }
  }
};

export default noteService;