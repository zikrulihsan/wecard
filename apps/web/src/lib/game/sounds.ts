import { useSyncExternalStore } from "react";

/**
 * Efek suara layar main. Kocokan kartu memakai rekaman asli (20 KB); yang lain
 * disintesis dengan Web Audio, jadi langsung siap tanpa mengunduh apa pun.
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
  preloadShuffle();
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

// ---- Rekaman kocokan ----

const SHUFFLE_URL = new URL("../../assets/sounds/shuffle.mp3", import.meta.url).href;
/** Tiga potongan kocokan dalam satu berkas, supaya tiap potongan terdengar sedikit berbeda. */
const SHUFFLE_PARTS = 3;
const SHUFFLE_START = 0.1;
const SHUFFLE_SPACING = 0.8;
const SHUFFLE_LENGTH = 0.65;

let shuffleBuffer: AudioBuffer | null = null;
let shuffleLoading = false;
let shufflePart = 0;

/** Kalau rekamannya gagal atau belum selesai diunduh, kocokan berjalan tanpa suara. */
export function preloadShuffle() {
  if (shuffleBuffer || shuffleLoading || !isEnabled()) return;
  const ctx = getContext();
  if (!ctx) return;
  shuffleLoading = true;
  fetch(SHUFFLE_URL)
    .then((response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.arrayBuffer();
    })
    .then((data) => ctx.decodeAudioData(data))
    .then((buffer) => {
      shuffleBuffer = buffer;
    })
    .catch(() => {})
    .finally(() => {
      shuffleLoading = false;
    });
}

// ---- Bunyi ----

/** Menyusun satu bunyi di `ctx`, mulai pada detik `at`. */
export function scheduleSound(ctx: BaseAudioContext, name: SoundName, at = ctx.currentTime) {
  switch (name) {
    case "shuffle": {
      if (!shuffleBuffer) break;
      const source = ctx.createBufferSource();
      source.buffer = shuffleBuffer;
      source.connect(ctx.destination);
      source.start(at, SHUFFLE_START + shufflePart * SHUFFLE_SPACING, SHUFFLE_LENGTH);
      shufflePart = (shufflePart + 1) % SHUFFLE_PARTS;
      break;
    }
    case "flip":
      swish(ctx, at, { from: 900, to: 3200, duration: 0.16, volume: 0.4 });
      break;
    case "slide":
      swish(ctx, at, { from: 2400, to: 900, duration: 0.12, volume: 0.22 });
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

/** Desis pendek seperti kertas: derau yang disaring, nadanya bergeser. */
function swish(
  ctx: BaseAudioContext,
  at: number,
  { from, to, duration, volume }: { from: number; to: number; duration: number; volume: number }
) {
  const source = ctx.createBufferSource();
  source.buffer = noise(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.Q.value = 0.8;
  filter.frequency.setValueAtTime(from, at);
  filter.frequency.exponentialRampToValueAtTime(to, at + duration);
  source.connect(filter);
  filter.connect(envelope(ctx, at, duration, volume, duration * 0.3));
  source.start(at);
  source.stop(at + duration);
}

/** Volume naik cepat lalu meluruh, supaya awal dan akhirnya tidak berbunyi "klik". */
function envelope(ctx: BaseAudioContext, at: number, duration: number, volume: number, attack: number) {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
  gain.connect(ctx.destination);
  return gain;
}

let noiseBuffer: AudioBuffer | null = null;

function noise(ctx: BaseAudioContext): AudioBuffer {
  if (noiseBuffer?.sampleRate === ctx.sampleRate) return noiseBuffer;
  noiseBuffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.25), ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return noiseBuffer;
}
