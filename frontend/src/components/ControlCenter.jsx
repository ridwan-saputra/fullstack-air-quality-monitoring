import { useState, useEffect, useRef } from 'react';
import { Fan } from 'lucide-react';
import { sendControlCommand } from '../api/client';
import clsx from 'clsx';

// Berapa lama menunggu konfirmasi dari alat (dalam ms)
const SYNC_TIMEOUT_MS = 8000;

// Komponen notifikasi toast (tidak memerlukan library tambahan)
function Toast({ message, type, onDismiss }) {
  useEffect(() => {
    const timer = setTimeout(onDismiss, 4000);
    return () => clearTimeout(timer);
  }, [onDismiss]);

  return (
    <div
      className={clsx(
        'flex items-center gap-2 px-4 py-3 rounded-lg text-sm font-medium shadow-lg',
        'animate-slide-in',
        type === 'error'
          ? 'bg-red-50 text-red-700 border border-red-200 dark:bg-red-900/40 dark:text-red-300 dark:border-red-800'
          : 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-800'
      )}
    >
      <span className={clsx(
        'inline-block w-2 h-2 rounded-full flex-shrink-0',
        type === 'error' ? 'bg-red-500' : 'bg-emerald-500'
      )} />
      {message}
    </div>
  );
}

// Komponen spinner
function Spinner({ className }) {
  return (
    <svg
      className={clsx('animate-spin', className)}
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
    >
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
      />
    </svg>
  );
}

