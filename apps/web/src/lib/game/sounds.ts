import { useSyncExternalStore } from "react";

/**
 * Efek suara layar main. Semuanya disintesis dengan Web Audio, jadi tidak ada
 * berkas audio yang harus diunduh dan suaranya langsung siap tanpa jeda.
 */
export type SoundName = "shuffle" | "flip" | "slide" | "correct" | "wrong" | "tick" | "timeUp" | "done" | "doneEmoji" | "doneSoft";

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

/** `streak`: berapa jawaban benar beruntun sebelum ini; nada "correct" makin tinggi. */
export function playSound(name: SoundName, streak = 0) {
  if (!isEnabled() || document.hidden) return;
  const ctx = getContext();
  if (!ctx) return;
  if (ctx.state === "running") {
    scheduleSound(ctx, name, ctx.currentTime, streak);
    return;
  }
  const askedAt = performance.now();
  ctx
    .resume()
    .then(() => {
      if (isEnabled() && performance.now() - askedAt < MAX_LATE_MS) scheduleSound(ctx, name, ctx.currentTime, streak);
    })
    .catch(() => {});
}

// ---- Bunyi ----

/** Kenaikan nada (setengah nada) tiap tambahan benar beruntun. */
const STREAK_STEPS = [0, 2, 4, 5, 7];

/** Menyusun satu bunyi di `ctx`, mulai pada detik `at`. */
export function scheduleSound(ctx: BaseAudioContext, name: SoundName, at = ctx.currentTime, streak = 0) {
  switch (name) {
    case "shuffle":
      // Suara ganti kartu yang lebih panjang, halus tanpa getaran.
      swish(ctx, at, { sweep: [2600, 1000], duration: 0.3, volume: 0.2, attack: 0.05, soft: true });
      break;
    case "flip":
      // "Fit" kertas yang singkat. Paling sering berbunyi, jadi pelan dan tidak menyeret.
      // Nadanya tinggi dan awalnya landai supaya tidak ada hentakan "deg".
      swish(ctx, at, { sweep: [2200, 3000], duration: 0.1, volume: 0.09, attack: 0.03, soft: true });
      break;
    case "slide":
      // "Serrk" halus, sengaja lebih panjang dari balik kartu: kartunya memang bergeser.
      swish(ctx, at, { sweep: [2500, 950], duration: 0.22, volume: 0.18, attack: 0.04, soft: true });
      break;
    case "correct": {
      // Tiga nada lonceng yang naik; makin panjang beruntunnya, makin tinggi.
      const raise = 2 ** (STREAK_STEPS[Math.min(streak, STREAK_STEPS.length - 1)] / 12);
      bell(ctx, at, { frequency: 523 * raise, duration: 0.3, volume: 0.16 });
      bell(ctx, at + 0.07, { frequency: 659 * raise, duration: 0.35, volume: 0.17 });
      bell(ctx, at + 0.14, { frequency: 1047 * raise, duration: 0.6, volume: 0.2 });
      // Mulai benar ketiga berturut-turut: kilau kecil di ujungnya.
      if (streak >= 2) {
        bell(ctx, at + 0.24, { frequency: 1568 * raise, duration: 0.35, volume: 0.09 });
        bell(ctx, at + 0.31, { frequency: 2093 * raise, duration: 0.45, volume: 0.08 });
      }
      break;
    }
    case "wrong":
      // Dua ketukan empuk yang merosot, seperti "yaah": terasa, tapi tidak menghukum.
      tone(ctx, at, { frequency: 392, slideTo: 349, duration: 0.2, volume: 0.24 });
      tone(ctx, at + 0.15, { frequency: 330, slideTo: 233, duration: 0.42, volume: 0.26 });
      break;
    case "tick":
      tone(ctx, at, { frequency: 1050, duration: 0.06, volume: 0.14 });
      break;
    case "timeUp":
      for (let i = 0; i < 3; i++) {
        tone(ctx, at + i * 0.16, { frequency: 784, duration: 0.13, volume: 0.24 });
      }
      break;
    case "done":
      // Letupan "pop!" kertas pesta: hentakan rendah, semburan, lalu gemerisik jatuh.
      tone(ctx, at, { frequency: 420, slideTo: 110, duration: 0.1, volume: 0.4 });
      swish(ctx, at, { sweep: [3200, 1100], duration: 0.14, volume: 0.6, attack: 0.004 });
      swish(ctx, at + 0.1, { sweep: [2600, 5200], duration: 0.6, volume: 0.07, attack: 0.08, soft: true });
      fanfare(ctx, at + 0.1);
      break;
    case "doneEmoji":
      // "Blup-blup" yang makin tinggi, seperti emoji bermunculan.
      [330, 440, 554, 740].forEach((frequency, i) => {
        tone(ctx, at + i * 0.065, { frequency, slideTo: frequency * 1.9, duration: 0.075, volume: 0.3 });
      });
      fanfare(ctx, at + 0.12);
      break;
    case "doneSoft":
      // Skor rendah: penutup yang hangat, tanpa sorak.
      [523, 659, 784].forEach((frequency, i) => {
        bell(ctx, at + 0.05 + i * 0.1, { frequency, duration: 0.5, volume: 0.13 });
      });
      break;
  }
}

/** Tiga nada cepat lalu akor pendek. */
function fanfare(ctx: BaseAudioContext, at: number) {
  [784, 1047, 1319].forEach((frequency, i) => {
    bell(ctx, at + i * 0.07, { frequency, duration: 0.2, volume: 0.13 });
  });
  [784, 1047, 1568].forEach((frequency) => {
    bell(ctx, at + 0.21, { frequency, duration: 0.6, volume: 0.11 });
  });
}

function tone(
  ctx: BaseAudioContext,
  at: number,
  { frequency, slideTo, duration, volume }: { frequency: number; slideTo?: number; duration: number; volume: number }
) {
  const oscillator = ctx.createOscillator();
  oscillator.type = "triangle";
  oscillator.frequency.setValueAtTime(frequency, at);
  if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, at + duration);
  oscillator.connect(envelope(ctx, at, duration, volume, 0.008));
  oscillator.start(at);
  oscillator.stop(at + duration);
}

/** Bunyi lonceng kecil: nada dasar ditambah dua nada atas yang lebih cepat hilang. */
function bell(
  ctx: BaseAudioContext,
  at: number,
  { frequency, duration, volume }: { frequency: number; duration: number; volume: number }
) {
  for (const [multiple, level, length] of [[1, 1, 1], [2, 0.35, 0.6], [3, 0.12, 0.35]]) {
    const oscillator = ctx.createOscillator();
    oscillator.frequency.value = frequency * multiple;
    oscillator.connect(envelope(ctx, at, duration * length, volume * level, 0.006));
    oscillator.start(at);
    oscillator.stop(at + duration * length);
  }
}

/**
 * Desis seperti kertas: derau yang disaring, nadanya bergeser mengikuti
 * `sweep` (Hz, jaraknya rata sepanjang bunyi).
 */
function swish(
  ctx: BaseAudioContext,
  at: number,
  { sweep, duration, volume, attack, soft }: {
    sweep: number[];
    duration: number;
    volume: number;
    attack: number;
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
  filter.connect(envelope(ctx, at, duration, volume, attack, soft));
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
