// D:\new\personal-dashboard\src\pages\Login.jsx
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { Chrome, AlertCircle, Loader, Clock } from 'lucide-react';
import ThemeToggle from '../components/ui/ThemeToggle';
import Button from '../components/common/Button';
import Card from '../components/common/Card';

export default function Login() {
  const { login } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);
  const [cooldown, setCooldown] = useState(0);

  const handleLogin = () => {
    // Check if in cooldown
    if (cooldown > 0) {
      setError(`Please wait ${cooldown} seconds before trying again`);
      return;
    }

    setLoading(true);
    setError(null);
    
    try {
      // Add timestamp to prevent caching
      const timestamp = Date.now();
      const authUrl = `${import.meta.env.VITE_API_URL}/auth/google?_t=${timestamp}`;
      console.log('Redirecting to:', authUrl);
      window.location.href = authUrl;
    } catch (err) {
      setError('Failed to initiate login. Please try again.');
      setLoading(false);
      setRetryCount(prev => prev + 1);
      
      // Set cooldown based on retry count
      const cooldownTime = Math.min(30, retryCount * 5);
      setCooldown(cooldownTime);
      
      const timer = setInterval(() => {
        setCooldown(prev => {
          if (prev <= 1) {
            clearInterval(timer);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
  };

  const handleRetry = () => {
    setRetryCount(prev => prev + 1);
    handleLogin();
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="absolute top-4 right-4">
        <ThemeToggle isDark={isDark} toggle={toggleTheme} />
      </div>
      
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <h2 className="text-center text-3xl font-extrabold text-gray-900 dark:text-white">
          Personal Dashboard
        </h2>
        <p className="mt-2 text-center text-sm text-gray-600 dark:text-gray-400">
          Your all-in-one productivity hub
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <Card className="py-8 px-4 sm:px-10">
          {error && (
            <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 rounded-lg flex items-start border border-red-200 dark:border-red-800">
              <AlertCircle className="h-5 w-5 text-red-500 mr-2 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
                {cooldown === 0 && (
                  <button 
                    onClick={handleRetry}
                    className="mt-2 text-sm text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    Try again
                  </button>
                )}
              </div>
            </div>
          )}
          
          {cooldown > 0 && (
            <div className="mb-4 p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg flex items-center border border-yellow-200 dark:border-yellow-800">
              <Clock className="h-5 w-5 text-yellow-500 mr-2" />
              <p className="text-sm text-yellow-600 dark:text-yellow-400">
                Rate limit reached. Please wait {cooldown} seconds before trying again.
              </p>
            </div>
          )}
          
          <button
            onClick={handleLogin}
            disabled={loading || cooldown > 0}
            className={`w-full flex justify-center items-center space-x-2 py-3 px-4 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm text-sm font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors ${
              (loading || cooldown > 0) ? 'opacity-50 cursor-not-allowed' : ''
            }`}
          >
            {loading ? (
              <Loader className="h-5 w-5 animate-spin" />
            ) : (
              <Chrome className="h-5 w-5" />
            )}
            <span>
              {loading ? 'Redirecting...' : cooldown > 0 ? `Wait ${cooldown}s` : 'Sign in with Google'}
            </span>
          </button>
          
          {retryCount > 2 && (
            <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
              <h3 className="text-sm font-medium text-blue-800 dark:text-blue-300 mb-2">
                Having trouble signing in?
              </h3>
              <ul className="text-xs text-blue-700 dark:text-blue-400 space-y-1 list-disc pl-4">
                <li>Make sure you're connected to the internet</li>
                <li>Check if cookies are enabled in your browser</li>
                <li>Try using an incognito/private window</li>
                <li>Clear your browser cache and try again</li>
                <li>Wait a few minutes for rate limits to reset</li>
              </ul>
            </div>
          )}
          
          <p className="mt-4 text-xs text-center text-gray-500 dark:text-gray-400">
            By signing in, you agree to our Terms of Service and Privacy Policy.
          </p>
        </Card>
      </div>
    </div>
  );
}