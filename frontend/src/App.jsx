import React from 'react';
import { Header } from './components/Header';
import { TelemetryCards } from './components/TelemetryCards';
import { ControlCenter } from './components/ControlCenter';
import { AnalyticsCharts } from './components/AnalyticsCharts';
import { EventLogs } from './components/EventLogs';
import { useDashboardData } from './hooks/useDashboardData';

function App() {
  const {
    isConnected,
    deviceStatus,
    telemetry,
    historyData,
    historyRange,
    setHistoryRange,
    logs,
    mode,
  } = useDashboardData();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 transition-colors duration-200">
      <Header isConnected={isConnected} deviceStatus={deviceStatus} />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        
        {/* Top Section: Telemetry Cards */}
        <section>
          <TelemetryCards telemetry={telemetry} />
        </section>

        {/* Middle Section: Control & Logs */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1">
            <ControlCenter 
              mode={mode} 
              fanStatus={telemetry.fan_status} 
              deviceStatus={deviceStatus}
            />
          </div>
          <div className="lg:col-span-2">
            <EventLogs logs={logs} />
          </div>
        </section>

        {/* Bottom Section: Analytics */}
        <section>
          <AnalyticsCharts 
            data={historyData} 
            range={historyRange} 
            setRange={setHistoryRange} 
          />
        </section>

      </main>
    </div>
  );
}

export default App;
