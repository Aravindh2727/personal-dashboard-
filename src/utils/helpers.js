/**
 * Format file size from bytes to human readable format
 * @param {number} bytes - File size in bytes
 * @returns {string} Formatted file size
 */
export const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

/**
 * Generate a unique ID
 * @returns {string} Unique ID
 */
export const generateId = () => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2)
}

/**
 * Truncate text to specified length
 * @param {string} text - Text to truncate
 * @param {number} length - Maximum length
 * @returns {string} Truncated text
 */
export const truncateText = (text, length = 50) => {
  if (!text) return ''
  if (text.length <= length) return text
  return text.substr(0, length) + '...'
}

/**
 * Debounce function to limit rate of function calls
 * @param {Function} func - Function to debounce
 * @param {number} wait - Wait time in milliseconds
 * @returns {Function} Debounced function
 */
export const debounce = (func, wait) => {
  let timeout
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout)
      func(...args)
    }
    clearTimeout(timeout)
    timeout = setTimeout(later, wait)
  }
}

/**
 * Validate email format
 * @param {string} email - Email to validate
 * @returns {boolean} Is valid email
 */
export const isValidEmail = (email) => {
  if (!email) return false
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return re.test(email)
}

/**
 * Get file extension from filename
 * @param {string} filename - File name
 * @returns {string} File extension
 */
export const getFileExtension = (filename) => {
  if (!filename) return ''
  return filename.slice((filename.lastIndexOf('.') - 1 >>> 0) + 2)
}

/**
 * Check if file is an image
 * @param {string} fileType - MIME type or extension
 * @returns {boolean} Is image
 */
export const isImageFile = (fileType) => {
  if (!fileType) return false
  return fileType.startsWith('image/') || ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'].includes(fileType.toLowerCase())
}

/**
 * Check if file is a video
 * @param {string} fileType - MIME type or extension
 * @returns {boolean} Is video
 */
export const isVideoFile = (fileType) => {
  if (!fileType) return false
  return fileType.startsWith('video/') || ['mp4', 'webm', 'ogg', 'mov', 'avi'].includes(fileType.toLowerCase())
}

/**
 * Check if file is a PDF
 * @param {string} fileType - MIME type or extension
 * @returns {boolean} Is PDF
 */
export const isPdfFile = (fileType) => {
  if (!fileType) return false
  return fileType === 'application/pdf' || fileType.toLowerCase() === 'pdf'
}

/**
 * Group array by key
 * @param {Array} array - Array to group
 * @param {string} key - Key to group by
 * @returns {Object} Grouped object
 */
export const groupBy = (array, key) => {
  if (!Array.isArray(array)) return {}
  return array.reduce((result, item) => {
    const groupKey = item[key]
    if (!result[groupKey]) {
      result[groupKey] = []
    }
    result[groupKey].push(item)
    return result
  }, {})
}

/**
 * Sort array by date
 * @param {Array} array - Array to sort
 * @param {string} dateKey - Key containing date
 * @param {boolean} ascending - Sort ascending
 * @returns {Array} Sorted array
 */
export const sortByDate = (array, dateKey, ascending = false) => {
  if (!Array.isArray(array)) return []
  return [...array].sort((a, b) => {
    const dateA = new Date(a[dateKey])
    const dateB = new Date(b[dateKey])
    return ascending ? dateA - dateB : dateB - dateA
  })
}

/**
 * Get initials from name
 * @param {string} name - Full name
 * @returns {string} Initials
 */
export const getInitials = (name) => {
  if (!name) return ''
  return name
    .split(' ')
    .map(word => word[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

/**
 * Format date to relative time (e.g., "2 hours ago")
 * @param {string|Date} date - Date to format
 * @returns {string} Relative time string
 */
export const formatRelativeTime = (date) => {
  if (!date) return ''
  
  const now = new Date()
  const then = new Date(date)
  const diffInSeconds = Math.floor((now - then) / 1000)
  
  const intervals = {
    year: 31536000,
    month: 2592000,
    week: 604800,
    day: 86400,
    hour: 3600,
    minute: 60,
    second: 1
  }
  
  for (const [unit, seconds] of Object.entries(intervals)) {
    const interval = Math.floor(diffInSeconds / seconds)
    if (interval >= 1) {
      return `${interval} ${unit}${interval === 1 ? '' : 's'} ago`
    }
  }
  
  return 'just now'
}

/**
 * Deep clone an object
 * @param {Object} obj - Object to clone
 * @returns {Object} Cloned object
 */
export const deepClone = (obj) => {
  try {
    return JSON.parse(JSON.stringify(obj))
  } catch (error) {
    console.error('Error cloning object:', error)
    return obj
  }
}

/**
 * Check if object is empty
 * @param {Object} obj - Object to check
 * @returns {boolean} Is empty
 */
export const isEmptyObject = (obj) => {
  return obj && Object.keys(obj).length === 0 && obj.constructor === Object
}

/**
 * Capitalize first letter of string
 * @param {string} str - String to capitalize
 * @returns {string} Capitalized string
 */
export const capitalizeFirstLetter = (str) => {
  if (!str) return ''
  return str.charAt(0).toUpperCase() + str.slice(1)
}

/**
 * Get contrasting text color (black or white) based on background color
 * @param {string} hexColor - Hex color code
 * @returns {string} 'black' or 'white'
 */
export const getContrastText = (hexColor) => {
  if (!hexColor) return 'black'
  
  // Remove # if present
  const hex = hexColor.replace('#', '')
  
  // Convert to RGB
  const r = parseInt(hex.substr(0, 2), 16)
  const g = parseInt(hex.substr(2, 2), 16)
  const b = parseInt(hex.substr(4, 2), 16)
  
  // Calculate luminance
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  
  return luminance > 0.5 ? 'black' : 'white'
}

/**
 * Parse tech stack string to array
 * @param {string} techStack - Comma separated tech stack
 * @returns {Array} Array of tech items
 */
export const parseTechStack = (techStack) => {
  if (!techStack) return []
  return techStack.split(',').map(t => t.trim()).filter(t => t)
}

/**
 * Format tech stack array to string
 * @param {Array} techArray - Array of tech items
 * @returns {string} Comma separated string
 */
export const formatTechStack = (techArray) => {
  if (!Array.isArray(techArray)) return ''
  return techArray.join(', ')
}

export default {
  formatFileSize,
  generateId,
  truncateText,
  debounce,
  isValidEmail,
  getFileExtension,
  isImageFile,
  isVideoFile,
  isPdfFile,
  groupBy,
  sortByDate,
  getInitials,
  formatRelativeTime,
  deepClone,
  isEmptyObject,
  capitalizeFirstLetter,
  getContrastText,
  parseTechStack,
  formatTechStack
}