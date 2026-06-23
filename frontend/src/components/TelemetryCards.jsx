import { Thermometer, Droplets, Wind } from 'lucide-react';
import clsx from 'clsx';

// Ambil nilai co2_ppm dari payload — mendukung dua sumber:
// 1. co2Ppm  → field dari MQTT real-time (camelCase dari firmware)
// 2. co2_ppm → field dari database (snake_case dari DB query)
function getCo2Value(telemetry) {
  const val = telemetry.co2Ppm ?? telemetry.co2_ppm;
  return val !== undefined && val !== null ? parseFloat(val) : null;
}

// Kategori kualitas udara CO2 berdasarkan standar indoor air quality
function getAqiCategory(ppm) {
  if (ppm === null) return null;
  if (ppm < 600)   return { label: 'Baik',      color: 'teal',   desc: 'Kualitas udara sangat baik' };
  if (ppm < 1000)  return { label: 'Sedang',    color: 'yellow', desc: 'Sedikit di atas normal' };
  if (ppm < 2000)  return { label: 'Buruk',     color: 'orange', desc: 'Ventilasi perlu ditingkatkan' };
  return                  { label: 'Berbahaya', color: 'red',    desc: 'Kualitas udara sangat buruk!' };
}

const COLOR_MAP = {
  teal:   { card: '', label: 'text-slate-500 dark:text-slate-400', value: 'text-slate-800 dark:text-slate-100', unit: 'text-slate-500', icon: 'bg-teal-100 dark:bg-teal-900/30', iconFg: 'text-teal-600 dark:text-teal-400' },
  yellow: { card: 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800', label: 'text-yellow-700 dark:text-yellow-400', value: 'text-yellow-800 dark:text-yellow-300', unit: 'text-yellow-600', icon: 'bg-yellow-100 dark:bg-yellow-900/40', iconFg: 'text-yellow-700 dark:text-yellow-400' },
  orange: { card: 'bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-800', label: 'text-orange-700 dark:text-orange-400', value: 'text-orange-800 dark:text-orange-300', unit: 'text-orange-600', icon: 'bg-orange-100 dark:bg-orange-900/40', iconFg: 'text-orange-700 dark:text-orange-400' },
  red:    { card: 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800',             label: 'text-red-600 dark:text-red-400',       value: 'text-red-700 dark:text-red-300',   unit: 'text-red-500',    icon: 'bg-red-200 dark:bg-red-900/50',    iconFg: 'text-red-700 dark:text-red-400'   },
};

export function TelemetryCards({ telemetry }) {
  const { temperature, humidity } = telemetry;
  const co2Ppm  = getCo2Value(telemetry);
  const category = getAqiCategory(co2Ppm);
  const colors   = category ? COLOR_MAP[category.color] : COLOR_MAP['teal'];

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

      {/* Kartu Suhu */}
      <div className="card p-6 flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Suhu</p>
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

      {/* Kartu Kelembapan */}
      <div className="card p-6 flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Kelembapan</p>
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

      {/* Kartu Kualitas Udara — CO2 PPM */}
      <div className={clsx('card p-6 flex items-center justify-between transition-colors duration-300', colors.card)}>
        <div>
          <p className={clsx('text-sm font-medium', colors.label)}>
            Kualitas Udara (CO₂)
          </p>
          <div className="mt-2 flex items-baseline gap-2">
            <h2 className={clsx('text-4xl font-bold', colors.value)}>
              {co2Ppm !== null ? co2Ppm.toFixed(1) : '—'}
            </h2>
            <span className={clsx('text-xl', colors.unit)}>PPM</span>
          </div>
          {category && (
            <div className="mt-1 flex items-center gap-1.5">
              <span className={clsx(
                'inline-block px-2 py-0.5 text-xs font-bold rounded-full',
                category.color === 'teal'   && 'bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300',
                category.color === 'yellow' && 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300',
                category.color === 'orange' && 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300',
                category.color === 'red'    && 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300 animate-pulse',
              )}>
                {category.label}
              </span>
              <span className={clsx('text-xs', colors.label)}>{category.desc}</span>
            </div>
          )}
        </div>
        <div className={clsx('p-4 rounded-full', colors.icon)}>
          <Wind className={clsx('w-8 h-8', colors.iconFg)} />
        </div>
      </div>

    </div>
  );
}
