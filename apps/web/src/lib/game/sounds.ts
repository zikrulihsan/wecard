import { useSyncExternalStore } from "react";
import fan from "@/assets/sounds/fan.mp3";
import flip1 from "@/assets/sounds/flip-1.mp3";
import flip2 from "@/assets/sounds/flip-2.mp3";
import flip3 from "@/assets/sounds/flip-3.mp3";
import glockF7 from "@/assets/sounds/glock-f7.mp3";
import kalimbaC4 from "@/assets/sounds/kalimba-c4.mp3";
import kalimbaC5 from "@/assets/sounds/kalimba-c5.mp3";
import pop from "@/assets/sounds/pop.mp3";
import slide1 from "@/assets/sounds/slide-1.mp3";
import slide2 from "@/assets/sounds/slide-2.mp3";
import tap from "@/assets/sounds/tap.mp3";
import tear from "@/assets/sounds/tear.mp3";
import tick from "@/assets/sounds/tick.mp3";

/**
 * Efek suara layar main, dari rekaman sungguhan: kartu, kalimba, glockenspiel,
 * dan detak jam (asal dan lisensinya di `assets/sounds/CREDITS.md`). Nadanya
 * diatur dengan mengubah kecepatan putar, jadi cukup satu rekaman per alat.
 */
export type SoundName =
  | "launch" | "tear" | "shuffle" | "flip" | "slide" | "tap"
  | "correct" | "wrong" | "tick" | "timeUp"
  | "count" | "done" | "doneEmoji" | "doneSoft";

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

// ---- Rekaman ----

const FILES = {
  fan, flip1, flip2, flip3, glockF7, kalimbaC4, kalimbaC5, pop, slide1, slide2, tap, tear, tick,
};
type Sample = keyof typeof FILES;
export type Samples = Partial<Record<Sample, AudioBuffer>>;

const samples: Samples = {};
let loading: Promise<Samples> | null = null;
let loaded = false;

/**
 * Unduh rekamannya (sekitar 90 KB) begitu layar main dibuka. Dipakai
 * OfflineAudioContext supaya bisa disiapkan sebelum layar disentuh. Rekaman
 * yang gagal diunduh dilewati saja: permainannya tetap jalan tanpa bunyi itu.
 */
export function prepareSounds(): Promise<Samples> {
  if (loading) return loading;
  if (typeof window === "undefined" || !("OfflineAudioContext" in window)) return Promise.resolve(samples);
  const decoder = new OfflineAudioContext(1, 1, 44100);
  loading = Promise.all(
    (Object.keys(FILES) as Sample[]).map(async (name) => {
      try {
        const response = await fetch(FILES[name]);
        if (response.ok) samples[name] = await decoder.decodeAudioData(await response.arrayBuffer());
      } catch {
        // Tanpa jaringan: dicoba lagi saat layar main dibuka berikutnya.
        loading = null;
      }
    })
  ).then(() => {
    loaded = true;
    return samples;
  });
  return loading;
}

/**
 * `step`: untuk "correct", berapa jawaban benar beruntun sebelum ini; untuk
 * "count", kartu keberapa. Nadanya makin tinggi.
 */
export function playSound(name: SoundName, step = 0) {
  if (!isEnabled() || document.hidden) return;
  const ctx = getContext();
  if (!ctx) return;
  const ready = prepareSounds();
  if (ctx.state === "running" && loaded) {
    scheduleSound(ctx, samples, name, ctx.currentTime, step);
    return;
  }
  const askedAt = performance.now();
  // Rekamannya bisa masih diunduh saat ketukan pertama.
  Promise.all([ctx.resume(), ready])
    .then(() => {
      if (isEnabled() && performance.now() - askedAt < MAX_LATE_MS) scheduleSound(ctx, samples, name, ctx.currentTime, step);
    })
    .catch(() => {});
}

// ---- Bunyi ----

/** Kenaikan nada (setengah nada) tiap tambahan benar beruntun. */
const STREAK_STEPS = [0, 2, 4, 5, 7];
/** Tangga nada pentatonik dari C5: urutan mana pun terdengar enak. */
const PENTATONIC = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];

