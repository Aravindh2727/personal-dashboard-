// D:\new\personal-dashboard\src\components\layout\Navbar.jsx
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import ThemeToggle from '../ui/ThemeToggle'
import { LogOut, User, Camera } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useState, useEffect } from 'react'

export default function Navbar() {
  const { user, logout } = useAuth()
  const { isDark, toggleTheme } = useTheme()
  const [imageError, setImageError] = useState(false)
  const [currentPhoto, setCurrentPhoto] = useState(null)

  // Update current photo when user changes
  useEffect(() => {
    if (user?.profilePhoto) {
      console.log('Navbar: User profile photo updated:', user.profilePhoto.substring(0, 50) + '...')
      setCurrentPhoto(user.profilePhoto)
      setImageError(false)
    } else {
      setCurrentPhoto(null)
    }
  }, [user?.profilePhoto, user])

  const handleImageError = () => {
    console.log('Navbar: Failed to load profile image')
    setImageError(true)
  }

  const getInitials = (name) => {
    if (!name) return 'U'
    return name
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2)
  }

  return (
    <nav className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 sticky top-0 z-30">
      <div className="px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex-1" />
          
          <div className="flex items-center space-x-4">
            <ThemeToggle isDark={isDark} toggle={toggleTheme} />
            
            <Link to="/profile" className="flex items-center space-x-3 group">
              {/* Profile Photo */}
              <div className="relative">
                <div className="h-8 w-8 rounded-full overflow-hidden bg-gradient-to-br from-blue-500 to-purple-600 ring-2 ring-white dark:ring-gray-800 group-hover:ring-blue-300 transition-all">
                  {currentPhoto && !imageError ? (
                    <img
                      src={currentPhoto}
                      alt={user?.name}
                      className="h-full w-full object-cover"
                      onError={handleImageError}
                      onLoad={() => console.log('Navbar: Profile image loaded successfully')}
                    />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center text-white font-medium text-sm">
                      {getInitials(user?.name)}
                    </div>
                  )}
                </div>
                
                {/* Small camera icon to indicate clickable */}
                <div className="absolute -bottom-1 -right-1 bg-blue-500 rounded-full p-0.5 ring-2 ring-white dark:ring-gray-800 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Camera className="h-2.5 w-2.5 text-white" />
                </div>
              </div>
              
              {/* User Name */}
              <span className="hidden md:block text-sm font-medium text-gray-700 dark:text-gray-200 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                {user?.name || 'User'}
              </span>
            </Link>
            
            {/* Logout Button */}
            <button
              onClick={logout}
              className="p-2 text-gray-500 hover:text-red-500 dark:text-gray-400 dark:hover:text-red-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              title="Logout"
            >
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>
    </nav>
  )
}