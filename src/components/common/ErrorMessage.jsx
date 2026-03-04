import { AlertCircle } from 'lucide-react';

export default function ErrorMessage({ message, onRetry }) {
  return (
    <div className="rounded-lg bg-red-50 dark:bg-red-900/20 p-4">
      <div className="flex items-center">
        <AlertCircle className="h-5 w-5 text-red-400 dark:text-red-300" />
        <p className="ml-3 text-sm text-red-800 dark:text-red-200">{message}</p>
        {onRetry && (
          <button
            onClick={onRetry}
            className="ml-auto text-sm font-medium text-red-600 dark:text-red-300 hover:text-red-500"
          >
            Try again
          </button>
        )}
      </div>
    </div>
  );
}