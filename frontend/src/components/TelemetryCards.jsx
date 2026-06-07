import React from 'react';
import { Thermometer, Droplets, Wind } from 'lucide-react';
import clsx from 'clsx';

export function TelemetryCards({ telemetry }) {
  const { temperature, humidity, air_quality_raw } = telemetry;
  
  // Rule from spec: background becomes red if MQ-135 > 800
  const isAqiDanger = air_quality_raw > 800;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      
      {/* Temperature Card */}
      <div className="card p-6 flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Temperature</p>
          <div className="mt-2 flex items-baseline gap-2">
            <h2 className="text-4xl font-bold text-slate-800 dark:text-slate-100">
              {Number(temperature).toFixed(1)}
            </h2>
            <span className="text-xl text-slate-500">°C</span>
          </div>
        </div>
        <div className="p-4 bg-orange-100 dark:bg-orange-900/30 rounded-full">
          <Thermometer className="w-8 h-8 text-orange-600 dark:text-orange-400" />
        </div>
      </div>

      {/* Humidity Card */}
      <div className="card p-6 flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Humidity</p>
          <div className="mt-2 flex items-baseline gap-2">
            <h2 className="text-4xl font-bold text-slate-800 dark:text-slate-100">
              {Number(humidity).toFixed(1)}
            </h2>
            <span className="text-xl text-slate-500">%</span>
          </div>
        </div>
        <div className="p-4 bg-blue-100 dark:bg-blue-900/30 rounded-full">
          <Droplets className="w-8 h-8 text-blue-600 dark:text-blue-400" />
        </div>
      </div>

      {/* Air Quality Card */}
      <div 
        className={clsx(
          "card p-6 flex items-center justify-between transition-colors duration-300",
          isAqiDanger ? "bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800" : ""
        )}
      >
        <div>
          <p className={clsx("text-sm font-medium", isAqiDanger ? "text-red-600 dark:text-red-400" : "text-slate-500 dark:text-slate-400")}>
            Air Quality (Raw)
          </p>
          <div className="mt-2 flex items-baseline gap-2">
            <h2 className={clsx("text-4xl font-bold", isAqiDanger ? "text-red-700 dark:text-red-300" : "text-slate-800 dark:text-slate-100")}>
              {air_quality_raw}
            </h2>
            <span className={clsx("text-xl", isAqiDanger ? "text-red-500" : "text-slate-500")}>
              ADC
            </span>
          </div>
          {isAqiDanger && (
            <p className="text-xs font-semibold text-red-600 mt-1 animate-pulse">
              Poor Quality Detected!
            </p>
          )}
        </div>
        <div className={clsx(
          "p-4 rounded-full",
          isAqiDanger ? "bg-red-200 dark:bg-red-900/50" : "bg-teal-100 dark:bg-teal-900/30"
        )}>
          <Wind className={clsx("w-8 h-8", isAqiDanger ? "text-red-700 dark:text-red-400" : "text-teal-600 dark:text-teal-400")} />
        </div>
      </div>

    </div>
  );
}
