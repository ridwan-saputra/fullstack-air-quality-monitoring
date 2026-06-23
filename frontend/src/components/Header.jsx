import { useState } from 'react';
import { Settings, Wifi, WifiOff, Moon, Sun, Trash2, X } from 'lucide-react';

export function Header({ isConnected, deviceStatus }) {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isDark, setIsDark] = useState(false);

  const toggleTheme = () => {
    setIsDark(!isDark);
    document.documentElement.classList.toggle('dark');
  };

  const handleClearData = async () => {
    if (window.confirm('Apakah Anda yakin ingin menghapus semua data riwayat?')) {
      try {
        // Implement backend endpoint for clearing data later
        // await apiClient.delete('/telemetry/clear');\
        alert('Fitur hapus data belum tersedia.');
        setIsSettingsOpen(false);
      } catch (err) {
        console.error(err);
        alert('Gagal menghapus data.');
      }
    }
  };

  return (
    <div className="w-full">
      {/* Banner jika WebSocket terputus */}
      {!isConnected && (
        <div className="bg-red-500 text-white text-center py-2 px-4 text-sm font-semibold shadow-sm">
          Peringatan: Koneksi real-time terputus. Mencoba menghubungkan kembali...
        </div>
      )}

      <header className="bg-emerald-600 dark:bg-slate-800 border-b border-emerald-700 dark:border-slate-700 shadow-sm py-4 px-6 flex items-center justify-between transition-colors duration-200">
        <div>
          <h1 className="text-xl font-bold text-white dark:text-slate-100">
            Dashboard Kualitas Udara & Kipas
          </h1>
          <div className="flex items-center gap-2 mt-1.5">
            {deviceStatus === 'online' ? (
              <span className="flex items-center gap-1.5 text-xs text-emerald-100 dark:text-green-400 font-semibold bg-emerald-700/50 dark:bg-transparent px-2.5 py-0.5 rounded-full border border-emerald-500/30 dark:border-transparent">
                <span className="w-2 h-2 rounded-full bg-green-300 dark:bg-green-400 animate-pulse" />
                <Wifi className="w-3.5 h-3.5 inline" /> Perangkat Online
              </span>
            ) : (
              <span className="flex items-center gap-1.5 text-xs text-emerald-200/80 dark:text-slate-400 font-medium bg-emerald-800/40 dark:bg-transparent px-2.5 py-0.5 rounded-full border border-emerald-700/20 dark:border-transparent">
                <WifiOff className="w-3.5 h-3.5 inline" /> Perangkat Offline
              </span>
            )}
          </div>
        </div>

        <div className="relative">
          <button
            onClick={() => setIsSettingsOpen(!isSettingsOpen)}
            className="p-2 text-white dark:text-slate-400 hover:bg-emerald-500/50 dark:hover:bg-slate-700 rounded-full transition-colors"
            title="Pengaturan"
          >
            <Settings className="w-6 h-6" />
          </button>

          {isSettingsOpen && (
            <div className="absolute right-0 mt-2 w-52 bg-white dark:bg-slate-800 rounded-md shadow-lg border border-slate-200 dark:border-slate-700 z-50">
              <div className="p-2 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center">
                <span className="font-semibold text-sm px-2 text-slate-700 dark:text-slate-200">Pengaturan</span>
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
                    {isDark ? 'Mode Terang' : 'Mode Gelap'}
                  </button>
                </li>
                <li>
                  <button
                    onClick={handleClearData}
                    className="w-full text-left px-4 py-2 hover:bg-red-50 dark:hover:bg-red-900/20 text-red-600 dark:text-red-400 flex items-center gap-2"
                  >
                    <Trash2 className="w-4 h-4" />
                    Hapus Riwayat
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