export function ControlCenter({ mode, fanStatus, deviceStatus }) {
  // ── State desired (optimistic — apa yang KITA inginkan dari alat) ────────
  const [desiredMode, setDesiredMode] = useState(null);      // null = tidak ada perintah pending
  const [desiredFan, setDesiredFan] = useState(null);        // null = tidak ada perintah pending

  // ── Ref timeout agar bisa di-clear saat konfirmasi diterima ─────────────
  const modeTimeoutRef = useRef(null);
  const fanTimeoutRef = useRef(null);

  // ── State notifikasi toast ───────────────────────────────────────────────
  const [toast, setToast] = useState(null); // { message, type }

  // ─────────────────────────────────────────────────────────────────────────
  // Pantau nilai "reported" yang masuk dari WebSocket.
  // Ketika desired === reported, perintah dikonfirmasi → hapus pending.
  // ─────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (desiredMode !== null && desiredMode === mode) {
      clearTimeout(modeTimeoutRef.current);
      setDesiredMode(null);
    }
  }, [mode, desiredMode]);

  useEffect(() => {
    if (desiredFan !== null) {
      const desiredFanBool = desiredFan === 'ON';
      if (desiredFanBool === fanStatus) {
        clearTimeout(fanTimeoutRef.current);
        setDesiredFan(null);
      }
    }
  }, [fanStatus, desiredFan]);

  // ─────────────────────────────────────────────────────────────────────────
  // Handler
  // ─────────────────────────────────────────────────────────────────────────

  const handleModeChange = async (newMode) => {
    if (newMode === mode || desiredMode === newMode) return;

    // 1. Optimistic update — langsung tampilkan state yang diinginkan di UI
    setDesiredMode(newMode);

    // 2. Set timeout — rollback jika alat tidak mengkonfirmasi tepat waktu
    clearTimeout(modeTimeoutRef.current);
    modeTimeoutRef.current = setTimeout(() => {
      setDesiredMode(null);
      setToast({
        message: 'Gagal mengubah mode. Periksa koneksi alat Anda.',
        type: 'error',
      });
    }, SYNC_TIMEOUT_MS);

    // 3. Kirim perintah ke backend
    try {
      await sendControlCommand(newMode, null);
    } catch (err) {
      // Panggilan API gagal — rollback langsung, tidak perlu tunggu timeout
      clearTimeout(modeTimeoutRef.current);
      setDesiredMode(null);
      console.error('[PusatKontrol] Gagal mengubah mode:', err);
      setToast({
        message: 'Gagal mengirim perintah. Coba lagi.',
        type: 'error',
      });
    }
  };

  const handleFanToggle = async () => {
    if (isAuto || isOffline) return;
    if (desiredFan !== null) return;

    const newFan = fanStatus ? 'OFF' : 'ON';

    // 1. Optimistic update
    setDesiredFan(newFan);

    // 2. Set timeout — rollback jika alat tidak mengkonfirmasi
    clearTimeout(fanTimeoutRef.current);
    fanTimeoutRef.current = setTimeout(() => {
      setDesiredFan(null);
      setToast({
        message: 'Gagal mengontrol kipas. Periksa koneksi alat Anda.',
        type: 'error',
      });
    }, SYNC_TIMEOUT_MS);

    // 3. Kirim perintah ke backend
    try {
      await sendControlCommand(null, newFan);
    } catch (err) {
      clearTimeout(fanTimeoutRef.current);
      setDesiredFan(null);
      console.error('[PusatKontrol] Gagal toggle kipas:', err);
      setToast({
        message: 'Gagal mengirim perintah. Coba lagi.',
        type: 'error',
      });
    }
  };

  // ─────────────────────────────────────────────────────────────────────────
  // Nilai tampilan yang diturunkan
  // Gunakan "desired" untuk render optimistik; fallback ke "reported" (props).
  // ─────────────────────────────────────────────────────────────────────────
  const displayMode  = desiredMode ?? mode;
  const displayFanOn = desiredFan !== null ? desiredFan === 'ON' : fanStatus;

  const isModePending = desiredMode !== null;
  const isFanPending  = desiredFan !== null;
  const isOffline     = deviceStatus !== 'online';
  const isAuto        = displayMode === 'AUTO';

  return (
    <div className="card p-6 flex flex-col h-full justify-between">
      {/* ── Notifikasi Toast ── */}
      {toast && (
        <div className="mb-4">
          <Toast
            message={toast.message}
            type={toast.type}
            onDismiss={() => setToast(null)}
          />
        </div>
      )}

      <div>
        <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-1">
          Pusat Kontrol
        </h3>

        {/* Baris status sinkronisasi */}
        {(isModePending || isFanPending) && (
          <p className="flex items-center gap-1.5 text-xs text-amber-500 dark:text-amber-400 mb-4">
            <Spinner className="w-3 h-3" />
            Menyinkronkan dengan alat…
          </p>
        )}
        {(!isModePending && !isFanPending) && <div className="mb-4" />}

        {/* ── Mode Operasi ── */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-slate-500 dark:text-slate-400 mb-2">
            Mode Operasi
          </label>
          <div className="flex rounded-md shadow-sm" role="group">
            {/* Tombol MANUAL */}
            <button
              type="button"
              disabled={isOffline || isModePending}
              onClick={() => handleModeChange('MANUAL')}
              className={clsx(
                'w-1/2 px-4 py-2 text-sm font-medium rounded-l-lg border transition-all duration-200 flex items-center justify-center gap-1.5',
                displayMode === 'MANUAL'
                  ? isModePending
                    ? 'bg-emerald-500/60 text-white border-emerald-500/60 animate-pulse dark:bg-emerald-700/60 dark:border-emerald-700/60'
                    : 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700 dark:bg-slate-600 dark:border-slate-600 dark:hover:bg-slate-500'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700 dark:hover:bg-slate-700',
                (isOffline || isModePending) && 'cursor-not-allowed',
              )}
            >
              {isModePending && displayMode === 'MANUAL' && (
                <Spinner className="w-3 h-3 opacity-70" />
              )}
              MANUAL
            </button>

            {/* Tombol OTOMATIS */}
            <button
              type="button"
              disabled={isOffline || isModePending}
              onClick={() => handleModeChange('AUTO')}
              className={clsx(
                'w-1/2 px-4 py-2 text-sm font-medium rounded-r-lg border-t border-b border-r transition-all duration-200 flex items-center justify-center gap-1.5',
                displayMode === 'AUTO'
                  ? isModePending
                    ? 'bg-emerald-500/60 text-white border-emerald-500/60 animate-pulse dark:bg-emerald-700/60 dark:border-emerald-700/60'
                    : 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700 dark:bg-slate-600 dark:border-slate-600 dark:hover:bg-slate-500'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700 dark:hover:bg-slate-700',
                (isOffline || isModePending) && 'cursor-not-allowed',
              )}
            >
              {isModePending && displayMode === 'AUTO' && (
                <Spinner className="w-3 h-3 opacity-70" />
              )}
              OTOMATIS
            </button>
          </div>
        </div>
      </div>

      {/* ── Kontrol Kipas ── */}
      <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-700 pt-6">
        <div className="flex items-center gap-4">
          <div
            className={clsx(
              'p-3 rounded-full transition-colors',
              displayFanOn
                ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400'
                : 'bg-slate-100 dark:bg-slate-700 text-slate-400',
            )}
          >
            <Fan
              className={clsx(
                'w-6 h-6 transition-all duration-300',
                displayFanOn && 'text-emerald-500 dark:text-emerald-400',
                isFanPending && 'animate-spin',
              )}
            />
          </div>
          <div>
            <p className="font-medium text-slate-800 dark:text-slate-100">Kipas Exhaust</p>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {isAuto
                ? 'Dikontrol otomatis'
                : isFanPending
                ? 'Menunggu konfirmasi alat…'
                : 'Kontrol manual'}
            </p>
          </div>
        </div>

        {/* Toggle switch */}
        <button
          onClick={handleFanToggle}
          disabled={isAuto || isOffline || isFanPending}
          className={clsx(
            'relative inline-flex h-7 w-12 items-center rounded-full transition-colors duration-300',
            displayFanOn
              ? isFanPending
                ? 'bg-emerald-400/60 dark:bg-emerald-500/60 animate-pulse'
                : 'bg-emerald-500 dark:bg-emerald-600'
              : isFanPending
              ? 'bg-slate-400/60 dark:bg-slate-500/60 animate-pulse'
              : 'bg-slate-300 dark:bg-slate-600',
            (isAuto || isOffline || isFanPending) && 'cursor-not-allowed',
          )}
        >
          <span
            className={clsx(
              'inline-block h-5 w-5 transform rounded-full bg-white transition-transform duration-300',
              displayFanOn ? 'translate-x-6' : 'translate-x-1',
            )}
          />
        </button>
      </div>
    </div>
  );
}
