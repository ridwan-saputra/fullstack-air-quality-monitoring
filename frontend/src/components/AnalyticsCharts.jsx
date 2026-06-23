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

// Label filter waktu dalam Bahasa Indonesia
const RANGE_LABELS = {
  '1h':  '1 Jam',
  '24h': '24 Jam',
  '7d':  '7 Hari',
};

export function AnalyticsCharts({ data, range, setRange }) {
  // Format waktu untuk sumbu X grafik
  const formatXAxis = (tickItem) => {
    const date = new Date(tickItem);
    if (range === '1h')  return date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    if (range === '24h') return date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    return date.toLocaleDateString('id-ID', { month: 'short', day: 'numeric' });
  };

  return (
    <div className="card p-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
        <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">Riwayat Analisis</h3>
        
        {/* Filter Waktu */}
        <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
          {['1h', '24h', '7d'].map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`px-4 py-1 text-sm font-medium rounded-md transition-colors ${
                range === r 
                  ? 'bg-emerald-600 text-white shadow-sm dark:bg-slate-700 dark:text-white hover:bg-emerald-700 dark:hover:bg-slate-600' 
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
              }`}
            >
              {RANGE_LABELS[r]}
            </button>
          ))}
        </div>
      </div>

      {data.length === 0 ? (
        <div className="h-64 flex items-center justify-center text-slate-500 dark:text-slate-400">
          Tidak ada data riwayat tersedia.
        </div>
      ) : (
        <div className="space-y-8">
          {/* Grafik 1: Suhu & Kelembapan */}
          <div>
            <h4 className="text-sm font-semibold text-slate-500 dark:text-slate-400 mb-2">Suhu & Kelembapan</h4>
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
                    labelFormatter={(label) => new Date(label).toLocaleString('id-ID')}
                  />
                  <Legend iconType="circle" />
                  <Line 
                    yAxisId="left"
                    type="monotone" 
                    name="Suhu (°C)"
                    dataKey="temperature" 
                    stroke="#ea580c" 
                    strokeWidth={2} 
                    dot={false} 
                    activeDot={{ r: 6 }} 
                  />
                  <Line 
                    yAxisId="right"
                    type="monotone" 
                    name="Kelembapan (%)"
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

          {/* Grafik 2: Kualitas Udara CO2 */}
          <div>
            <h4 className="text-sm font-semibold text-slate-500 dark:text-slate-400 mb-2">Kualitas Udara — CO₂ (PPM)</h4>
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
                  <YAxis stroke="#94a3b8" fontSize={12} domain={[350, 'dataMax + 100']} unit=" ppm" />
                  <Tooltip 
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                    labelFormatter={(label) => new Date(label).toLocaleString('id-ID')}
                  />
                  <Legend iconType="circle" />
                  <Line 
                    type="monotone" 
                    name="CO₂ (PPM)"
                    dataKey="co2_ppm" 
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
