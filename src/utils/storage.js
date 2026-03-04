export const storageKeys = {
  NOTES: 'notes',
  EVENTS: 'events',
  FILES: 'files',
  PROJECTS: 'projects',
  RESUME: 'resume',
  MEDIA: 'media',
  PROFILE: 'profile'
}

export const getInitialData = (key, defaultValue) => {
  try {
    const item = localStorage.getItem(key)
    return item ? JSON.parse(item) : defaultValue
  } catch {
    return defaultValue
  }
}