import { useEffect } from "react";
import { AnimatePresence, m } from "framer-motion";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";

/**
 * Konfirmasi keluar dari layar main, dibuat di dalam aplikasi.
 *
 * Sengaja tidak memakai `window.confirm`: browser di dalam WhatsApp,
 * Instagram, dan sejenisnya sering menelan dialog bawaan (langsung dianggap
 * "batal"), dan Chrome berhenti menampilkannya setelah beberapa kali. Akibatnya
 * tombol X terasa mati. Lembar ini selalu muncul dan bisa ditutup dengan
 * mengetuk latar atau menekan Escape.
 */
export function ExitConfirm({
  open,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const t = useT();

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onCancel]);

  return (
    <AnimatePresence>
      {open && (
        <m.div
          key="exit-confirm"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:items-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={(event) => {
            if (event.target === event.currentTarget) onCancel();
          }}
        >
          <m.div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="exit-confirm-title"
            className="w-full max-w-sm space-y-4 rounded-3xl bg-white p-5 shadow-2xl"
            initial={{ y: 40 }}
            animate={{ y: 0 }}
            exit={{ y: 40 }}
            transition={{ type: "spring", stiffness: 380, damping: 32 }}
          >
            <p id="exit-confirm-title" className="text-center text-base font-semibold text-neutral-800">
              {t.game.confirmExit}
            </p>
            <div className="flex flex-col gap-2">
              <Button size="lg" variant="destructive" className="w-full rounded-full" onClick={onConfirm}>
                {t.common.exit}
              </Button>
              <Button size="lg" variant="outline" className="w-full rounded-full" onClick={onCancel} autoFocus>
                {t.game.keepPlaying}
              </Button>
            </div>
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
