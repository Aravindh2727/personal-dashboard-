// D:\new\personal-dashboard\src\pages\TestConnection.jsx
import { useState, useEffect } from 'react';
import api from '../services/api';

export default function TestConnection() {
  const [status, setStatus] = useState('Testing...');
  const [apiUrl, setApiUrl] = useState('');
  const [error, setError] = useState(null);
  const [backendData, setBackendData] = useState(null);

  useEffect(() => {
    setApiUrl(import.meta.env.VITE_API_URL || 'Not set');
    
    const testConnection = async () => {
      try {
        // Test the test endpoint
        const testResponse = await api.get('/test');
        setBackendData(testResponse.data);
        setStatus('✅ Connected to backend!');
      } catch (err) {
        setStatus('❌ Connection failed');
        setError(err.message);
        console.error('Test error:', err);
      }
    };

    testConnection();
  }, []);

  return (
    <div className="p-8 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">API Connection Test</h1>
      
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 space-y-4">
        <div>
          <strong className="text-gray-700 dark:text-gray-300">API URL:</strong>
          <code className="ml-2 px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded">
            {apiUrl}
          </code>
        </div>
        
        <div>
          <strong className="text-gray-700 dark:text-gray-300">Status:</strong>
          <span className={`ml-2 ${status.includes('✅') ? 'text-green-600' : 'text-red-600'}`}>
            {status}
          </span>
        </div>
        
        {backendData && (
          <div className="p-3 bg-green-100 dark:bg-green-900/20 rounded">
            <strong>Backend Response:</strong>
            <pre className="mt-2 text-sm">
              {JSON.stringify(backendData, null, 2)}
            </pre>
          </div>
        )}
        
        {error && (
          <div className="p-3 bg-red-100 dark:bg-red-900/20 text-red-700 dark:text-red-300 rounded">
            <strong>Error:</strong> {error}
          </div>
        )}
        
        <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
          <h2 className="font-semibold mb-2">Quick Checks:</h2>
          <ul className="list-disc pl-5 space-y-1 text-sm text-gray-600 dark:text-gray-400">
            <li>✅ Axios is installed (v{axios?.VERSION || 'unknown'})</li>
            <li>🔧 Backend should be running on port 5000</li>
            <li>🌐 CORS should allow requests from port 3000</li>
          </ul>
        </div>
      </div>
    </div>
  );
}