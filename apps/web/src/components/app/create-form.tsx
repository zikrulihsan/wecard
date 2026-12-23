import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { createClient } from "@/lib/supabase/client";
import { Sparkles, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { invalidateAiAccess } from "@/lib/ai/access-client";
import { NoAnswerError, NotSignedInError, postAi, waitForResult, type AiErrorBody } from "@/lib/ai/ai-request";
import { DECK_MODES, type DeckMode } from "@flipcard/types";
import { stopwatch, track } from "@/lib/analytics";
import { DECK_MODE_META } from "@/lib/deck-mode";
import { cn } from "@/lib/utils";
import {
  MAX_CARDS_PER_SECTION,
  MAX_SECTIONS,
  MIN_CARDS_PER_SECTION,
  MIN_SECTIONS,
  audiencesForMode,
  isKnowledgeMix,
} from "@/lib/ai/deck-schema";
import { LANGUAGES, isLanguage, useI18n, type Language } from "@/lib/i18n";
import type { Messages } from "@/lib/i18n/messages/id";

type ErrorCode = keyof Messages["create"]["errors"];

/**
 * Pesan error server dalam bahasa aplikasi. Server tetap mengirim pesan
 * aslinya (bahasa Indonesia) — dipakai kalau kodenya belum dikenal versi ini.
 */
function errorMessage(
  t: Messages["create"],
  data: AiErrorBody
): string | undefined {
  const code = data.code as ErrorCode | undefined;
  if (code === "daily_limit") return t.errors.daily_limit(data.limit ?? null);
  if (code && code in t.errors) {
    const message = t.errors[code];
    if (typeof message === "string") return message;
  }
  return data.error;
}

/** Isi kartu (`cardMix` di API) untuk tiap jenis deck. */
function cardMixFor(mode: DeckMode, withChallenges: boolean) {
  switch (mode) {
    case "ngobrol": return withChallenges ? "campuran" : "talk";
    case "tantangan": return "action";
    case "kuis": return "kuis";
    case "mendengar": return "mendengar";
    case "berpendapat": return "berpendapat";
  }
}

/** Draf yang kartunya sudah masuk — barisnya sendiri ditulis lebih dulu. */
async function findOpenDraft(): Promise<string | null> {
  const supabase = createClient();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return null;
  const { data, error } = await supabase
    .from("categories")
    .select("id, sections!inner(cards!inner(id))")
    .eq("created_by", session.user.id)
    .eq("status", "draft")
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data?.id ?? null;
}

interface CreateFormProps {
  /** Saldo kredit akun ini; null berarti tanpa batas. */
  balance: number | null;
}

export function CreateForm({ balance }: CreateFormProps) {
  const { t: messages, language: appLanguage } = useI18n();
  const t = messages.create;
  const navigate = useNavigate();
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** Jawaban server hilang di jalan; sedang mengecek apakah drafnya tetap jadi. */
  const [isRecovering, setIsRecovering] = useState(false);

  const [audience, setAudience] = useState<string>("pasangan");
  const [tone, setTone] = useState<string>("santai");
  const [depth, setDepth] = useState<string>("sedang");
  // Bawaannya ikut bahasa aplikasi, tapi bisa dipilih terpisah — orang
  // Indonesia bisa saja ingin deck kuis bahasa Inggris untuk belajar.
  const [language, setLanguage] = useState<Language>(appLanguage);
  const [deckName, setDeckName] = useState("");
  const [sectionCount, setSectionCount] = useState(3);
  const [cardsPerSection, setCardsPerSection] = useState(10);
  const [mode, setMode] = useState<DeckMode>("ngobrol");
  const [withChallenges, setWithChallenges] = useState(true);
  const cardMix = cardMixFor(mode, withChallenges);
  const audiences = audiencesForMode(mode).map((value) => ({
    value,
    label:
      t.audienceModeLabels[value]?.[mode] ??
      t.audiences.find((option) => option.value === value)?.label ??
      value,
  }));

  function chooseMode(next: DeckMode) {
    setMode(next);
    // Pemain yang tidak cocok dengan jenis baru (misal pasangan di kuis)
    // diganti pilihan pertama jenis itu.
    const options = audiencesForMode(next);
    if (!options.includes(audience)) setAudience(options[0]);
  }
  const [includeSpecial, setIncludeSpecial] = useState(false);
  const [topic, setTopic] = useState("");
  const [context, setContext] = useState("");
  const [avoid, setAvoid] = useState("");

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setIsGenerating(true);
    setError(null);
    // Hanya pilihan umum; topik, nama deck, dan konteks tidak ikut.
    const stats = { deck_mode: mode, audience, deck_language: language, card_count: sectionCount * cardsPerSection };
    const seconds = stopwatch();
    const trackResult = (event: string, errorCode?: string) =>
      track(event, { ...stats, error_code: errorCode, duration_s: seconds() });
    track("generate_deck_start", stats);

    try {
      const result = await postAi<{ categoryId: string }>("/api/decks/generate", {
        audience,
        tone,
        depth,
        language,
        deckName: deckName.trim() || undefined,
        sectionCount,
        cardsPerSection,
        cardMix,
        // Kartu special dan topik hanya berlaku di jenis deck masing-masing.
        includeSpecial: knowledge || opinion ? false : includeSpecial,
        topic: withTopic ? topic.trim() || undefined : undefined,
        context: context.trim() || undefined,
        avoid: avoid.trim() || undefined,
      });

      if (!result.ok) {
        const { data, status } = result;
        if (status === 409 && data.code === "draft_open" && data.draftId) {
          openDraft(data.draftId);
          return;
        }
        trackResult("generate_deck_error", data.code ?? `http_${status}`);
        // `hint`/`detail` hanya dikirim server yang dijalankan lokal.
        setError(
          [errorMessage(t, data), data.hint, data.detail]
            .filter(Boolean)
            .join(" — ") || t.form.genericError
        );
        return;
      }

      trackResult("generate_deck_success");
      openDraft(result.data.categoryId);
    } catch (cause) {
      console.error("[create] generate gagal", cause);
      if (cause instanceof NotSignedInError) {
        trackResult("generate_deck_error", "unauthenticated");
        setError(t.errors.unauthenticated);
        return;
      }
      if (cause instanceof NoAnswerError) {
        setIsRecovering(true);
        const draftId = await waitForResult(cause, findOpenDraft);
        if (draftId) {
          trackResult("generate_deck_success");
          openDraft(draftId);
          return;
        }
      }
      trackResult("generate_deck_error", "connection");
      setError(t.form.connectionError);
    } finally {
      setIsGenerating(false);
      setIsRecovering(false);
    }
  }

  function openDraft(draftId: string) {
    // Ada draf terbuka sekarang; beranda & nav ikut diperbarui.
    invalidateAiAccess();
    navigate(`/create/${draftId}`);
  }

  const totalCards = sectionCount * cardsPerSection;
  const placeholders = t.placeholders[audience] ?? t.placeholders.pasangan;
  const knowledge = isKnowledgeMix(cardMix);
  const listening = cardMix === "mendengar";
  const opinion = cardMix === "berpendapat";
  // Kolom topik dipakai deck kuis/mendengar dan deck berpendapat.
  const withTopic = knowledge || opinion;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <fieldset className="space-y-1.5" disabled={isGenerating}>
        <legend className="mb-1.5 text-sm font-medium">{t.form.modeLegend}</legend>
        <div role="radiogroup" aria-label={t.form.modeGroup} className="grid grid-cols-2 gap-2">
          {DECK_MODES.map((value) => {
            const meta = DECK_MODE_META[value];
            const selected = mode === value;
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => chooseMode(value)}
                className={cn(
                  "rounded-xl border p-3 text-left transition-colors disabled:opacity-50",
                  selected
                    ? "border-primary bg-primary/5 ring-1 ring-primary"
                    : "border-neutral-200 hover:bg-neutral-50",
                )}
              >
                <span className="block text-sm font-medium">{meta.emoji} {messages.modes[value].label}</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">{messages.modes[value].hint}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      {mode === "ngobrol" && (
        <Label className="items-start gap-3 -mt-2">
          <Checkbox
            checked={withChallenges}
            onCheckedChange={(checked) => setWithChallenges(checked === true)}
            disabled={isGenerating}
          />
          <span className="font-normal">
            {t.form.withChallenges}
          </span>
        </Label>
      )}

      {withTopic && (
        <Field
          label={opinion ? t.form.opinionTopic : listening ? t.form.storyTheme : t.form.topic}
          hint={opinion ? t.form.opinionTopicHint : listening ? t.form.storyHint : t.form.topicHint}
        >
          <Input
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            maxLength={120}
            placeholder={
              opinion
                ? t.form.opinionTopicPlaceholder
                : listening
                  ? t.form.storyPlaceholder
                  : t.form.topicPlaceholder
            }
            disabled={isGenerating}
          />
        </Field>
      )}

      <Field
        label={knowledge ? t.form.audienceKnowledge : t.form.audience}
        hint={knowledge ? t.form.audienceKnowledgeHint : t.form.audienceHint}
      >
        <Select
          value={audience}
          onChange={(e) => setAudience(e.target.value)}
          disabled={isGenerating}
        >
          {audiences.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      </Field>

      <Field label={t.form.cardLanguage} hint={t.form.cardLanguageHint}>
        <Select
          value={language}
          onChange={(e) => {
            if (isLanguage(e.target.value)) setLanguage(e.target.value);
          }}
          disabled={isGenerating}
        >
          {LANGUAGES.map((option) => (
            <option key={option} value={option}>
              {t.languages[option]}
            </option>
          ))}
        </Select>
      </Field>

      {!knowledge && (
        <Field label={t.form.tone}>
          <Select
            value={tone}
            onChange={(e) => setTone(e.target.value)}
            disabled={isGenerating}
          >
            {t.tones.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </Field>
      )}

      <Field
        label={knowledge ? t.form.difficulty : t.form.depth}
        hint={knowledge ? t.form.difficultyHint : t.form.depthHint}
      >
        <Select
          value={depth}
          onChange={(e) => setDepth(e.target.value)}
          disabled={isGenerating}
        >
          {t.depths.map((option) => (
            <option key={option.value} value={option.value}>
              {knowledge ? t.knowledgeDepths[option.value] : option.label}
            </option>
          ))}
        </Select>
      </Field>

      <div className="grid grid-cols-2 gap-4">
        <Field label={t.form.sectionCount}>
          <Input
            type="number"
            min={MIN_SECTIONS}
            max={MAX_SECTIONS}
            value={sectionCount}
            onChange={(e) => setSectionCount(Number(e.target.value))}
            disabled={isGenerating}
          />
        </Field>
        <Field label={t.form.cardsPerSection}>
          <Input
            type="number"
            min={MIN_CARDS_PER_SECTION}
            max={MAX_CARDS_PER_SECTION}
            value={cardsPerSection}
            onChange={(e) => setCardsPerSection(Number(e.target.value))}
            disabled={isGenerating}
          />
        </Field>
      </div>

      <p className="text-sm text-muted-foreground -mt-3">
        {t.form.total(totalCards)}
      </p>

      {!knowledge && !opinion && (
        <div className="space-y-3">
          <Label className="items-start gap-3">
            <Checkbox
              checked={includeSpecial}
              onCheckedChange={(checked) => setIncludeSpecial(checked === true)}
              disabled={isGenerating}
            />
            <span className="font-normal">
              {t.form.specialLead} <strong>{t.form.specialStrong}</strong>{" "}
              {t.form.specialRest}
            </span>
          </Label>
        </div>
      )}

      <Field label={t.form.deckName} hint={t.form.deckNameHint}>
        <Input
          value={deckName}
          onChange={(e) => setDeckName(e.target.value)}
          maxLength={60}
          placeholder={placeholders.deckName}
          disabled={isGenerating}
        />
      </Field>

      <Field label={t.form.context} hint={t.form.contextHint}>
        <Textarea
          value={context}
          onChange={(e) => setContext(e.target.value)}
          maxLength={500}
          rows={3}
          placeholder={placeholders.context}
          disabled={isGenerating}
        />
      </Field>

      <Field label={t.form.avoid}>
        <Textarea
          value={avoid}
          onChange={(e) => setAvoid(e.target.value)}
          maxLength={300}
          rows={2}
          placeholder={placeholders.avoid}
          disabled={isGenerating}
        />
      </Field>

      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}

      {/* Saldo ditaruh tepat di atas tombol — di sinilah keputusan
          "generate sekarang atau nanti" benar-benar diambil. */}
      <p className="text-sm text-muted-foreground text-center">
        {balance === null ? t.form.balanceUnlimited : (
          <>
            <strong>{t.form.balance(balance)}</strong> {t.form.balanceHint}
          </>
        )}
      </p>

      <Button
        type="submit"
        size="lg"
        className="w-full"
        disabled={isGenerating}
      >
        {isGenerating ? (
          <>
            <Loader2 className="size-4 animate-spin" />
            {t.form.generating}
          </>
        ) : (
          <>
            <Sparkles className="size-4" />
            {t.form.generate}
          </>
        )}
      </Button>

      {isGenerating && (
        <p className="text-sm text-muted-foreground text-center">
          {isRecovering ? t.form.recovering : t.form.waitHint}
        </p>
      )}
    </form>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
