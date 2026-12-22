"use client";

import { useActionState } from "react";
import { updateAuthorProfileAction } from "@/services/author/actions";
import { Card } from "@/components/ui/Card";
import { Input, Textarea } from "@/components/ui/Input";
import { CloudinaryImageField } from "@/components/ui/CloudinaryImageField";
import { Button } from "@/components/ui/Button";
import styles from "@/components/dashboards/AdminCommon.module.css";

export function AuthorProfileForm({
  defaults,
}: {
  defaults: {
    penName: string;
    shortBio: string;
    fullBio: string;
    portraitUrl: string;
    country: string;
    websiteUrl: string;
  };
}) {
  const [state, formAction, isPending] = useActionState(updateAuthorProfileAction, null);

  return (
    <Card variant="surface" padding="lg">
      {state?.message && (
        <div className={state.success ? styles.alertSuccess : styles.alertError}>
          {state.message}
        </div>
      )}
      <form action={formAction} className={styles.formGrid}>
        <Input id="ap-pen" name="penName" label="Pen Name" defaultValue={defaults.penName} required />
        <Input id="ap-country" name="country" label="Country" defaultValue={defaults.country} />
        <Input id="ap-web" name="websiteUrl" label="Website URL" defaultValue={defaults.websiteUrl} />
        <div className={styles.fullSpan}>
          <CloudinaryImageField
            id="ap-portrait"
            name="portraitUrl"
            label="Author Portrait"
            folder="yuverse/authors"
            aspect="square"
            defaultValue={defaults.portraitUrl}
          />
        </div>
        <div className={styles.fullSpan}>
          <Textarea id="ap-short" name="shortBio" label="Short Bio" defaultValue={defaults.shortBio} />
        </div>
        <div className={styles.fullSpan}>
          <Textarea id="ap-full" name="fullBio" label="Full Biography" defaultValue={defaults.fullBio} />
        </div>
        <div className={styles.fullSpan}>
          <Button type="submit" variant="primary" isLoading={isPending}>
            Save Author Profile
          </Button>
        </div>
      </form>
    </Card>
  );
}
