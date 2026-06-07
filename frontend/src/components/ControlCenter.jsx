import React, { useState } from 'react';
import { Fan } from 'lucide-react';
import { sendControlCommand } from '../api/client';
import clsx from 'clsx';

export function ControlCenter({ mode, fanStatus, deviceStatus }) {
  const [isSending, setIsSending] = useState(false);

  const handleModeChange = async (newMode) => {
    if (newMode === mode) return;
    setIsSending(true);
    try {
      await sendControlCommand(newMode, null);
    } catch (err) {
      console.error(err);
      alert('Failed to change mode');
    } finally {
      setIsSending(false);
    }
  };

  const handleFanToggle = async () => {
    if (mode === 'AUTO') return;
    const newFan = fanStatus ? 'OFF' : 'ON';
    setIsSending(true);
    try {
      await sendControlCommand(null, newFan);
    } catch (err) {
      console.error(err);
      alert('Failed to change fan status');
    } finally {
      setIsSending(false);
    }
  };

  const isOffline = deviceStatus !== 'online';
  const isAuto = mode === 'AUTO';

  return (
    <div className="card p-6 flex flex-col h-full justify-between">
      <div>
        <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-4">Control Center</h3>
        
        {/* Mode Selector */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-slate-500 dark:text-slate-400 mb-2">
            Operation Mode
          </label>
          <div className="flex rounded-md shadow-sm" role="group">
            <button
              type="button"
              disabled={isOffline || isSending}
              onClick={() => handleModeChange('MANUAL')}
              className={clsx(
                "w-1/2 px-4 py-2 text-sm font-medium rounded-l-lg border transition-colors",
                mode === 'MANUAL' 
                  ? "bg-slate-800 text-white border-slate-800 dark:bg-slate-600 dark:border-slate-600" 
                  : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700 dark:hover:bg-slate-700",
                (isOffline || isSending) && "opacity-50 cursor-not-allowed"
              )}
            >
              MANUAL
            </button>
            <button
              type="button"
              disabled={isOffline || isSending}
              onClick={() => handleModeChange('AUTO')}
              className={clsx(
                "w-1/2 px-4 py-2 text-sm font-medium rounded-r-lg border-t border-b border-r transition-colors",
                mode === 'AUTO' 
                  ? "bg-slate-800 text-white border-slate-800 dark:bg-slate-600 dark:border-slate-600" 
                  : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700 dark:hover:bg-slate-700",
                (isOffline || isSending) && "opacity-50 cursor-not-allowed"
              )}
            >
              AUTO
            </button>
          </div>
        </div>
      </div>

      {/* Fan Control */}
      <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-700 pt-6">
        <div className="flex items-center gap-4">
          <div className={clsx(
            "p-3 rounded-full transition-colors",
            fanStatus 
              ? "bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400" 
              : "bg-slate-100 dark:bg-slate-700 text-slate-400"
          )}>
            <Fan className={clsx("w-6 h-6", fanStatus && "text-blue-500")} />
          </div>
          <div>
            <p className="font-medium text-slate-800 dark:text-slate-100">Exhaust Fan</p>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {isAuto ? "Controlled automatically" : "Manual control"}
            </p>
          </div>
        </div>

        <button
          onClick={handleFanToggle}
          disabled={isAuto || isOffline || isSending}
          className={clsx(
            "relative inline-flex h-7 w-12 items-center rounded-full transition-colors",
            fanStatus ? "bg-blue-500" : "bg-slate-300 dark:bg-slate-600",
            (isAuto || isOffline || isSending) && "opacity-50 cursor-not-allowed"
          )}
        >
          <span
            className={clsx(
              "inline-block h-5 w-5 transform rounded-full bg-white transition-transform",
              fanStatus ? "translate-x-6" : "translate-x-1"
            )}
          />
        </button>
      </div>
    </div>
  );
}
