// D:\new\personal-dashboard\src\pages\Calendar.jsx
import { useState, useEffect } from 'react'
import Card from '../components/common/Card'
import Button from '../components/common/Button'
import Modal from '../components/common/Modal'
import ConfirmDialog from '../components/common/ConfirmDialog'
import Input from '../components/common/Input'
import { ChevronLeft, ChevronRight, Plus, Edit2, Trash2 } from 'lucide-react'
import { format, addMonths, subMonths, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, parseISO } from 'date-fns'
import eventService from '../services/eventService'
import LoadingSpinner from '../components/common/LoadingSpinner'
import ErrorMessage from '../components/common/ErrorMessage'

export default function Calendar() {
  const [currentDate, setCurrentDate] = useState(new Date())
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [selectedEvent, setSelectedEvent] = useState(null)
  const [selectedDate, setSelectedDate] = useState(null)
  const [formData, setFormData] = useState({
    title: '',
    date: format(new Date(), 'yyyy-MM-dd'),
    time: '',
    description: '',
    isAllDay: false
  })

  useEffect(() => {
    loadEvents()
  }, [currentDate])

  const loadEvents = async () => {
    try {
      setLoading(true)
      setError(null)
      
      // Get events for current month
      const year = currentDate.getFullYear()
      const month = currentDate.getMonth() + 1
      const response = await eventService.getEventsByMonth(year, month)
      
      setEvents(response.data?.events || [])
    } catch (err) {
      console.error('Error loading events:', err)
      setError(err.message || 'Failed to load events')
    } finally {
      setLoading(false)
    }
  }

  const monthStart = startOfMonth(currentDate)
  const monthEnd = endOfMonth(currentDate)
  const monthDays = eachDayOfInterval({ start: monthStart, end: monthEnd })

  const handlePrevMonth = () => setCurrentDate(subMonths(currentDate, 1))
  const handleNextMonth = () => setCurrentDate(addMonths(currentDate, 1))

  const handleDateClick = (date) => {
    setSelectedDate(date)
    setSelectedEvent(null)
    setFormData({
      title: '',
      date: format(date, 'yyyy-MM-dd'),
      time: '',
      description: '',
      isAllDay: false
    })
    setIsModalOpen(true)
  }

  const handleEventClick = (event, e) => {
    e.stopPropagation()
    setSelectedEvent(event)
    setFormData({
      title: event.title,
      date: format(new Date(event.date), 'yyyy-MM-dd'),
      time: event.time || '',
      description: event.description || '',
      isAllDay: event.isAllDay || false
    })
    setIsModalOpen(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    try {
      setLoading(true)
      
      // Prepare event data with proper format
      const eventData = {
        title: formData.title,
        date: new Date(formData.date).toISOString(), // Send as ISO string
        description: formData.description,
        isAllDay: formData.isAllDay
      }

      // Only include time if not all day and time is provided
      if (!formData.isAllDay && formData.time) {
        eventData.time = formData.time
      }
      
      console.log('Creating event with data:', eventData)
      
      if (selectedEvent) {
        await eventService.updateEvent(selectedEvent._id, eventData)
      } else {
        await eventService.createEvent(eventData)
      }
      
      await loadEvents()
      setIsModalOpen(false)
    } catch (err) {
      console.error('Error saving event:', err)
      setError(err.response?.data?.message || err.message || 'Failed to save event')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async () => {
    try {
      setLoading(true)
      await eventService.deleteEvent(selectedEvent._id)
      await loadEvents()
      setIsDeleteDialogOpen(false)
      setSelectedEvent(null)
    } catch (err) {
      console.error('Error deleting event:', err)
      setError(err.message || 'Failed to delete event')
    } finally {
      setLoading(false)
    }
  }

  const getEventsForDate = (date) => {
    const dateStr = format(date, 'yyyy-MM-dd')
    return events.filter(event => {
      const eventDate = format(new Date(event.date), 'yyyy-MM-dd')
      return eventDate === dateStr
    })
  }

  if (loading && events.length === 0) {
    return <LoadingSpinner fullPage />
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-semibold text-gray-900 dark:text-white">Calendar</h1>
        <Button onClick={() => handleDateClick(new Date())}>
          <Plus className="h-4 w-4 mr-2" />
          Add Event
        </Button>
      </div>

      {error && <ErrorMessage message={error} onRetry={loadEvents} />}

      <Card>
        {/* Calendar Header */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
            {format(currentDate, 'MMMM yyyy')}
          </h2>
          <div className="flex space-x-2">
            <button
              onClick={handlePrevMonth}
              className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              onClick={handleNextMonth}
              className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Week Days */}
        <div className="grid grid-cols-7 gap-1 mb-2">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
            <div key={day} className="text-center text-sm font-medium text-gray-500 dark:text-gray-400 py-2">
              {day}
            </div>
          ))}
        </div>

        {/* Calendar Days */}
        <div className="grid grid-cols-7 gap-1">
          {monthDays.map((day, i) => {
            const dayEvents = getEventsForDate(day)
            const isToday = isSameDay(day, new Date())
            
            return (
              <div
                key={i}
                onClick={() => handleDateClick(day)}
                className={`min-h-[100px] p-2 border rounded-lg cursor-pointer transition-colors ${
                  isSameMonth(day, currentDate)
                    ? 'bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700'
                    : 'bg-gray-50 dark:bg-gray-900 text-gray-400'
                } ${isToday ? 'border-blue-500' : 'border-gray-200 dark:border-gray-700'}`}
              >
                <div className="text-right text-sm mb-1">
                  {format(day, 'd')}
                </div>
                <div className="space-y-1">
                  {dayEvents.slice(0, 2).map(event => (
                    <div
                      key={event._id}
                      onClick={(e) => handleEventClick(event, e)}
                      className="text-xs p-1 bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-200 rounded truncate cursor-pointer hover:bg-blue-200 dark:hover:bg-blue-800"
                    >
                      {event.time && `${event.time} `}{event.title}
                    </div>
                  ))}
                  {dayEvents.length > 2 && (
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      +{dayEvents.length - 2} more
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </Card>

      {/* Event Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={selectedEvent ? 'Edit Event' : 'New Event'}>
        <form onSubmit={handleSubmit}>
          <Input
            label="Title"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            required
          />
          
          <Input
            label="Date"
            type="date"
            value={formData.date}
            onChange={(e) => setFormData({ ...formData, date: e.target.value })}
            required
          />
          
          <div className="mb-4">
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={formData.isAllDay}
                onChange={(e) => setFormData({ ...formData, isAllDay: e.target.checked, time: '' })}
                className="rounded border-gray-300 text-blue-600 shadow-sm focus:border-blue-300 focus:ring focus:ring-blue-200 focus:ring-opacity-50"
              />
              <span className="text-sm text-gray-700 dark:text-gray-300">All day event</span>
            </label>
          </div>

          {!formData.isAllDay && (
            <Input
              label="Time"
              type="time"
              value={formData.time}
              onChange={(e) => setFormData({ ...formData, time: e.target.value })}
            />
          )}
          
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={3}
              className="w-full px-3 py-2 border rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            />
          </div>
          
          <div className="flex justify-between">
            {selectedEvent && (
              <Button
                type="button"
                variant="danger"
                onClick={() => {
                  setIsModalOpen(false)
                  setIsDeleteDialogOpen(true)
                }}
              >
                Delete
              </Button>
            )}
            <div className="flex space-x-3 ml-auto">
              <Button variant="secondary" onClick={() => setIsModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">
                {selectedEvent ? 'Update' : 'Create'}
              </Button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={isDeleteDialogOpen}
        onClose={() => setIsDeleteDialogOpen(false)}
        onConfirm={handleDelete}
        title="Delete Event"
        message="Are you sure you want to delete this event? This action cannot be undone."
      />
    </div>
  )
}