"use client";

import { useEffect, useState, useTransition } from "react";
import { CheckCircle2, Lock, Save, Send } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Input, Textarea } from "@/components/ui/Input";
import { CloudinaryImageField } from "@/components/ui/CloudinaryImageField";
import { UniverseSeriesFields, type OptionItem } from "@/components/books/UniverseSeriesFields";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { useToast } from "@/components/ui/Toast";
import {
  saveAuthorDraftAction,
  submitAuthorBookForReviewAction,
} from "@/services/author/actions";
import { slugify } from "@/lib/utils/format";
import styles from "./AdminCommon.module.css";

const WIZARD_STEPS = [
  "1. Basic Information",
  "2. Author Assignments",
  "3. Genre & Categories",
  "4. Cover Artwork",
  "5. Character Information",
  "6. Preview Manuscript",
  "7. Full Manuscript",
  "8. Pricing (LKR & USD)",
  "9. Royalty Agreements",
  "10. Final Review & Submit",
] as const;

export interface WizardInitialDraft {
  id?: string;
  title?: string;
  subtitle?: string;
  slug?: string;
  shortDescription?: string;
  fullSynopsis?: string;
  coverImageUrl?: string;
  language?: string;
  isbn?: string;
  edition?: string;
  pageCount?: number;
  universeId?: string;
  seriesId?: string;
  seriesSequence?: number;
  priceLkr?: number;
  priceUsd?: number;
}

