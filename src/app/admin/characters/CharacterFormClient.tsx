"use client";

import { useActionState, useState } from "react";
import { upsertCharacterAction } from "@/services/cms/actions";
import { Card } from "@/components/ui/Card";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { CloudinaryImageField } from "@/components/ui/CloudinaryImageField";
import { Button } from "@/components/ui/Button";
import { slugify } from "@/lib/utils/format";
import styles from "@/components/dashboards/AdminCommon.module.css";

export function CharacterFormClient({
  books,
  universes,
}: {
  books: Array<{ id: string; label: string }>;
  universes: Array<{ id: string; label: string }>;
}) {
  const [state, formAction, isPending] = useActionState(upsertCharacterAction, null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");

  return (
    <Card variant="surface" padding="md">
      <h2 className={styles.sectionTitle}>Add Encyclopedia Character</h2>
      {state?.message && (
        <div className={state.success ? styles.alertSuccess : styles.alertError}>
          {state.message}
        </div>
      )}
      <form action={formAction} className={styles.formGrid}>
        <Input
          id="char-name"
          name="name"
          label="Character Name"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setSlug(slugify(e.target.value));
          }}
          required
        />
        <Input
          id="char-slug"
          name="slug"
          label="Slug"
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          required
        />
        <Select
          id="char-role"
          name="role"
          label="Character Role"
          options={[
            { value: "main", label: "Main Character" },
            { value: "supporting", label: "Supporting Character" },
            { value: "antagonist", label: "Antagonist" },
            { value: "historical", label: "Historical Character" },
            { value: "mystery", label: "Mystery Character" },
          ]}
        />
        <Select
          id="char-book"
          name="bookId"
          label="Link to Book"
          options={[
            { value: "", label: "Optional book link..." },
            ...books.map((b) => ({ value: b.id, label: b.label })),
          ]}
        />
        <Select
          id="char-universe"
          name="universeId"
          label="Fictional Universe"
          options={[
            { value: "", label: "Optional universe..." },
            ...universes.map((u) => ({ value: u.id, label: u.label })),
          ]}
        />
        <Input id="char-zodiac" name="zodiacSign" label="Zodiac Sign" placeholder="Leo / Scorpio" />
        <Input id="char-element" name="element" label="Element" placeholder="Fire / Water / Air / Earth" />
        <Input id="char-order" name="displayOrder" type="number" label="Display Order" defaultValue="1" />
        <div className={styles.fullSpan}>
          <CloudinaryImageField
            id="char-portrait"
            name="portraitUrl"
            label="Character Portrait"
            folder="yuverse/characters"
            aspect="square"
          />
        </div>
        <div className={styles.fullSpan}>
          <Input id="char-powers" name="powers" label="Powers & Abilities" />
        </div>
        <div className={styles.fullSpan}>
          <Textarea id="char-bio" name="biography" label="Biography" />
        </div>
        <label className={`${styles.checkboxRow} ${styles.fullSpan}`}>
          <input type="checkbox" name="isSpoiler" />
          <span>Mark profile with spoiler protection</span>
        </label>
        <div className={styles.fullSpan}>
          <Button type="submit" variant="primary" isLoading={isPending}>
            Save Character
          </Button>
        </div>
      </form>
    </Card>
  );
}
