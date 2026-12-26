import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Pause, RotateCcw, Timer } from "lucide-react";
import { ClockSweep } from "@/components/game/clock-sweep";
import { playSound } from "@/lib/game/sounds";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n";

function formatTime(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

/** Detik-detik terakhir yang diberi bunyi detak. */
const TICK_SECONDS = 5;

/**
 * Hitung mundur untuk satu kartu. Dipasang dengan `key` id kartu, jadi setiap
 * kartu baru mulai dari durasi penuh tanpa perlu logika reset.
 *
 * Waktu dihitung dari tenggat (Date.now), bukan dari jumlah tick — interval
 * browser bisa melambat saat tab di latar belakang, dan timer tidak boleh
 * ikut molor karenanya.
 */
export function CardTimer({
  seconds,
  running,
  onExpire,
  controls = true,
  clockHost = null,
}: {
  seconds: number;
  /**
   * Tombol jeda dan ulang. Dimatikan di mode latihan/ujian supaya waktu
   * tidak bisa ditahan.
   */
  controls?: boolean;
  /** Timer berjalan sejak kartu dibuka sampai soalnya terjawab. */
  running: boolean;
  onExpire: () => void;
  /** Elemen latar tempat jam yang berputar digambar (lihat PlaySky). */
  clockHost?: HTMLElement | null;
}) {
  const t = useT();
  const [remainingMs, setRemainingMs] = useState(seconds * 1000);
  const [paused, setPaused] = useState(false);
  // Naik setiap kali timer di-reset, supaya interval menghitung tenggat baru
  // meskipun timer sedang berjalan (active tetap true).
  const [runId, setRunId] = useState(0);
  const onExpireRef = useRef(onExpire);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  const expired = remainingMs <= 0;
  const active = running && !paused && !expired;

  useEffect(() => {
    if (!active) return;
    const deadline = Date.now() + remainingMs;
    const id = window.setInterval(() => {
      const left = Math.max(0, deadline - Date.now());
      setRemainingMs(left);
      if (left === 0) window.clearInterval(id);
    }, 250);
    return () => window.clearInterval(id);
    // remainingMs sengaja tidak jadi dependensi: tenggat hanya dihitung ulang
    // saat timer mulai/lanjut, bukan setiap tick.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, runId]);

  // Jeda singkat sebelum onExpire supaya "Habis!" sempat terbaca sebelum
  // kartu berganti. Dibersihkan saat unmount, jadi kalau pemain sudah pindah
  // kartu sendiri dalam jeda ini, kartu tidak ikut terlewat dua kali. Kalau
  // soalnya dijawab dalam jeda ini (running jadi false), onExpire dibatalkan.
  useEffect(() => {
    if (!expired || !running) return;
    navigator.vibrate?.(200);
    playSound("timeUp");
    const id = window.setTimeout(() => onExpireRef.current(), 800);
    return () => window.clearTimeout(id);
  }, [expired, running]);

  const remainingSeconds = Math.ceil(remainingMs / 1000);
  const warning = !expired && remainingSeconds <= 10 && running;
  const ticking = active && remainingSeconds <= TICK_SECONDS;
  useEffect(() => {
    if (ticking) playSound("tick");
  }, [ticking, remainingSeconds]);

  const canReset = running && remainingMs < seconds * 1000;

  const reset = () => {
    setRemainingMs(seconds * 1000);
    setPaused(false);
    setRunId((n) => n + 1);
  };

  return (
    <div className="shrink-0 flex items-center gap-1">
      {clockHost && createPortal(
        <ClockSweep left={remainingMs / (seconds * 1000)} hurry={warning} stopped={!running || paused} />,
        clockHost
      )}
      <button
        type="button"
        onClick={() => controls && running && !expired && setPaused((p) => !p)}
        disabled={!controls || !running || expired}
        aria-label={
          expired
            ? t.game.timeUp
            : !controls
              ? t.game.timerLeft(remainingSeconds)
              : paused
                ? t.game.timerPaused(remainingSeconds)
                : t.game.timerRunning(remainingSeconds)
        }
        className={cn(
          "shrink-0 h-8 min-w-[4.5rem] px-2.5 rounded-full flex items-center justify-center gap-1 text-xs font-semibold tabular-nums transition-colors",
          expired
            ? "bg-destructive text-white"
            : warning
              ? "bg-white text-destructive animate-pulse"
              : "bg-white/80 text-foreground",
          !running && !expired && "opacity-60"
        )}
      >
        {paused ? (
          <Pause className="size-3.5" />
        ) : (
          <Timer className="size-3.5" />
        )}
        {expired ? t.game.timeUpShort : formatTime(remainingSeconds)}
      </button>
      {controls && <button
        type="button"
        onClick={reset}
        disabled={!canReset}
        aria-label={t.game.resetTimer}
        className="size-8 rounded-full flex items-center justify-center bg-white/70 text-foreground transition-opacity disabled:opacity-40"
      >
        <RotateCcw className="size-3.5" />
      </button>}
    </div>
  );
}
