import { Volume2, VolumeX } from "lucide-react";
import { playSound, setSoundEnabled, useSoundEnabled } from "@/lib/game/sounds";
import { useT } from "@/lib/i18n";

/** Tombol suara di layar main. */
export function SoundToggle() {
  const t = useT();
  const enabled = useSoundEnabled();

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
