import { useSyncExternalStore } from "react";

/**
 * Efek suara layar main. Semuanya disintesis dengan Web Audio, jadi tidak ada
 * berkas audio yang harus diunduh dan suaranya langsung siap tanpa jeda.
 */
export type SoundName = "shuffle" | "flip" | "slide" | "correct" | "wrong" | "tick" | "timeUp";

const SOUND_KEY = "flipcard:sound";
/** Suara yang telat lebih dari ini dibuang, bukan dibunyikan menyusul. */
const MAX_LATE_MS = 200;

// ---- Pilihan nyala/mati, disimpan di perangkat ----

function readEnabled(): boolean {
  try {
    return localStorage.getItem(SOUND_KEY) !== "0";
  } catch {
    return true;
  }
}

let enabled: boolean | undefined;
const listeners = new Set<() => void>();
const isEnabled = () => (enabled ??= readEnabled());

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setSoundEnabled(value: boolean) {
  enabled = value;
  try {
    localStorage.setItem(SOUND_KEY, value ? "1" : "0");
  } catch {
    // Penyimpanan diblokir: pilihan berlaku sampai halaman ditutup.
  }
  listeners.forEach((listener) => listener());
}

export function useSoundEnabled(): boolean {
  return useSyncExternalStore(subscribe, isEnabled, () => true);
}

// ---- Pemutar ----

let context: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (context) return context;
  if (typeof window === "undefined" || !("AudioContext" in window)) return null;
  try {
    context = new AudioContext();
  } catch {
    return null;
  }
  return context;
}

/**
 * Browser (terutama Safari iOS) menahan suara sampai ada sentuhan. Dipasang
 * sekali saat aplikasi mulai, jadi ketukan yang membuka permainan sudah
 * cukup supaya kocokan kartunya berbunyi. Didengarkan terus, bukan sekali
 * saja: iOS menghentikan suara lagi setelah telepon masuk atau pindah aplikasi.
 */
export function installSoundUnlock() {
  for (const name of ["pointerup", "click", "keydown"]) {
    window.addEventListener(name, unlockSound, true);
  }
}

/**
 * Halaman belum disentuh sama sekali (link main dibuka langsung), jadi
 * browser pasti menahan suara. Browser lama yang tidak bisa ditanya dianggap
 * tidak menahan.
 */
export function soundNeedsTouch(): boolean {
  return isEnabled() && navigator.userActivation?.hasBeenActive === false;
}

function unlockSound() {
  if (!isEnabled()) return;
  const ctx = getContext();
  if (ctx && ctx.state !== "running") ctx.resume().catch(() => {});
}

export function playSound(name: SoundName) {
  if (!isEnabled() || document.hidden) return;
  const ctx = getContext();
  if (!ctx) return;
  if (ctx.state === "running") {
    scheduleSound(ctx, name);
    return;
  }
  const askedAt = performance.now();
  ctx
    .resume()
    .then(() => {
      if (isEnabled() && performance.now() - askedAt < MAX_LATE_MS) scheduleSound(ctx, name);
    })
    .catch(() => {});
}

// ---- Bunyi ----

/** Menyusun satu bunyi di `ctx`, mulai pada detik `at`. */
export function scheduleSound(ctx: BaseAudioContext, name: SoundName, at = ctx.currentTime) {
  switch (name) {
    case "shuffle":
      // "Serrrk": suara ganti kartu yang lebih panjang dan sedikit bergetar.
      swish(ctx, at, { sweep: [2600, 1000], duration: 0.3, volume: 0.2, attack: 0.05, flutter: 34, soft: true });
      break;
    case "flip":
      // "Siyyyuuwh": desir lembut yang naik lalu turun, sepanjang kartu berputar.
      swish(ctx, at, { sweep: [1300, 2800, 1300, 450], duration: 0.55, volume: 0.24, attack: 0.2, soft: true });
      break;
    case "slide":
      swish(ctx, at, { sweep: [2400, 900], duration: 0.12, volume: 0.22, attack: 0.036 });
      break;
    case "correct":
      tone(ctx, at, { frequency: 659, duration: 0.16, volume: 0.2 });
      tone(ctx, at + 0.09, { frequency: 988, duration: 0.32, volume: 0.2 });
      break;
    case "wrong":
      tone(ctx, at, { frequency: 370, duration: 0.16, volume: 0.24 });
      tone(ctx, at + 0.12, { frequency: 277, duration: 0.28, volume: 0.24 });
      break;
    case "tick":
      tone(ctx, at, { frequency: 1050, duration: 0.06, volume: 0.14 });
      break;
    case "timeUp":
      for (let i = 0; i < 3; i++) {
        tone(ctx, at + i * 0.16, { frequency: 784, duration: 0.13, volume: 0.24 });
      }
      break;
  }
}

function tone(
  ctx: BaseAudioContext,
  at: number,
  { frequency, duration, volume }: { frequency: number; duration: number; volume: number }
) {
  const oscillator = ctx.createOscillator();
  oscillator.type = "triangle";
  oscillator.frequency.value = frequency;
  oscillator.connect(envelope(ctx, at, duration, volume, 0.008));
  oscillator.start(at);
  oscillator.stop(at + duration);
}

/**
 * Desis seperti kertas: derau yang disaring, nadanya bergeser mengikuti
 * `sweep` (Hz, jaraknya rata sepanjang bunyi). `flutter` menambah getaran
 * "rrr" sekian kali per detik.
 */
function swish(
  ctx: BaseAudioContext,
  at: number,
  { sweep, duration, volume, attack, flutter, soft }: {
    sweep: number[];
    duration: number;
    volume: number;
    attack: number;
    flutter?: number;
    soft?: boolean;
  }
) {
  const source = ctx.createBufferSource();
  source.buffer = noise(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.Q.value = 0.8;
  sweep.forEach((frequency, i) => {
    if (i === 0) filter.frequency.setValueAtTime(frequency, at);
    else filter.frequency.exponentialRampToValueAtTime(frequency, at + (duration * i) / (sweep.length - 1));
  });
  source.connect(filter);
  const output = envelope(ctx, at, duration, volume, attack, soft);
  if (flutter) {
    const wobble = ctx.createGain();
    wobble.gain.value = 0.7;
    const oscillator = ctx.createOscillator();
    oscillator.frequency.value = flutter;
    const depth = ctx.createGain();
    depth.gain.value = 0.3;
    oscillator.connect(depth).connect(wobble.gain);
    oscillator.start(at);
    oscillator.stop(at + duration);
    filter.connect(wobble).connect(output);
  } else {
    filter.connect(output);
  }
  source.start(at);
  source.stop(at + duration);
}

/**
 * Volume naik lalu meluruh, supaya awal dan akhirnya tidak berbunyi "klik".
 * Bawaannya hentakan pendek; `soft` naik-turun rata, jadi bunyinya terdengar
 * sepanjang `duration`.
 */
function envelope(ctx: BaseAudioContext, at: number, duration: number, volume: number, attack: number, soft = false) {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  if (soft) {
    gain.gain.linearRampToValueAtTime(volume, at + attack);
    gain.gain.linearRampToValueAtTime(0.0001, at + duration);
  } else {
    gain.gain.exponentialRampToValueAtTime(volume, at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
  }
  gain.connect(ctx.destination);
  return gain;
}

let noiseBuffer: AudioBuffer | null = null;

function noise(ctx: BaseAudioContext): AudioBuffer {
  if (noiseBuffer?.sampleRate === ctx.sampleRate) return noiseBuffer;
  noiseBuffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.6), ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return noiseBuffer;
}
