"use client";

import { useState, useTransition } from "react";
import { Plus, X } from "lucide-react";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { quickCreateSeriesAction, quickCreateUniverseAction } from "@/services/cms/actions";
import { slugify } from "@/lib/utils/format";
import styles from "@/components/dashboards/AdminCommon.module.css";

export interface OptionItem {
  id: string;
  label: string;
}

interface UniverseSeriesFieldsProps {
  initialUniverses: OptionItem[];
  initialSeries: OptionItem[];
  universeId: string;
  seriesId: string;
  seriesSequence: string;
  onUniverseChange: (id: string) => void;
  onSeriesChange: (id: string) => void;
  onSequenceChange: (seq: string) => void;
  /** Optional prefix for element IDs so Admin and Author forms never collide */
  idPrefix?: string;
}

/**
 * Reusable Universe & Book Series selectors with inline "+ New Universe"
 * and "+ New Series" drawers so Admins & Authors can create them right
 * inside the book upload form without leaving the page.
 */
export function UniverseSeriesFields({
  initialUniverses,
  initialSeries,
  universeId,
  seriesId,
  seriesSequence,
  onUniverseChange,
  onSeriesChange,
  onSequenceChange,
  idPrefix = "book",
}: UniverseSeriesFieldsProps) {
  const { pushToast } = useToast();
  const [universes, setUniverses] = useState<OptionItem[]>(initialUniverses);
  const [seriesList, setSeriesList] = useState<OptionItem[]>(initialSeries);

  const [showNewUniverse, setShowNewUniverse] = useState(false);
  const [showNewSeries, setShowNewSeries] = useState(false);
  const [isCreating, startCreate] = useTransition();

  // Inline New Universe state
  const [uniName, setUniName] = useState("");
  const [uniSlug, setUniSlug] = useState("");
  const [uniTagline, setUniTagline] = useState("");
  const [uniDesc, setUniDesc] = useState("");

  // Inline New Series state
  const [serName, setSerName] = useState("");
  const [serSlug, setSerSlug] = useState("");
  const [serUniverseId, setSerUniverseId] = useState(universeId);
  const [serDesc, setSerDesc] = useState("");

  function handleCreateUniverse() {
    if (!uniName.trim() || !uniSlug.trim()) {
      pushToast({ tone: "error", title: "Missing Fields", description: "Enter a universe name and slug." });
      return;
    }

    startCreate(async () => {
      const res = await quickCreateUniverseAction({
        name: uniName,
        slug: uniSlug,
        tagline: uniTagline,
        description: uniDesc,
      });
      pushToast({
        tone: res.success ? "success" : "error",
        title: res.success ? "Universe Created" : "Could Not Create Universe",
        description: res.message,
      });
      if (res.success && res.data) {
        const created = res.data;
        setUniverses((prev) => [...prev, created]);
        onUniverseChange(created.id);
        setSerUniverseId(created.id);
        setUniName("");
        setUniSlug("");
        setUniTagline("");
        setUniDesc("");
        setShowNewUniverse(false);
      }
    });
  }

  function handleCreateSeries() {
    if (!serName.trim() || !serSlug.trim()) {
      pushToast({ tone: "error", title: "Missing Fields", description: "Enter a series name and slug." });
      return;
    }

    startCreate(async () => {
      const res = await quickCreateSeriesAction({
        name: serName,
        slug: serSlug,
        universeId: serUniverseId || universeId,
        description: serDesc,
      });
      pushToast({
        tone: res.success ? "success" : "error",
        title: res.success ? "Book Series Created" : "Could Not Create Series",
        description: res.message,
      });
      if (res.success && res.data) {
        const created = res.data;
        setSeriesList((prev) => [...prev, created]);
        onSeriesChange(created.id);
        setSerName("");
        setSerSlug("");
        setSerDesc("");
        setShowNewSeries(false);
      }
    });
  }

  return (
    <div className={styles.fullSpan} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <div className={styles.formGrid}>
        {/* Universe Select + Inline "+ New Universe" Button */}
        <div style={{ display: "flex", alignItems: "flex-end", gap: "0.5rem" }}>
          <div style={{ flex: 1 }}>
            <Select
              id={`${idPrefix}-universe`}
              name="universeId"
              label="Fictional Universe"
              value={universeId}
              onChange={(e) => {
                onUniverseChange(e.target.value);
                setSerUniverseId(e.target.value);
              }}
              options={[
                { value: "", label: "Standalone / None" },
                ...universes.map((u) => ({ value: u.id, label: u.label })),
              ]}
            />
          </div>
          <Button
            type="button"
            size="sm"
            variant={showNewUniverse ? "secondary" : "outline"}
            onClick={() => {
              setShowNewUniverse((v) => !v);
              setShowNewSeries(false);
            }}
            style={{ height: 42 }}
          >
            {showNewUniverse ? <X size={14} /> : <Plus size={14} />}
            {showNewUniverse ? "Close" : "New Universe"}
          </Button>
        </div>

        {/* Series Select + Inline "+ New Series" Button */}
        <div style={{ display: "flex", alignItems: "flex-end", gap: "0.5rem" }}>
          <div style={{ flex: 1 }}>
            <Select
              id={`${idPrefix}-series`}
              name="seriesId"
              label="Book Series"
              value={seriesId}
              onChange={(e) => onSeriesChange(e.target.value)}
              options={[
                { value: "", label: "Standalone / Not in a Series" },
                ...seriesList.map((s) => ({ value: s.id, label: s.label })),
              ]}
            />
          </div>
          <Button
            type="button"
            size="sm"
            variant={showNewSeries ? "secondary" : "outline"}
            onClick={() => {
              setSerUniverseId(universeId);
              setShowNewSeries((v) => !v);
              setShowNewUniverse(false);
            }}
            style={{ height: 42 }}
          >
            {showNewSeries ? <X size={14} /> : <Plus size={14} />}
            {showNewSeries ? "Close" : "New Series"}
          </Button>
        </div>

        <Input
          id={`${idPrefix}-series-seq`}
          name="seriesSequence"
          type="number"
          step="0.5"
          min="0.5"
          label="Series Book Number"
          placeholder="1"
          value={seriesSequence}
          onChange={(e) => onSequenceChange(e.target.value)}
        />
      </div>

      {/* Inline Populated Form: Create New Universe */}
      {showNewUniverse && (
        <div
          style={{
            padding: "1.1rem",
            borderRadius: 12,
            border: "1px solid var(--accent-gold-border)",
            background: "var(--bg-secondary)",
          }}
        >
          <p
            style={{
              fontSize: "0.74rem",
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              color: "var(--accent-gold)",
              marginBottom: "0.75rem",
              fontWeight: 600,
            }}
          >
            ✦ Create New Fictional Universe
          </p>
          <div className={styles.formGrid}>
            <Input
              id={`${idPrefix}-new-uni-name`}
              label="Universe Name"
              placeholder="Celestial Universe"
              value={uniName}
              onChange={(e) => {
                setUniName(e.target.value);
                setUniSlug(slugify(e.target.value));
              }}
            />
            <Input
              id={`${idPrefix}-new-uni-slug`}
              label="Slug"
              placeholder="celestial-universe"
              value={uniSlug}
              onChange={(e) => setUniSlug(e.target.value)}
            />
            <div className={styles.fullSpan}>
              <Input
                id={`${idPrefix}-new-uni-tagline`}
                label="Tagline (Optional)"
                placeholder="Twelve Houses. Four Elements."
                value={uniTagline}
                onChange={(e) => setUniTagline(e.target.value)}
              />
            </div>
            <div className={styles.fullSpan}>
              <Textarea
                id={`${idPrefix}-new-uni-desc`}
                label="Lore & Description (Optional)"
                value={uniDesc}
                onChange={(e) => setUniDesc(e.target.value)}
              />
            </div>
            <div className={`${styles.inlineActions} ${styles.fullSpan}`}>
              <Button
                type="button"
                variant="primary"
                size="sm"
                isLoading={isCreating}
                onClick={handleCreateUniverse}
              >
                Create &amp; Select Universe
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowNewUniverse(false)}
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Inline Populated Form: Create New Book Series */}
      {showNewSeries && (
        <div
          style={{
            padding: "1.1rem",
            borderRadius: 12,
            border: "1px solid var(--accent-gold-border)",
            background: "var(--bg-secondary)",
          }}
        >
          <p
            style={{
              fontSize: "0.74rem",
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              color: "var(--accent-gold)",
              marginBottom: "0.75rem",
              fontWeight: 600,
            }}
          >
            ✦ Create New Book Series
          </p>
          <div className={styles.formGrid}>
            <Input
              id={`${idPrefix}-new-ser-name`}
              label="Series Name"
              placeholder="The College of Zodiac"
              value={serName}
              onChange={(e) => {
                setSerName(e.target.value);
                setSerSlug(slugify(e.target.value));
              }}
            />
            <Input
              id={`${idPrefix}-new-ser-slug`}
              label="Slug"
              placeholder="the-college-of-zodiac"
              value={serSlug}
              onChange={(e) => setSerSlug(e.target.value)}
            />
            <div className={styles.fullSpan}>
              <Select
                id={`${idPrefix}-new-ser-uni`}
                label="Parent Fictional Universe"
                value={serUniverseId}
                onChange={(e) => setSerUniverseId(e.target.value)}
                options={[
                  { value: "", label: "Standalone Series" },
                  ...universes.map((u) => ({ value: u.id, label: u.label })),
                ]}
              />
            </div>
            <div className={styles.fullSpan}>
              <Textarea
                id={`${idPrefix}-new-ser-desc`}
                label="Series Description (Optional)"
                value={serDesc}
                onChange={(e) => setSerDesc(e.target.value)}
              />
            </div>
            <div className={`${styles.inlineActions} ${styles.fullSpan}`}>
              <Button
                type="button"
                variant="primary"
                size="sm"
                isLoading={isCreating}
                onClick={handleCreateSeries}
              >
                Create &amp; Select Series
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowNewSeries(false)}
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
