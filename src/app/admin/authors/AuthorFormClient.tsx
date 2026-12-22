"use client";

import { useActionState, useState } from "react";
import { upsertAuthorAction } from "@/services/cms/actions";
import { Card } from "@/components/ui/Card";
import { Input, Textarea } from "@/components/ui/Input";
import { CloudinaryImageField } from "@/components/ui/CloudinaryImageField";
import { Button } from "@/components/ui/Button";
import { slugify } from "@/lib/utils/format";
import styles from "@/components/dashboards/AdminCommon.module.css";

export function AuthorFormClient() {
  const [state, formAction, isPending] = useActionState(upsertAuthorAction, null);
  const [penName, setPenName] = useState("");
  const [slug, setSlug] = useState("");

  return (
    <Card variant="surface" padding="md">
      <h2 className={styles.sectionTitle}>Add Author Profile</h2>
      {state?.message && (
        <div className={state.success ? styles.alertSuccess : styles.alertError}>
          {state.message}
        </div>
      )}
      <form action={formAction} className={styles.formGrid}>
        <Input
          id="author-name"
          name="penName"
          label="Pen Name"
          value={penName}
          onChange={(e) => {
            setPenName(e.target.value);
            setSlug(slugify(e.target.value));
          }}
          required
          error={state?.fieldErrors?.penName?.[0]}
        />
        <Input
          id="author-slug"
          name="slug"
          label="Profile Slug"
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          required
          error={state?.fieldErrors?.slug?.[0]}
        />
        <Input id="author-country" name="country" label="Country" placeholder="Sri Lanka" />
        <div className={styles.fullSpan}>
          <CloudinaryImageField
            id="author-portrait"
            name="portraitUrl"
            label="Author Portrait"
            folder="yuverse/authors"
            aspect="square"
          />
        </div>
        <div className={styles.fullSpan}>
          <Textarea id="author-short-bio" name="shortBio" label="Short Bio" />
        </div>
        <div className={styles.fullSpan}>
          <Textarea id="author-full-bio" name="fullBio" label="Full Biography" />
        </div>
        <label className={styles.checkboxRow}>
          <input type="checkbox" name="isVerified" defaultChecked />
          <span>Verified Author</span>
        </label>
        <label className={styles.checkboxRow}>
          <input type="checkbox" name="isFeatured" />
          <span>Featured on Homepage</span>
        </label>
        <div className={styles.fullSpan}>
          <Button type="submit" variant="primary" isLoading={isPending}>
            Save Author
          </Button>
        </div>
      </form>
    </Card>
  );
}
