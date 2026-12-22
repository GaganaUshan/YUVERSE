"use client";

import { useActionState, useState } from "react";
import { upsertSeriesAction } from "@/services/cms/actions";
import { Card } from "@/components/ui/Card";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { slugify } from "@/lib/utils/format";
import styles from "@/components/dashboards/AdminCommon.module.css";

export function SeriesFormClient({ universes }: { universes: Array<{ id: string; label: string }> }) {
  const [state, formAction, isPending] = useActionState(upsertSeriesAction, null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");

  return (
    <Card variant="surface" padding="md">
      <h2 className={styles.sectionTitle}>Create Book Series</h2>
      {state?.message && (
        <div className={state.success ? styles.alertSuccess : styles.alertError}>
          {state.message}
        </div>
      )}
      <form action={formAction} className={styles.formGrid}>
        <Input
          id="series-name"
          name="name"
          label="Series Name"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setSlug(slugify(e.target.value));
          }}
          required
        />
        <Input
          id="series-slug"
          name="slug"
          label="Slug"
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          required
        />
        <div className={styles.fullSpan}>
          <Select
            id="series-universe"
            name="universeId"
            label="Fictional Universe"
            options={[
              { value: "", label: "Standalone Series" },
              ...universes.map((u) => ({ value: u.id, label: u.label })),
            ]}
          />
        </div>
        <div className={styles.fullSpan}>
          <Textarea id="series-desc" name="description" label="Description" />
        </div>
        <label className={`${styles.checkboxRow} ${styles.fullSpan}`}>
          <input type="checkbox" name="isFeatured" />
          <span>Featured Series</span>
        </label>
        <div className={styles.fullSpan}>
          <Button type="submit" variant="primary" isLoading={isPending}>
            Save Series
          </Button>
        </div>
      </form>
    </Card>
  );
}
