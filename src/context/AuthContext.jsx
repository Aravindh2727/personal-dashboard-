// D:\new\personal-dashboard\src\context\AuthContext.jsx
import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import authService from '../services/authService';

const AuthContext = createContext();

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Function to load user
  const loadUser = useCallback(async () => {
    const token = localStorage.getItem('token');
    
    console.log('AuthContext: Loading user, token exists:', !!token);
    
    if (!token) {
      console.log('AuthContext: No token found');
      setLoading(false);
      return;
    }

    try {
      console.log('AuthContext: Fetching user from backend...');
      const response = await authService.getCurrentUser();
      console.log('AuthContext: User fetched successfully');
      
      if (response?.data?.user) {
        const userData = response.data.user;
        console.log('AuthContext: User data loaded:', {
          name: userData.name,
          email: userData.email,
          hasProfilePhoto: !!userData.profilePhoto,
          socialLinksCount: userData.socialLinks?.length || 0
        });
        
        setUser(userData);
        localStorage.setItem('user', JSON.stringify(userData));
        setError(null);
      } else {
        console.warn('AuthContext: No user data in response');
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      }
    } catch (error) {
      console.error('AuthContext: Failed to load user:', error);
      setError(error.message || 'Failed to load user');
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    } finally {
      setLoading(false);
    }
  }, []);

  // Load user on mount
  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const login = () => {
    console.log('AuthContext: Initiating Google login');
    authService.loginWithGoogle();
  };

  const logout = async () => {
    console.log('AuthContext: Logging out');
    try {
      await authService.logout();
    } catch (error) {
      console.error('AuthContext: Logout error:', error);
    } finally {
      setUser(null);
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
  };

  const updateUser = async (userData) => {
    console.log('AuthContext: Updating user with data:', userData);
    
    try {
      const response = await authService.updateProfile(userData);
      console.log('AuthContext: Update response:', response);
      
      if (response?.data?.user) {
        const updatedUser = response.data.user;
        console.log('AuthContext: Updated user:', {
          name: updatedUser.name,
          email: updatedUser.email,
          hasProfilePhoto: !!updatedUser.profilePhoto,
          socialLinksCount: updatedUser.socialLinks?.length || 0
        });
        
        // Get existing user data from localStorage to preserve any fields
        const existingUser = JSON.parse(localStorage.getItem('user') || '{}');
        
        // Merge the updated user with existing data to ensure nothing is lost
        const mergedUser = {
          ...existingUser,
          ...updatedUser,
          // Ensure arrays are properly merged if needed
          socialLinks: updatedUser.socialLinks || existingUser.socialLinks || []
        };
        
        setUser(mergedUser);
        localStorage.setItem('user', JSON.stringify(mergedUser));
        setError(null);
        
        return mergedUser;
      } else {
        console.warn('AuthContext: No user data in update response');
        throw new Error('No user data returned from server');
      }
    } catch (error) {
      console.error('AuthContext: Update user error:', error);
      setError(error.message || 'Failed to update user');
      throw error;
    }
  };

  // Manual refresh function
  const refreshUser = async () => {
    console.log('AuthContext: Manually refreshing user');
    setLoading(true);
    await loadUser();
  };

  const value = {
    user,
    login,
    logout,
    updateUser,
    refreshUser,
    loading,
    error
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}