/** Menyusun satu bunyi di `ctx`, mulai pada detik `at`. */
export function scheduleSound(ctx: BaseAudioContext, from: Samples, name: SoundName, at = ctx.currentTime, step = 0) {
  const play = (sample: Sample, delay: number, volume: number, rate = 1) => {
    const buffer = from[sample];
    if (!buffer) return;
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    gain.gain.value = volume;
    source.connect(gain).connect(ctx.destination);
    source.start(at + delay);
  };
  /** Kartu sungguhan tidak pernah berbunyi persis sama dua kali. */
  const card = (choices: Sample[], delay: number, volume: number) =>
    play(choices[Math.floor(Math.random() * choices.length)], delay, volume, 0.95 + Math.random() * 0.1);
  /** `note`: setengah nada dari C5. */
  const kalimba = (note: number, delay: number, volume: number) =>
    note < 0
      ? play("kalimbaC4", delay, volume, 2 ** ((note + 12) / 12) * (261.6 / 264))
      : play("kalimbaC5", delay, volume, 2 ** (note / 12));
  /** `note`: setengah nada dari C5; rekamannya F7. */
  const glockenspiel = (note: number, delay: number, volume: number) =>
    play("glockF7", delay, volume, 2 ** ((note - 29) / 12));

  switch (name) {
    case "launch":
      // Tombol tertekan, lalu bungkusnya melesat ke tengah.
      play("tap", 0, 0.16);
      play("slide1", 0.05, 0.2, 0.82);
      break;
    case "tear":
      play("tear", 0, 0.2);
      break;
    case "shuffle":
      card(["slide1", "slide2"], 0, 0.28);
      break;
    case "flip":
      // Paling sering berbunyi, jadi pelan dan pendek.
      card(["flip1", "flip2", "flip3"], 0, 0.1);
      break;
    case "slide":
      card(["slide1", "slide2"], 0, 0.24);
      break;
    case "tap":
      play("tap", 0, 0.16);
      break;
    case "correct": {
      const raise = STREAK_STEPS[Math.min(step, STREAK_STEPS.length - 1)];
      kalimba(raise, 0, 0.22);
      kalimba(raise + 4, 0.08, 0.22);
      kalimba(raise + 12, 0.16, 0.27);
      glockenspiel(raise + 24, 0.17, 0.04);
      // Mulai benar ketiga berturut-turut: kilau kecil di ujungnya.
      if (step >= 2) {
        glockenspiel(raise + 28, 0.26, 0.05);
        glockenspiel(raise + 31, 0.34, 0.05);
      }
      break;
    }
    case "wrong":
      // Dua nada rendah yang turun: terasa, tapi tidak menghukum.
      kalimba(-8, 0, 0.38);
      kalimba(-12, 0.17, 0.38);
      break;
    case "tick":
      play("tick", 0, 0.24);
      break;
    case "timeUp":
      for (let i = 0; i < 3; i++) kalimba(7, i * 0.16, 0.2);
      break;
    case "count":
      kalimba(PENTATONIC[Math.min(step, PENTATONIC.length - 1)], 0, 0.18);
      break;
    case "done":
      play("pop", 0, 0.4);
      fanfare(kalimba, glockenspiel);
      break;
    case "doneEmoji":
      play("fan", 0, 0.16);
      fanfare(kalimba, glockenspiel);
      break;
    case "doneSoft":
      // Skor rendah atau seri yang tenang: penutup yang hangat, tanpa sorak.
      [0, 4, 7].forEach((note, i) => kalimba(note, 0.05 + i * 0.13, 0.17));
      break;
  }
}

type Instrument = (note: number, delay: number, volume: number) => void;

/** Tiga nada cepat lalu akor pendek. */
function fanfare(kalimba: Instrument, glockenspiel: Instrument) {
  [7, 12, 16].forEach((note, i) => kalimba(note, 0.1 + i * 0.08, 0.22));
  [7, 12, 19].forEach((note) => kalimba(note, 0.36, 0.17));
  glockenspiel(24, 0.36, 0.05);
  glockenspiel(31, 0.42, 0.04);
}
