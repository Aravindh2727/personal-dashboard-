// D:\new\personal-dashboard\src\services\projectService.js
import api from './api';

const projectService = {
  // Get all projects
  getProjects: async (status = null, featured = null, page = 1, limit = 10) => {
    try {
      let url = `/projects?page=${page}&limit=${limit}`;
      if (status) url += `&status=${status}`;
      if (featured) url += `&featured=${featured}`;
      
      const response = await api.get(url);
      return response.data;
    } catch (error) {
      console.error('Error in getProjects:', error);
      throw error;
    }
  },

  // Search projects
  searchProjects: async (query) => {
    try {
      const response = await api.get(`/projects/search?q=${query}`);
      return response.data;
    } catch (error) {
      console.error('Error in searchProjects:', error);
      throw error;
    }
  },

  // Get single project
  getProject: async (id) => {
    try {
      const response = await api.get(`/projects/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error in getProject:', error);
      throw error;
    }
  },

  // Create project
  createProject: async (projectData) => {
    try {
      // Clean up the data - remove undefined values
      const cleanData = {}
      
      // Only include fields that have values
      if (projectData.title) cleanData.title = projectData.title
      if (projectData.description) cleanData.description = projectData.description
      if (projectData.techStack) cleanData.techStack = projectData.techStack
      
      // Handle URLs - only include if they have values
      if (projectData.demoLink) cleanData.demoLink = projectData.demoLink
      if (projectData.githubLink) cleanData.githubLink = projectData.githubLink
      
      console.log('Creating project with cleaned data:', cleanData)
      
      const response = await api.post('/projects', cleanData)
      return response.data
    } catch (error) {
      console.error('Error in createProject:', error.response?.data || error)
      throw error
    }
  },

  // Update project
  updateProject: async (id, projectData) => {
    try {
      // Clean up the data - remove undefined values
      const cleanData = {}
      
      // Only include fields that have values
      if (projectData.title) cleanData.title = projectData.title
      if (projectData.description) cleanData.description = projectData.description
      if (projectData.techStack) cleanData.techStack = projectData.techStack
      
      // Handle URLs - only include if they have values
      if (projectData.demoLink) cleanData.demoLink = projectData.demoLink
      if (projectData.githubLink) cleanData.githubLink = projectData.githubLink
      
      console.log('Updating project with cleaned data:', cleanData)
      
      const response = await api.put(`/projects/${id}`, cleanData)
      return response.data
    } catch (error) {
      console.error('Error in updateProject:', error.response?.data || error)
      throw error
    }
  },

  // Delete project
  deleteProject: async (id) => {
    try {
      const response = await api.delete(`/projects/${id}`)
      return response.data
    } catch (error) {
      console.error('Error in deleteProject:', error)
      throw error
    }
  },

  // Toggle featured
  toggleFeatured: async (id) => {
    try {
      const response = await api.patch(`/projects/${id}/feature`)
      return response.data
    } catch (error) {
      console.error('Error in toggleFeatured:', error)
      throw error
    }
  },

  // Update status
  updateStatus: async (id, status) => {
    try {
      const response = await api.patch(`/projects/${id}/status`, { status })
      return response.data
    } catch (error) {
      console.error('Error in updateStatus:', error)
      throw error
    }
  }
}

export default projectService