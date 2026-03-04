// D:\new\personal-dashboard\src\pages\Notes.jsx
import { useState, useEffect } from 'react'
import Card from '../components/common/Card'
import Button from '../components/common/Button'
import Input from '../components/common/Input'
import Modal from '../components/common/Modal'
import ConfirmDialog from '../components/common/ConfirmDialog'
import { Plus, Search, Edit2, Trash2, Calendar as CalendarIcon } from 'lucide-react'
import { format } from 'date-fns'
import noteService from '../services/noteService'
import LoadingSpinner from '../components/common/LoadingSpinner'
import ErrorMessage from '../components/common/ErrorMessage'

export default function Notes() {
  const [notes, setNotes] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [selectedNote, setSelectedNote] = useState(null)
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    type: 'general',
    tags: []
  })

  useEffect(() => {
    loadNotes()
  }, [])

  const loadNotes = async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await noteService.getNotes(1, 100)
      console.log('Notes response:', response) // Debug log
      
      // Handle different response structures
      if (response?.data?.data?.notes) {
        setNotes(response.data.data.notes)
      } else if (response?.data?.notes) {
        setNotes(response.data.notes)
      } else if (Array.isArray(response?.data)) {
        setNotes(response.data)
      } else {
        setNotes([])
      }
    } catch (err) {
      console.error('Error loading notes:', err)
      setError(err.message || 'Failed to load notes')
    } finally {
      setLoading(false)
    }
  }

  const handleOpenModal = (note = null) => {
    if (note) {
      setSelectedNote(note)
      setFormData({
        title: note.title,
        content: note.content,
        type: note.type || 'general',
        tags: note.tags || []
      })
    } else {
      setSelectedNote(null)
      setFormData({
        title: '',
        content: '',
        type: 'general',
        tags: []
      })
    }
    setIsModalOpen(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    try {
      setLoading(true)
      setError(null)
      
      const noteData = {
        title: formData.title,
        content: formData.content,
        type: formData.type,
        tags: formData.tags
      }
      
      console.log('Saving note:', noteData)
      
      let response
      if (selectedNote) {
        response = await noteService.updateNote(selectedNote._id, noteData)
      } else {
        response = await noteService.createNote(noteData)
      }
      
      console.log('Save response:', response)
      
      // Reload notes after successful save
      await loadNotes()
      setIsModalOpen(false)
    } catch (err) {
      console.error('Error saving note:', err)
      setError(err.response?.data?.message || err.message || 'Failed to save note')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!selectedNote) return
    
    try {
      setLoading(true)
      setError(null)
      await noteService.deleteNote(selectedNote._id)
      await loadNotes()
      setIsDeleteDialogOpen(false)
      setSelectedNote(null)
    } catch (err) {
      console.error('Error deleting note:', err)
      setError(err.message || 'Failed to delete note')
    } finally {
      setLoading(false)
    }
  }

  const filteredNotes = notes.filter(note =>
    note.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    note.content?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const dailyNotes = filteredNotes.filter(n => n.type === 'daily')
  const generalNotes = filteredNotes.filter(n => n.type !== 'daily')

  if (loading && notes.length === 0) {
    return <LoadingSpinner fullPage />
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-semibold text-gray-900 dark:text-white">Notes</h1>
        <Button onClick={() => handleOpenModal()}>
          <Plus className="h-4 w-4 mr-2" />
          New Note
        </Button>
      </div>

      {error && <ErrorMessage message={error} onRetry={loadNotes} />}

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
        <input
          type="text"
          placeholder="Search notes..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10 pr-4 py-2 w-full border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
        />
      </div>

      {/* Daily Notes Section */}
      {dailyNotes.length > 0 && (
        <div>
          <h2 className="text-lg font-medium text-gray-900 dark:text-white mb-3 flex items-center">
            <CalendarIcon className="h-5 w-5 mr-2" />
            Daily Notes
          </h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {dailyNotes.map(note => (
              <NoteCard
                key={note._id}
                note={note}
                onEdit={() => handleOpenModal(note)}
                onDelete={() => {
                  setSelectedNote(note)
                  setIsDeleteDialogOpen(true)
                }}
              />
            ))}
          </div>
        </div>
      )}

      {/* General Notes */}
      {generalNotes.length > 0 && (
        <div>
          <h2 className="text-lg font-medium text-gray-900 dark:text-white mb-3">All Notes</h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {generalNotes.map(note => (
              <NoteCard
                key={note._id}
                note={note}
                onEdit={() => handleOpenModal(note)}
                onDelete={() => {
                  setSelectedNote(note)
                  setIsDeleteDialogOpen(true)
                }}
              />
            ))}
          </div>
        </div>
      )}

      {!loading && filteredNotes.length === 0 && (
        <Card className="text-center py-12">
          <p className="text-gray-500 dark:text-gray-400">
            {searchTerm ? 'No notes match your search' : 'No notes yet. Create your first note!'}
          </p>
          {!searchTerm && (
            <Button 
              variant="primary" 
              className="mt-4"
              onClick={() => handleOpenModal()}
            >
              <Plus className="h-4 w-4 mr-2" />
              Create Your First Note
            </Button>
          )}
        </Card>
      )}

      {/* Note Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={selectedNote ? 'Edit Note' : 'New Note'}>
        <form onSubmit={handleSubmit}>
          <Input
            label="Title"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            required
          />
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Type
            </label>
            <select
              value={formData.type}
              onChange={(e) => setFormData({ ...formData, type: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            >
              <option value="general">General</option>
              <option value="daily">Daily</option>
              <option value="idea">Idea</option>
              <option value="todo">Todo</option>
            </select>
          </div>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Content
            </label>
            <textarea
              value={formData.content}
              onChange={(e) => setFormData({ ...formData, content: e.target.value })}
              rows={5}
              className="w-full px-3 py-2 border rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              required
            />
          </div>
          <div className="flex justify-end space-x-3">
            <Button variant="secondary" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Saving...' : (selectedNote ? 'Update' : 'Create')}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={isDeleteDialogOpen}
        onClose={() => setIsDeleteDialogOpen(false)}
        onConfirm={handleDelete}
        title="Delete Note"
        message="Are you sure you want to delete this note? This action cannot be undone."
      />
    </div>
  )
}

function NoteCard({ note, onEdit, onDelete }) {
  return (
    <Card className="hover:shadow-lg transition-shadow">
      <div className="flex justify-between items-start mb-2">
        <h3 className="font-semibold text-gray-900 dark:text-white">{note.title}</h3>
        <div className="flex space-x-2">
          <button onClick={onEdit} className="text-gray-500 hover:text-blue-500">
            <Edit2 className="h-4 w-4" />
          </button>
          <button onClick={onDelete} className="text-gray-500 hover:text-red-500">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
      <p className="text-gray-600 dark:text-gray-300 text-sm mb-2 line-clamp-3">
        {note.content}
      </p>
      <div className="flex justify-between items-center text-xs text-gray-500 dark:text-gray-400">
        <span className="capitalize px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded">
          {note.type || 'general'}
        </span>
        <span>{note.createdAt ? format(new Date(note.createdAt), 'MMM d, yyyy') : ''}</span>
      </div>
    </Card>
  )
}