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

        {/* Main Grid: reorder on mobile → ControlCenter, AnalyticsCharts, EventLogs
            On desktop → ControlCenter & EventLogs stack on the left, AnalyticsCharts spans both rows on the right */}
        <section className="grid grid-cols-1 lg:grid-cols-3 lg:grid-rows-[auto_auto] gap-6">
          {/* Pusat Kontrol — kolom kiri baris 1 */}
          <div className="order-1 lg:col-start-1 lg:row-start-1">
            <ControlCenter 
              mode={mode} 
              fanStatus={telemetry.fan_status} 
              deviceStatus={deviceStatus}
            />
          </div>

          {/* Riwayat Analisis — kolom kanan, merentang 2 baris di desktop */}
          <div className="order-2 lg:col-start-2 lg:col-span-2 lg:row-start-1 lg:row-span-2">
            <AnalyticsCharts 
              data={historyData} 
              range={historyRange} 
              setRange={setHistoryRange} 
            />
          </div>

          {/* Log Aktivitas — kolom kiri baris 2, tapi paling bawah di mobile */}
          <div className="order-3 lg:col-start-1 lg:row-start-2">
            <EventLogs logs={logs} />
          </div>
        </section>

      </main>
    </div>
  );
}

export default App;
