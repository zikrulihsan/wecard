import { useEffect } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { playSound, setSoundEnabled, unlockSound, useSoundEnabled } from "@/lib/game/sounds";
import { useT } from "@/lib/i18n";

/** Tombol suara di layar main. Selama terpasang, sentuhan pemain ikut membuka izin suara. */
export function SoundToggle() {
  const t = useT();
  const enabled = useSoundEnabled();

  useEffect(() => {
    unlockSound();
    // Bukan sekali saja: iOS menghentikan suara lagi setelah telepon masuk
    // atau pindah aplikasi.
    const events = ["pointerup", "click", "keydown"] as const;
    events.forEach((name) => window.addEventListener(name, unlockSound, true));
    return () => events.forEach((name) => window.removeEventListener(name, unlockSound, true));
  }, []);

  const Icon = enabled ? Volume2 : VolumeX;
  return (
    <button
      type="button"
      onClick={() => {
        setSoundEnabled(!enabled);
        // Contoh bunyi, supaya pemain tahu suaranya sudah menyala.
        if (!enabled) playSound("flip");
      }}
      aria-pressed={enabled}
      aria-label={t.game.sound}
      className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white/70 text-foreground"
    >
      <Icon className="size-3.5" />
    </button>
  );
}
