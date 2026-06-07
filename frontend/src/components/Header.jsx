import React, { useState } from 'react';
import { Settings, Wifi, WifiOff, Moon, Sun, Trash2, X } from 'lucide-react';
import { apiClient } from '../api/client';

export function Header({ isConnected, deviceStatus }) {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isDark, setIsDark] = useState(false);

  const toggleTheme = () => {
    setIsDark(!isDark);
    document.documentElement.classList.toggle('dark');
  };

  const handleClearData = async () => {
    if (window.confirm('Are you sure you want to clear all historical data?')) {
      try {
        // Implement backend endpoint for clearing data later
        // await apiClient.delete('/telemetry/clear');
        alert('Clear data feature is a placeholder.');
        setIsSettingsOpen(false);
      } catch (err) {
        console.error(err);
        alert('Failed to clear data');
      }
    }
  };

  return (
    <div className="w-full">
      {/* Banner if WS disconnected */}
      {!isConnected && (
        <div className="bg-red-500 text-white text-center py-2 px-4 text-sm font-semibold shadow-sm">
          Warning: Real-time connection lost. Attempting to reconnect...
        </div>
      )}

      <header className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 shadow-sm py-4 px-6 flex items-center justify-between transition-colors duration-200">
        <div>
          <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100">
            Air Quality & Fan Dashboard
          </h1>
          <div className="flex items-center gap-2 mt-1">
            {deviceStatus === 'online' ? (
              <span className="flex items-center gap-1 text-sm text-green-600 dark:text-green-400 font-medium">
                <Wifi className="w-4 h-4" /> Device Online
              </span>
            ) : (
              <span className="flex items-center gap-1 text-sm text-slate-500 dark:text-slate-400 font-medium">
                <WifiOff className="w-4 h-4" /> Device Offline
              </span>
            )}
          </div>
        </div>

        <div className="relative">
          <button
            onClick={() => setIsSettingsOpen(!isSettingsOpen)}
            className="p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full transition-colors"
            title="Settings"
          >
            <Settings className="w-6 h-6" />
          </button>

          {isSettingsOpen && (
            <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-slate-800 rounded-md shadow-lg border border-slate-200 dark:border-slate-700 z-50">
              <div className="p-2 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center">
                <span className="font-semibold text-sm px-2 text-slate-700 dark:text-slate-200">Settings</span>
                <button onClick={() => setIsSettingsOpen(false)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ul className="py-1 text-sm text-slate-700 dark:text-slate-200">
                <li>
                  <button
                    onClick={toggleTheme}
                    className="w-full text-left px-4 py-2 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2"
                  >
                    {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                    {isDark ? 'Light Mode' : 'Dark Mode'}
                  </button>
                </li>
                <li>
                  <button
                    onClick={handleClearData}
                    className="w-full text-left px-4 py-2 hover:bg-red-50 dark:hover:bg-red-900/20 text-red-600 dark:text-red-400 flex items-center gap-2"
                  >
                    <Trash2 className="w-4 h-4" />
                    Clear History
                  </button>
                </li>
              </ul>
            </div>
          )}
        </div>
      </header>
    </div>
  );
}
