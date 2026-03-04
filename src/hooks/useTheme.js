import { useContext } from 'react'
import { ThemeContext } from '../context/ThemeContext'

/**
 * Custom hook for theme management
 * @returns {Object} Theme context value
 */
export const useTheme = () => {
  const context = useContext(ThemeContext)
  
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider')
  }
  
  return context
}

/**
 * Custom hook for theme with additional utilities
 * @returns {Object} Theme utilities
 */
export const useThemeWithUtils = () => {
  const { isDark, toggleTheme } = useTheme()
  
  /**
   * Get theme-specific class names
   * @param {string} darkClass - Class for dark mode
   * @param {string} lightClass - Class for light mode
   * @returns {string} Appropriate class name
   */
  const getThemeClass = (darkClass, lightClass) => {
    return isDark ? darkClass : lightClass
  }
  
  /**
   * Get theme-specific styles object
   * @param {Object} darkStyles - Styles for dark mode
   * @param {Object} lightStyles - Styles for light mode
   * @returns {Object} Appropriate styles
   */
  const getThemeStyles = (darkStyles, lightStyles) => {
    return isDark ? darkStyles : lightStyles
  }
  
  /**
   * Check if current theme is dark
   * @returns {boolean} Is dark mode
   */
  const isDarkMode = () => isDark
  
  /**
   * Check if current theme is light
   * @returns {boolean} Is light mode
   */
  const isLightMode = () => !isDark
  
  /**
   * Toggle theme with custom callback
   * @param {Function} callback - Optional callback after toggle
   */
  const toggleThemeWithCallback = (callback) => {
    toggleTheme()
    if (callback && typeof callback === 'function') {
      callback(!isDark)
    }
  }
  
  /**
   * Set theme to specific value
   * @param {boolean} dark - True for dark mode, false for light mode
   */
  const setTheme = (dark) => {
    if (dark !== isDark) {
      toggleTheme()
    }
  }
  
  return {
    isDark,
    toggleTheme,
    getThemeClass,
    getThemeStyles,
    isDarkMode,
    isLightMode,
    toggleThemeWithCallback,
    setTheme
  }
}

export default useTheme