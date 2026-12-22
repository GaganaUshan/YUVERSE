"use client";

import { useActionState, useState } from "react";
import { upsertUniverseAction } from "@/services/cms/actions";
import { Card } from "@/components/ui/Card";
import { Input, Textarea } from "@/components/ui/Input";
import { CloudinaryImageField } from "@/components/ui/CloudinaryImageField";
import { Button } from "@/components/ui/Button";
import { slugify } from "@/lib/utils/format";
import styles from "@/components/dashboards/AdminCommon.module.css";

export function UniverseFormClient() {
  const [state, formAction, isPending] = useActionState(upsertUniverseAction, null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");

  return (
    <Card variant="surface" padding="md">
      <h2 className={styles.sectionTitle}>Create Fictional Universe</h2>
      {state?.message && (
        <div className={state.success ? styles.alertSuccess : styles.alertError}>
          {state.message}
        </div>
      )}
      <form action={formAction} className={styles.formGrid}>
        <Input
          id="uni-name"
          name="name"
          label="Universe Name"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setSlug(slugify(e.target.value));
          }}
          required
        />
        <Input
          id="uni-slug"
          name="slug"
          label="Slug"
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          required
        />
        <div className={styles.fullSpan}>
          <Input id="uni-tagline" name="tagline" label="Tagline" placeholder="Twelve Houses. Four Elements." />
        </div>
        <div className={styles.fullSpan}>
          <CloudinaryImageField
            id="uni-banner"
            name="bannerUrl"
            label="Universe Banner Artwork"
            folder="yuverse/banners"
            aspect="banner"
          />
        </div>
        <div className={styles.fullSpan}>
          <Textarea id="uni-desc" name="description" label="Lore & Description" />
        </div>
        <label className={`${styles.checkboxRow} ${styles.fullSpan}`}>
          <input type="checkbox" name="isFeatured" />
          <span>Feature Universe on Homepage</span>
        </label>
        <div className={styles.fullSpan}>
          <Button type="submit" variant="primary" isLoading={isPending}>
            Save Universe
          </Button>
        </div>
      </form>
    </Card>
  );
}
