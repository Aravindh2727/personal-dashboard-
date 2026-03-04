// D:\new\personal-dashboard\src\services\eventService.js
import api from './api';

const eventService = {
 // In the getEvents method
getEvents: async (start = null, end = null, page = 1, limit = 50) => {
  try {
    let url = `/events?page=${page}&limit=${limit}`;
    if (start) url += `&start=${start}`;
    if (end) url += `&end=${end}`;
    
    const response = await api.get(url);
    return response.data; // Return full response
  } catch (error) {
    console.error('Error in getEvents:', error);
    throw error;
  }
},

  // Get upcoming events
  getUpcomingEvents: async (limit = 5) => {
    try {
      const response = await api.get(`/events/upcoming?limit=${limit}`);
      return response.data;
    } catch (error) {
      console.error('Error in getUpcomingEvents:', error);
      throw error;
    }
  },

  // Get events by date
  getEventsByDate: async (date) => {
    try {
      const response = await api.get(`/events/date/${date}`);
      return response.data;
    } catch (error) {
      console.error('Error in getEventsByDate:', error);
      throw error;
    }
  },

  // Get events by month
  getEventsByMonth: async (year, month) => {
    try {
      const response = await api.get(`/events/month/${year}/${month}`);
      return response.data;
    } catch (error) {
      console.error('Error in getEventsByMonth:', error);
      throw error;
    }
  },

  // Get single event
  getEvent: async (id) => {
    try {
      const response = await api.get(`/events/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error in getEvent:', error);
      throw error;
    }
  },

  // Create event
  createEvent: async (eventData) => {
    try {
      // Ensure we're not sending userId
      const { userId, ...cleanData } = eventData;
      
      // Ensure date is in correct format
      if (cleanData.date && !(cleanData.date instanceof Date)) {
        cleanData.date = new Date(cleanData.date);
      }
      
      console.log('Sending create event request:', cleanData);
      const response = await api.post('/events', cleanData);
      return response.data;
    } catch (error) {
      console.error('Error in createEvent:', error.response?.data || error);
      throw error;
    }
  },

  // Update event
  updateEvent: async (id, eventData) => {
    try {
      // Ensure we're not sending userId
      const { userId, ...cleanData } = eventData;
      
      // Ensure date is in correct format
      if (cleanData.date && !(cleanData.date instanceof Date)) {
        cleanData.date = new Date(cleanData.date);
      }
      
      console.log('Sending update event request:', cleanData);
      const response = await api.put(`/events/${id}`, cleanData);
      return response.data;
    } catch (error) {
      console.error('Error in updateEvent:', error.response?.data || error);
      throw error;
    }
  },

  // Delete event
  deleteEvent: async (id) => {
    try {
      const response = await api.delete(`/events/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error in deleteEvent:', error);
      throw error;
    }
  }
};

export default eventService;