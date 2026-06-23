import { Activity } from 'lucide-react';

/**
 * Terjemahan dinamis pesan log dari backend (Inggris → Indonesia).
 * Pesan disimpan dalam Bahasa Inggris di database agar mudah di-query,
 * lalu diterjemahkan di sini sebelum ditampilkan ke pengguna.
 */
function translateLogMessage(message) {
  if (!message) return message;

  const translations = {
    'Fan turned ON':            'Kipas dinyalakan',
    'Fan turned OFF':           'Kipas dimatikan',
    'Mode changed to MANUAL':   'Mode diubah ke MANUAL',
    'Mode changed to AUTO':     'Mode diubah ke OTOMATIS',
    'Device came online':       'Perangkat terhubung (Online)',
    'Device went offline':      'Perangkat terputus (Offline)',
  };

  // Coba pencocokan tepat terlebih dahulu
  if (translations[message]) return translations[message];

  // Pencocokan sebagian untuk pesan yang mungkin memiliki variasi
  for (const [key, value] of Object.entries(translations)) {
    if (message.includes(key)) return value;
  }

  // Kembalikan pesan asli jika tidak ada terjemahan yang cocok
  return message;
}

export function EventLogs({ logs }) {
  return (
    <div className="card p-6 flex flex-col h-full">
      <div className="flex items-center gap-2 mb-4">
        <Activity className="w-5 h-5 text-slate-500 dark:text-slate-400" />
        <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">Log Aktivitas</h3>
      </div>

      <div className="flex-1 overflow-y-auto max-h-[350px] border border-slate-200 dark:border-slate-700 rounded-lg">
        {logs.length === 0 ? (
          <div className="p-4 text-center text-slate-500 dark:text-slate-400 text-sm">
            Tidak ada aktivitas terbaru.
          </div>
        ) : (
          <table className="w-full text-left text-sm text-slate-600 dark:text-slate-300">
            <thead className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 sticky top-0">
              <tr>
                <th className="px-4 py-3 font-medium">Waktu</th>
                <th className="px-4 py-3 font-medium">Aktivitas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                  <td className="px-4 py-3 whitespace-nowrap text-slate-500 dark:text-slate-400">
                    {new Date(log.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </td>
                  <td className="px-4 py-3">
                    {translateLogMessage(log.message)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
