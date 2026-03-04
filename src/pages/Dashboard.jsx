// D:\new\personal-dashboard\src\pages\Dashboard.jsx
import { useState, useEffect } from 'react'
import Card from '../components/common/Card'
import { FileText, Calendar, Folder, Briefcase, Clock, AlertCircle, RefreshCw } from 'lucide-react'
import { format } from 'date-fns'
import noteService from '../services/noteService'
import eventService from '../services/eventService'
import fileService from '../services/fileService'
import projectService from '../services/projectService'
import LoadingSpinner from '../components/common/LoadingSpinner'
import ErrorMessage from '../components/common/ErrorMessage'

export default function Dashboard() {
  const [notes, setNotes] = useState([])
  const [events, setEvents] = useState([])
  const [files, setFiles] = useState([])
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [recentActivities, setRecentActivities] = useState([])
  const [stats, setStats] = useState({
    notes: 0,
    events: 0,
    files: 0,
    projects: 0
  })

  useEffect(() => {
    loadDashboardData()
  }, [])

  const loadDashboardData = async () => {
    try {
      setLoading(true)
      setError(null)
      
      console.log('Loading dashboard data...')
      
      // Fetch all data in parallel with error handling for each
      const [notesRes, eventsRes, filesRes, projectsRes] = await Promise.allSettled([
        noteService.getNotes(1, 100),
        eventService.getEvents(null, null, 1, 100),
        fileService.getFiles(null, 1, 100),
        projectService.getProjects(null, null, 1, 100)
      ])

      // Extract data from settled promises with proper path checking
      let notesData = []
      let eventsData = []
      let filesData = []
      let projectsData = []

      // Handle Notes response
      if (notesRes.status === 'fulfilled' && notesRes.value) {
        console.log('Notes full response:', notesRes.value)
        if (notesRes.value.data?.data?.notes) {
          notesData = notesRes.value.data.data.notes
        } else if (notesRes.value.data?.notes) {
          notesData = notesRes.value.data.notes
        } else if (Array.isArray(notesRes.value.data)) {
          notesData = notesRes.value.data
        } else if (notesRes.value.notes) {
          notesData = notesRes.value.notes
        }
      }

      // Handle Events response
      if (eventsRes.status === 'fulfilled' && eventsRes.value) {
        console.log('Events full response:', eventsRes.value)
        if (eventsRes.value.data?.data?.events) {
          eventsData = eventsRes.value.data.data.events
        } else if (eventsRes.value.data?.events) {
          eventsData = eventsRes.value.data.events
        } else if (Array.isArray(eventsRes.value.data)) {
          eventsData = eventsRes.value.data
        } else if (eventsRes.value.events) {
          eventsData = eventsRes.value.events
        }
      }

      // Handle Files response
      if (filesRes.status === 'fulfilled' && filesRes.value) {
        console.log('Files full response:', filesRes.value)
        if (filesRes.value.data?.data?.files) {
          filesData = filesRes.value.data.data.files
        } else if (filesRes.value.data?.files) {
          filesData = filesRes.value.data.files
        } else if (Array.isArray(filesRes.value.data)) {
          filesData = filesRes.value.data
        } else if (filesRes.value.files) {
          filesData = filesRes.value.files
        }
      }

      // Handle Projects response
      if (projectsRes.status === 'fulfilled' && projectsRes.value) {
        console.log('Projects full response:', projectsRes.value)
        if (projectsRes.value.data?.data?.projects) {
          projectsData = projectsRes.value.data.data.projects
        } else if (projectsRes.value.data?.projects) {
          projectsData = projectsRes.value.data.projects
        } else if (Array.isArray(projectsRes.value.data)) {
          projectsData = projectsRes.value.data
        } else if (projectsRes.value.projects) {
          projectsData = projectsRes.value.projects
        }
      }

      console.log('Notes data:', notesData.length)
      console.log('Events data:', eventsData.length)
      console.log('Files data:', filesData.length)
      console.log('Projects data:', projectsData.length)

      setNotes(notesData)
      setEvents(eventsData)
      setFiles(filesData)
      setProjects(projectsData)

      // Update stats
      setStats({
        notes: notesData.length,
        events: eventsData.length,
        files: filesData.length,
        projects: projectsData.length
      })

      // Combine recent activities
      const activities = [
        ...notesData.slice(0, 3).map(n => ({ 
          type: 'note', 
          content: n.title || 'Untitled', 
          date: n.createdAt || n.updatedAt || new Date().toISOString(),
          id: n._id || Math.random().toString(),
          icon: FileText,
          color: 'text-blue-500',
          bgColor: 'bg-blue-100'
        })),
        ...eventsData.slice(0, 3).map(e => ({ 
          type: 'event', 
          content: e.title || 'Untitled Event', 
          date: e.date || e.createdAt || new Date().toISOString(),
          id: e._id || Math.random().toString(),
          icon: Calendar,
          color: 'text-green-500',
          bgColor: 'bg-green-100'
        })),
        ...filesData.slice(0, 3).map(f => ({ 
          type: 'file', 
          content: f.originalName || f.fileName || 'Unnamed File', 
          date: f.uploadedAt || f.createdAt || new Date().toISOString(),
          id: f._id || Math.random().toString(),
          icon: Folder,
          color: 'text-yellow-500',
          bgColor: 'bg-yellow-100'
        })),
        ...projectsData.slice(0, 3).map(p => ({ 
          type: 'project', 
          content: p.title || 'Untitled Project', 
          date: p.createdAt || new Date().toISOString(),
          id: p._id || Math.random().toString(),
          icon: Briefcase,
          color: 'text-purple-500',
          bgColor: 'bg-purple-100'
        }))
      ].sort((a, b) => {
        const dateA = a.date ? new Date(a.date).getTime() : 0
        const dateB = b.date ? new Date(b.date).getTime() : 0
        return dateB - dateA
      }).slice(0, 10)

      console.log('Recent activities:', activities.length)
      setRecentActivities(activities)

    } catch (err) {
      console.error('Error loading dashboard data:', err)
      setError(err.message || 'Failed to load dashboard data')
    } finally {
      setLoading(false)
    }
  }

  const handleRetry = () => {
    loadDashboardData()
  }

  const statsCards = [
    { name: 'Notes', value: stats.notes, icon: FileText, color: 'text-blue-500', bgColor: 'bg-blue-100 dark:bg-blue-900/20' },
    { name: 'Events', value: stats.events, icon: Calendar, color: 'text-green-500', bgColor: 'bg-green-100 dark:bg-green-900/20' },
    { name: 'Files', value: stats.files, icon: Folder, color: 'text-yellow-500', bgColor: 'bg-yellow-100 dark:bg-yellow-900/20' },
    { name: 'Projects', value: stats.projects, icon: Briefcase, color: 'text-purple-500', bgColor: 'bg-purple-100 dark:bg-purple-900/20' },
  ]

  if (loading) {
    return (
      <div className="min-h-[400px] flex flex-col items-center justify-center">
        <LoadingSpinner size="lg" />
        <p className="mt-4 text-gray-500 dark:text-gray-400">Loading your dashboard...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-[400px] flex flex-col items-center justify-center">
        <ErrorMessage message={error} onRetry={handleRetry} />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-semibold text-gray-900 dark:text-white">Dashboard</h1>
        <button
          onClick={handleRetry}
          className="p-2 text-gray-500 hover:text-blue-500 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
          title="Refresh"
        >
          <RefreshCw className="h-5 w-5" />
        </button>
      </div>
      
      {/* Stats Grid - This shows the counts ONCE */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {statsCards.map((stat) => (
          <Card key={stat.name} className="flex items-center hover:shadow-lg transition-shadow">
            <div className={`flex-shrink-0 p-3 rounded-lg ${stat.bgColor}`}>
              <stat.icon className={`h-6 w-6 ${stat.color}`} />
            </div>
            <div className="ml-5">
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{stat.name}</p>
              <p className="text-2xl font-semibold text-gray-900 dark:text-white">{stat.value}</p>
            </div>
          </Card>
        ))}
      </div>

      {/* Recent Activity */}
      <Card>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-medium text-gray-900 dark:text-white">Recent Activity</h2>
          {recentActivities.length > 0 && (
            <span className="text-xs text-gray-500 dark:text-gray-400">
              Last {recentActivities.length} activities
            </span>
          )}
        </div>
        
        <div className="flow-root">
          {recentActivities.length > 0 ? (
            <ul className="divide-y divide-gray-200 dark:divide-gray-700">
              {recentActivities.map((activity, index) => {
                const Icon = activity.icon
                return (
                  <li key={`${activity.type}-${activity.id}-${index}`} className="py-3">
                    <div className="flex items-center space-x-4">
                      <div className={`flex-shrink-0 p-2 rounded-lg ${activity.bgColor} dark:opacity-80`}>
                        <Icon className={`h-5 w-5 ${activity.color}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-gray-900 dark:text-white truncate font-medium">
                          {activity.content}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {activity.date ? format(new Date(activity.date), 'MMM d, yyyy h:mm a') : 'Date unknown'}
                        </p>
                      </div>
                      <div>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200">
                          {activity.type}
                        </span>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          ) : (
            <div className="text-center py-12">
              <Clock className="h-12 w-12 mx-auto text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                No recent activity
              </h3>
              <p className="text-gray-500 dark:text-gray-400 max-w-sm mx-auto">
                Start by creating some notes, adding events, uploading files, or creating projects. Your recent activity will appear here.
              </p>
              <div className="mt-6 flex flex-wrap gap-3 justify-center">
                <button
                  onClick={() => window.location.href = '/notes'}
                  className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors text-sm"
                >
                  Create Note
                </button>
                <button
                  onClick={() => window.location.href = '/calendar'}
                  className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors text-sm"
                >
                  Add Event
                </button>
                <button
                  onClick={() => window.location.href = '/files'}
                  className="px-4 py-2 bg-yellow-500 text-white rounded-lg hover:bg-yellow-600 transition-colors text-sm"
                >
                  Upload Files
                </button>
                <button
                  onClick={() => window.location.href = '/projects'}
                  className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition-colors text-sm"
                >
                  Create Project
                </button>
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* Removed the duplicate Quick Stats Summary section */}
    </div>
  )
}