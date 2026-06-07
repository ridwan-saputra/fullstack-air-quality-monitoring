import React from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';

export function AnalyticsCharts({ data, range, setRange }) {
  // Format the time for the X-axis
  const formatXAxis = (tickItem) => {
    const date = new Date(tickItem);
    if (range === '1h') return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (range === '24h') return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  return (
    <div className="card p-6 col-span-1 md:col-span-2">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
        <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">Analytics History</h3>
        
        {/* Time Filter */}
        <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
          {['1h', '24h', '7d'].map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`px-4 py-1 text-sm font-medium rounded-md transition-colors ${
                range === r 
                  ? 'bg-white dark:bg-slate-700 text-slate-800 dark:text-white shadow-sm' 
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
              }`}
            >
              {r.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {data.length === 0 ? (
        <div className="h-64 flex items-center justify-center text-slate-500 dark:text-slate-400">
          No historical data available.
        </div>
      ) : (
        <div className="space-y-8">
          {/* Chart 1: Temperature & Humidity */}
          <div>
            <h4 className="text-sm font-semibold text-slate-500 dark:text-slate-400 mb-2">Temperature & Humidity</h4>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis 
                    dataKey="created_at" 
                    tickFormatter={formatXAxis} 
                    stroke="#94a3b8" 
                    fontSize={12} 
                    tickMargin={10} 
                  />
                  <YAxis yAxisId="left" stroke="#94a3b8" fontSize={12} />
                  <YAxis yAxisId="right" orientation="right" stroke="#94a3b8" fontSize={12} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                    labelFormatter={(label) => new Date(label).toLocaleString()}
                  />
                  <Legend iconType="circle" />
                  <Line 
                    yAxisId="left"
                    type="monotone" 
                    name="Temperature (°C)"
                    dataKey="temperature" 
                    stroke="#ea580c" 
                    strokeWidth={2} 
                    dot={false} 
                    activeDot={{ r: 6 }} 
                  />
                  <Line 
                    yAxisId="right"
                    type="monotone" 
                    name="Humidity (%)"
                    dataKey="humidity" 
                    stroke="#0284c7" 
                    strokeWidth={2} 
                    dot={false} 
                    activeDot={{ r: 6 }} 
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 2: Air Quality */}
          <div>
            <h4 className="text-sm font-semibold text-slate-500 dark:text-slate-400 mb-2">Air Quality (MQ-135 Raw)</h4>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis 
                    dataKey="created_at" 
                    tickFormatter={formatXAxis} 
                    stroke="#94a3b8" 
                    fontSize={12} 
                    tickMargin={10} 
                  />
                  <YAxis stroke="#94a3b8" fontSize={12} domain={['dataMin - 100', 'dataMax + 100']} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                    labelFormatter={(label) => new Date(label).toLocaleString()}
                  />
                  <Legend iconType="circle" />
                  <Line 
                    type="monotone" 
                    name="Air Quality (ADC)"
                    dataKey="air_quality_raw" 
                    stroke="#0f766e" 
                    strokeWidth={2} 
                    dot={false} 
                    activeDot={{ r: 6 }} 
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