export function BookCreationWizard({
  initial,
  universes = [],
  seriesList = [],
}: {
  initial?: WizardInitialDraft;
  universes?: OptionItem[];
  seriesList?: OptionItem[];
}) {
  const { pushToast } = useToast();
  const [step, setStep] = useState(0);
  const [bookId, setBookId] = useState<string | undefined>(initial?.id);
  const [autosaveStatus, setAutosaveStatus] = useState<string>("Ready");
  const [isPending, startTransition] = useTransition();

  const [form, setForm] = useState({
    title: initial?.title ?? "",
    subtitle: initial?.subtitle ?? "",
    slug: initial?.slug ?? "",
    shortDescription: initial?.shortDescription ?? "",
    fullSynopsis: initial?.fullSynopsis ?? "",
    coverImageUrl: initial?.coverImageUrl ?? "",
    language: initial?.language ?? "English",
    isbn: initial?.isbn ?? "",
    edition: initial?.edition ?? "First Digital Edition",
    pageCount: String(initial?.pageCount ?? ""),
    universeId: initial?.universeId ?? "",
    seriesId: initial?.seriesId ?? "",
    seriesSequence: String(initial?.seriesSequence ?? "1"),
    priceLkr: String(initial?.priceLkr ?? "2450.00"),
    priceUsd: String(initial?.priceUsd ?? "8.99"),
    coAuthorsNote: "",
    genresNote: "Fantasy, Zodiac Fiction",
    charactersNote: "",
  });

  // Debounced draft autosave whenever title & slug are valid
  useEffect(() => {
    if (form.title.trim().length < 2 || form.slug.trim().length < 2) return;
    setAutosaveStatus("Unsaved changes...");
    const timer = window.setTimeout(async () => {
      setAutosaveStatus("Autosaving draft...");
      const res = await saveAuthorDraftAction({
        id: bookId,
        title: form.title,
        subtitle: form.subtitle,
        slug: form.slug,
        shortDescription: form.shortDescription,
        fullSynopsis: form.fullSynopsis,
        coverImageUrl: form.coverImageUrl,
        language: form.language,
        isbn: form.isbn,
        edition: form.edition,
        pageCount: form.pageCount ? Number(form.pageCount) : undefined,
        universeId: form.universeId,
        seriesId: form.seriesId,
        seriesSequence: form.seriesSequence ? Number(form.seriesSequence) : 1,
        priceLkr: Number(form.priceLkr || 0),
        priceUsd: Number(form.priceUsd || 0),
      });
      if (res.success) {
        if (res.data?.bookId && !bookId) setBookId(res.data.bookId);
        setAutosaveStatus("Draft autosaved");
      } else {
        setAutosaveStatus("Autosave paused");
      }
    }, 1800);

    return () => window.clearTimeout(timer);
  }, [
    bookId,
    form.title,
    form.subtitle,
    form.slug,
    form.shortDescription,
    form.fullSynopsis,
    form.coverImageUrl,
    form.language,
    form.isbn,
    form.edition,
    form.pageCount,
    form.universeId,
    form.seriesId,
    form.seriesSequence,
    form.priceLkr,
    form.priceUsd,
  ]);

  function handleManualSave() {
    startTransition(async () => {
      const res = await saveAuthorDraftAction({
        id: bookId,
        title: form.title,
        subtitle: form.subtitle,
        slug: form.slug,
        shortDescription: form.shortDescription,
        fullSynopsis: form.fullSynopsis,
        coverImageUrl: form.coverImageUrl,
        language: form.language,
        isbn: form.isbn,
        edition: form.edition,
        pageCount: form.pageCount ? Number(form.pageCount) : undefined,
        universeId: form.universeId,
        seriesId: form.seriesId,
        seriesSequence: form.seriesSequence ? Number(form.seriesSequence) : 1,
        priceLkr: Number(form.priceLkr || 0),
        priceUsd: Number(form.priceUsd || 0),
      });
      if (res.success && res.data?.bookId) setBookId(res.data.bookId);
      pushToast({
        tone: res.success ? "success" : "error",
        title: res.success ? "Draft Saved" : "Save Failed",
        description: res.message,
      });
    });
  }

  function handleSubmitForReview() {
    if (!bookId) {
      pushToast({
        tone: "error",
        title: "Save Draft First",
        description: "Please enter a title and save your draft before submitting for editorial review.",
      });
      return;
    }

    startTransition(async () => {
      const res = await submitAuthorBookForReviewAction(bookId);
      pushToast({
        tone: res.success ? "success" : "error",
        title: res.success ? "Submitted for Review" : "Submission Failed",
        description: res.message,
      });
    });
  }

  return (
    <div className={styles.sectionStack}>
      {/* Stepper Pill Bar */}
      <Card variant="surface" padding="sm">
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
            {WIZARD_STEPS.map((label, idx) => (
              <Button
                key={label}
                size="sm"
                variant={idx === step ? "primary" : "ghost"}
                onClick={() => setStep(idx)}
              >
                {label}
              </Button>
            ))}
          </div>
          <Badge tone="gold">{autosaveStatus}</Badge>
        </div>
      </Card>

      {/* Active Step Panel */}
      <Card variant="surface" padding="lg">
        <h2 className={styles.sectionTitle}>{WIZARD_STEPS[step]}</h2>

        {step === 0 && (
          <div className={styles.formGrid}>
            <Input
              id="wiz-title"
              label="Book Title"
              value={form.title}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  title: e.target.value,
                  slug: bookId ? f.slug : slugify(e.target.value),
                }))
              }
              required
            />
            <Input
              id="wiz-slug"
              label="URL Slug"
              value={form.slug}
              onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
              required
            />
            <Input
              id="wiz-sub"
              label="Subtitle"
              value={form.subtitle}
              onChange={(e) => setForm((f) => ({ ...f, subtitle: e.target.value }))}
            />
            <Input
              id="wiz-edition"
              label="Edition"
              value={form.edition}
              onChange={(e) => setForm((f) => ({ ...f, edition: e.target.value }))}
            />
            <Input
              id="wiz-lang"
              label="Language"
              value={form.language}
              onChange={(e) => setForm((f) => ({ ...f, language: e.target.value }))}
            />
            <Input
              id="wiz-pages"
              type="number"
              label="Estimated Page Count"
              value={form.pageCount}
              onChange={(e) => setForm((f) => ({ ...f, pageCount: e.target.value }))}
            />
            <div className={styles.fullSpan}>
              <Textarea
                id="wiz-short"
                label="Short Description"
                value={form.shortDescription}
                onChange={(e) => setForm((f) => ({ ...f, shortDescription: e.target.value }))}
              />
            </div>
            <div className={styles.fullSpan}>
              <Textarea
                id="wiz-synopsis"
                label="Full Literary Synopsis"
                value={form.fullSynopsis}
                onChange={(e) => setForm((f) => ({ ...f, fullSynopsis: e.target.value }))}
              />
            </div>
          </div>
        )}

        {step === 1 && (
          <div className={styles.sectionStack}>
            <p className={styles.mutedCell}>
              You are automatically assigned as the Primary Author of this draft. To invite
              co-authors or contributors, list their registered Yuverse pen names below so Editorial
              can attach their multi-author contract records.
            </p>
            <Textarea
              id="wiz-coauthors"
              label="Co-Authors / Contributors (Optional)"
              placeholder="e.g., Co-Author Name (40% share)"
              value={form.coAuthorsNote}
              onChange={(e) => setForm((f) => ({ ...f, coAuthorsNote: e.target.value }))}
            />
          </div>
        )}

        {step === 2 && (
          <div className={styles.sectionStack}>
            <UniverseSeriesFields
              initialUniverses={universes}
              initialSeries={seriesList}
              universeId={form.universeId}
              seriesId={form.seriesId}
              seriesSequence={form.seriesSequence}
              onUniverseChange={(id) => setForm((f) => ({ ...f, universeId: id }))}
              onSeriesChange={(id) => setForm((f) => ({ ...f, seriesId: id }))}
              onSequenceChange={(seq) => setForm((f) => ({ ...f, seriesSequence: seq }))}
              idPrefix="wiz-book"
            />
            <Input
              id="wiz-genres"
              label="Target Genres & Notes"
              value={form.genresNote}
              onChange={(e) => setForm((f) => ({ ...f, genresNote: e.target.value }))}
              hint="Editorial links your book to canonical genres during review."
            />
          </div>
        )}

        {step === 3 && (
          <div className={styles.sectionStack}>
            <CloudinaryImageField
              id="wiz-cover"
              name="coverImageUrl"
              label="Book Cover Artwork"
              folder="yuverse/covers"
              aspect="book"
              value={form.coverImageUrl}
              onChange={(url) => setForm((f) => ({ ...f, coverImageUrl: url }))}
            />
          </div>
        )}

        {step === 4 && (
          <div className={styles.sectionStack}>
            <p className={styles.mutedCell}>
              Build rich character dossiers (zodiac signs, elements, powers, spoiler protection)
              linked to your book.
            </p>
            <Button href="/author/characters" variant="outline" size="sm">
              Manage Book Characters
            </Button>
          </div>
        )}

        {step === 5 && (
          <div className={styles.sectionStack}>
            <p className={styles.mutedCell}>
              Upload an independently prepared preview file (strictly capped at 5 chapters) to the
              private <code>book-previews</code> bucket. Publishing Admins approve previews before
              release.
            </p>
            <Button href="/author/manuscripts" variant="outline" size="sm">
              Upload Independent Preview File
            </Button>
          </div>
        )}

        {step === 6 && (
          <div className={styles.sectionStack}>
            <p className={styles.mutedCell}>
              Upload your complete manuscript (PDF, EPUB, or DOCX) to private{" "}
              <code>manuscript-drafts</code> storage. It is strictly isolated from other authors and
              never exposed to public preview endpoints.
            </p>
            <Button href="/author/manuscripts" variant="outline" size="sm">
              Upload Complete Manuscript
            </Button>
          </div>
        )}

        {step === 7 && (
          <div className={styles.formGrid}>
            <Input
              id="wiz-lkr"
              type="number"
              step="0.01"
              label="Proposed Price (LKR)"
              value={form.priceLkr}
              onChange={(e) => setForm((f) => ({ ...f, priceLkr: e.target.value }))}
            />
            <Input
              id="wiz-usd"
              type="number"
              step="0.01"
              label="Proposed Price (USD)"
              value={form.priceUsd}
              onChange={(e) => setForm((f) => ({ ...f, priceUsd: e.target.value }))}
            />
          </div>
        )}

        {step === 8 && (
          <div style={{ display: "flex", gap: "0.85rem", alignItems: "flex-start" }}>
            <Lock size={20} style={{ color: "var(--accent-gold)", flexShrink: 0, marginTop: "3px" }} />
            <div>
              <p style={{ fontWeight: 600 }}>Read-Only Royalty Agreement Policy</p>
              <p className={styles.mutedCell} style={{ marginTop: "0.4rem" }}>
                Royalty splits are configured and activated exclusively by Yuverse Finance
                Administrators after validating that all co-author shares total exactly 100%. Once
                active, your contract terms appear in your <strong>Earnings</strong> and{" "}
                <strong>Statements</strong> tabs.
              </p>
            </div>
          </div>
        )}

        {step === 9 && (
          <div className={styles.sectionStack}>
            <div style={{ display: "flex", gap: "0.75rem", alignItems: "center", color: "var(--accent-gold-light)" }}>
              <CheckCircle2 size={20} />
              <strong>Ready to Submit: {form.title || "Untitled Draft"}</strong>
            </div>
            <p className={styles.mutedCell}>
              Submitting moves your publication from <code>draft</code> to{" "}
              <code>under_review</code>. Only Yuverse Publishing Administrators can approve and
              publish submitted titles.
            </p>
            <div>
              <Button variant="primary" isLoading={isPending} onClick={handleSubmitForReview}>
                <Send size={15} /> Submit Publication for Approval
              </Button>
            </div>
          </div>
        )}

        {/* Footer Controls */}
        <div
          style={{
            marginTop: "2rem",
            paddingTop: "1.25rem",
            borderTop: "1px solid var(--border-subtle)",
            display: "flex",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "0.75rem",
          }}
        >
          <div className={styles.inlineActions}>
            <Button
              variant="outline"
              size="sm"
              disabled={step === 0}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
            >
              Previous Step
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={step === WIZARD_STEPS.length - 1}
              onClick={() => setStep((s) => Math.min(WIZARD_STEPS.length - 1, s + 1))}
            >
              Next Step
            </Button>
          </div>

          <Button variant="outline" size="sm" isLoading={isPending} onClick={handleManualSave}>
            <Save size={14} /> Save Draft Now
          </Button>
        </div>
      </Card>
    </div>
  );
}
