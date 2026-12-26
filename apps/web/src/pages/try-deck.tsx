import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { m } from "framer-motion";
import { LocalPlay } from "@/components/game/local-play";
import { QuizScore, scoreQuiz } from "@/components/game/quiz-score";
import { WonFan } from "@/components/game/won-fan";
import { ShareActions } from "@/components/share/share-actions";
import { Button, buttonVariants } from "@/components/ui/button";
import { AI_GENERATION_LIMIT } from "@/lib/ai/quota";
import { assignStances } from "@/lib/cards/stance";
import { deckThemeStyle, deckThemeVars } from "@/lib/deck-theme";
import { useSignedIn } from "@/lib/supabase/use-signed-in";
import { findTrialDeck, trialDecks, type TrialDeck } from "@/lib/trial/decks";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import NotFound from "@/pages/not-found";

/**
 * Deck gratis bawaan (`/coba/:deckSlug`), isinya dari `lib/trial/decks.ts` —
 * deck yang dulu ada di halaman coba. Dibuka dari bagian "Deck gratis" di
 * beranda dan dimainkan penuh tanpa akun, dengan layar main yang sama seperti
 * deck lain (kocok kartu, ketuk, geser). Tidak ada kartu terkunci lagi.
 */
export default function TryDeckPage() {
  const { deckSlug } = useParams();
  const { language } = useI18n();
  const deck = findTrialDeck(deckSlug, language);
  if (!deck) return <NotFound />;
  return <TryDeck key={`${deck.slug}-${language}`} deck={deck} />;
}

function TryDeck({ deck }: { deck: TrialDeck }) {
  const { language } = useI18n();
  const navigate = useNavigate();
  const [round, setRound] = useState(0);
  // Urutan kurasi tetap; sisi kartu berpendapat diundi tiap main.
  const [cards, setCards] = useState(() => assignStances(deck.cards));

  return (
    <LocalPlay
      key={round}
      theme={deck.theme}
      language={language}
      cards={cards}
      play={{ source: "free_deck", deck: deck.slug }}
      onExit={() => navigate("/")}
      renderDone={(results) => (
        <TryDone
          deck={deck}
          results={results}
          onReplay={() => {
            setCards(assignStances(deck.cards));
            setRound((value) => value + 1);
          }}
        />
      )}
    />
  );
}

function TryDone({ deck, results, onReplay }: { deck: TrialDeck; results: Record<string, boolean>; onReplay: () => void }) {
  const { t, language } = useI18n();
  const signedIn = useSignedIn();
  const score = scoreQuiz(deck.cards, results);
  const all = trialDecks(language);
  const next = all[(all.findIndex((item) => item.slug === deck.slug) + 1) % all.length];

  return (
    <div
      style={deckThemeVars(deck.theme)}
      className={cn("flex min-h-dvh items-center justify-center bg-gradient-to-br px-6 py-12", deckThemeStyle(deck.theme).finish)}
    >
      <m.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md space-y-6 text-center">
        <WonFan cards={deck.cards} results={results} theme={deck.theme} fallback={<div className="text-7xl" aria-hidden>{deck.emoji}</div>} />
        <h1 className="text-3xl font-bold">{t.trial.deckDone(deck.name)}</h1>
        {score.total > 0 && <QuizScore {...score} />}
        <p className="leading-relaxed text-muted-foreground">
          {signedIn ? t.trial.doneSignedIn(AI_GENERATION_LIMIT) : t.trial.doneGuest}
        </p>
        <div className="flex flex-col gap-2">
          <Link to={`/coba/${next.slug}`} className={buttonVariants({ size: "lg", className: "w-full rounded-full" })}>
            {t.trial.tryAnother}: {next.emoji} {next.name}
          </Link>
          <Button size="lg" variant="outline" className="w-full rounded-full bg-white" onClick={onReplay}>
            {t.game.playAgain}
          </Button>
          <Link to="/" className="py-2 text-sm font-medium text-muted-foreground hover:text-foreground">
            {t.trial.backHome}
          </Link>
        </div>
        <ShareActions
          text={score.total > 0 ? t.share.resultText(score.correct, score.total, deck.name) : t.share.playedText(deck.name)}
          url={`${window.location.origin}/coba/${deck.slug}`}
          label={score.total > 0 ? t.share.shareResult : t.share.inviteFriends}
          variant="outline"
        />
      </m.div>
    </div>
  );
}
