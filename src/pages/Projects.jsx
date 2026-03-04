// D:\new\personal-dashboard\src\pages\Projects.jsx
import { useState, useEffect } from 'react'
import Card from '../components/common/Card'
import Button from '../components/common/Button'
import Modal from '../components/common/Modal'
import ConfirmDialog from '../components/common/ConfirmDialog'
import Input from '../components/common/Input'
import { Plus, Edit2, Trash2, ExternalLink, Github, AlertCircle, Loader } from 'lucide-react'
import projectService from '../services/projectService'
import LoadingSpinner from '../components/common/LoadingSpinner'
import ErrorMessage from '../components/common/ErrorMessage'

export default function Projects() {
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [selectedProject, setSelectedProject] = useState(null)
  const [saving, setSaving] = useState(false)
  const [formErrors, setFormErrors] = useState({})
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    techStack: '',
    link: '',
    github: ''
  })

  useEffect(() => {
    loadProjects()
  }, [])

  const loadProjects = async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await projectService.getProjects()
      console.log('Projects loaded:', response.data?.projects)
      setProjects(response.data?.projects || [])
    } catch (err) {
      console.error('Error loading projects:', err)
      setError(err.message || 'Failed to load projects')
    } finally {
      setLoading(false)
    }
  }

  const handleOpenModal = (project = null) => {
    setFormErrors({})
    if (project) {
      setSelectedProject(project)
      setFormData({
        title: project.title,
        description: project.description,
        techStack: project.techStack ? project.techStack.join(', ') : '',
        link: project.demoLink || '',
        github: project.githubLink || ''
      })
    } else {
      setSelectedProject(null)
      setFormData({
        title: '',
        description: '',
        techStack: '',
        link: '',
        github: ''
      })
    }
    setIsModalOpen(true)
  }

  const validateForm = () => {
    const errors = {}
    
    if (!formData.title.trim()) {
      errors.title = 'Title is required'
    }
    
    if (!formData.description.trim()) {
      errors.description = 'Description is required'
    }
    
    // Validate GitHub URL if provided
    if (formData.github.trim()) {
      const githubUrl = formData.github.trim()
      const githubRegex = /^(https?:\/\/)?(www\.)?github\.com\/[\w-]+(\/[\w.-]+)?$/
      if (!githubRegex.test(githubUrl)) {
        errors.github = 'Please enter a valid GitHub URL (e.g., https://github.com/username/repo)'
      }
    }
    
    // Validate demo URL if provided
    if (formData.link.trim()) {
      const demoUrl = formData.link.trim()
      if (!demoUrl.startsWith('http://') && !demoUrl.startsWith('https://')) {
        errors.link = 'Demo URL must start with http:// or https://'
      }
    }
    
    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!validateForm()) {
      return
    }
    
    try {
      setSaving(true)
      setError(null)
      
      const projectData = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        techStack: formData.techStack.split(',').map(t => t.trim()).filter(t => t),
        demoLink: formData.link.trim() || undefined,
        githubLink: formData.github.trim() || undefined
      }
      
      console.log('Submitting project data:', projectData)
      
      let response
      if (selectedProject) {
        response = await projectService.updateProject(selectedProject._id, projectData)
      } else {
        response = await projectService.createProject(projectData)
      }
      
      console.log('Project saved:', response)
      await loadProjects()
      setIsModalOpen(false)
      
    } catch (err) {
      console.error('Error saving project:', err)
      setError(err.response?.data?.message || err.message || 'Failed to save project')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    try {
      setLoading(true)
      await projectService.deleteProject(selectedProject._id)
      await loadProjects()
      setIsDeleteDialogOpen(false)
      setSelectedProject(null)
    } catch (err) {
      console.error('Error deleting project:', err)
      setError(err.message || 'Failed to delete project')
    } finally {
      setLoading(false)
    }
  }

  const formatUrl = (url) => {
    if (!url) return '#'
    if (url.startsWith('http://') || url.startsWith('https://')) {
      return url
    }
    return `https://${url}`
  }

  if (loading && projects.length === 0) {
    return <LoadingSpinner fullPage />
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-semibold text-gray-900 dark:text-white">Projects</h1>
        <Button onClick={() => handleOpenModal()}>
          <Plus className="h-4 w-4 mr-2" />
          New Project
        </Button>
      </div>

      {error && <ErrorMessage message={error} onRetry={loadProjects} />}

      {projects.length > 0 ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {projects.map(project => (
            <Card key={project._id} className="flex flex-col hover:shadow-xl transition-shadow">
              <div className="flex justify-between items-start mb-3">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  {project.title}
                </h3>
                <div className="flex space-x-2">
                  <button
                    onClick={() => handleOpenModal(project)}
                    className="text-gray-500 hover:text-blue-500"
                    title="Edit"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => {
                      setSelectedProject(project)
                      setIsDeleteDialogOpen(true)
                    }}
                    className="text-gray-500 hover:text-red-500"
                    title="Delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              
              <p className="text-gray-600 dark:text-gray-300 text-sm mb-4 flex-1">
                {project.description}
              </p>
              
              {project.techStack && project.techStack.length > 0 && (
                <div className="mb-4">
                  <div className="flex flex-wrap gap-2">
                    {project.techStack.map((tech, index) => (
                      <span
                        key={index}
                        className="px-2 py-1 text-xs bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              
              <div className="flex space-x-3 pt-3 border-t border-gray-200 dark:border-gray-700">
                {project.demoLink && (
                  <a
                    href={formatUrl(project.demoLink)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center text-sm text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    <ExternalLink className="h-4 w-4 mr-1" />
                    Live Demo
                  </a>
                )}
                {project.githubLink && (
                  <a
                    href={formatUrl(project.githubLink)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center text-sm text-gray-600 dark:text-gray-400 hover:underline"
                  >
                    <Github className="h-4 w-4 mr-1" />
                    GitHub
                  </a>
                )}
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="text-center py-12">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
            No projects yet
          </h3>
          <p className="text-gray-500 dark:text-gray-400 mb-4">
            Create your first project to showcase your work
          </p>
          <Button onClick={() => handleOpenModal()}>
            <Plus className="h-4 w-4 mr-2" />
            Create Project
          </Button>
        </Card>
      )}

      {/* Project Modal */}
      <Modal isOpen={isModalOpen} onClose={() => !saving && setIsModalOpen(false)} title={selectedProject ? 'Edit Project' : 'New Project'}>
        <form onSubmit={handleSubmit}>
          {error && (
            <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg text-sm flex items-start">
              <AlertCircle className="h-5 w-5 mr-2 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
          
          <Input
            label="Project Title"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            error={formErrors.title}
            required
            disabled={saving}
          />
          
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={3}
              className={`w-full px-3 py-2 border rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white ${
                formErrors.description ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
              }`}
              required
              disabled={saving}
            />
            {formErrors.description && (
              <p className="mt-1 text-xs text-red-500">{formErrors.description}</p>
            )}
          </div>
          
          <Input
            label="Tech Stack (comma separated)"
            value={formData.techStack}
            onChange={(e) => setFormData({ ...formData, techStack: e.target.value })}
            placeholder="React, Node.js, MongoDB"
            disabled={saving}
          />
          
          <Input
            label="Live Demo URL"
            type="url"
            value={formData.link}
            onChange={(e) => setFormData({ ...formData, link: e.target.value })}
            placeholder="https://your-demo.com"
            error={formErrors.link}
            disabled={saving}
          />
          
          <Input
            label="GitHub URL"
            type="url"
            value={formData.github}
            onChange={(e) => setFormData({ ...formData, github: e.target.value })}
            placeholder="https://github.com/username/repo"
            error={formErrors.github}
            disabled={saving}
          />
          
          <div className="flex justify-end space-x-3 mt-4">
            <Button 
              variant="secondary" 
              onClick={() => setIsModalOpen(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button 
              type="submit"
              disabled={saving}
            >
              {saving ? (
                <span className="flex items-center">
                  <Loader className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </span>
              ) : (
                selectedProject ? 'Update' : 'Create'
              )}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={isDeleteDialogOpen}
        onClose={() => setIsDeleteDialogOpen(false)}
        onConfirm={handleDelete}
        title="Delete Project"
        message="Are you sure you want to delete this project? This action cannot be undone."
      />
    </div>
  )
}