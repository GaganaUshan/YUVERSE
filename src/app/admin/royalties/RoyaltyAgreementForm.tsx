"use client";

import { useActionState } from "react";
import { createRoyaltyAgreementAction } from "@/services/cms/actions";
import { Card } from "@/components/ui/Card";
import { Input, Select } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import styles from "@/components/dashboards/AdminCommon.module.css";

export function RoyaltyAgreementForm({
  books,
  authors,
}: {
  books: Array<{ id: string; label: string }>;
  authors: Array<{ id: string; label: string }>;
}) {
  const [state, formAction, isPending] = useActionState(createRoyaltyAgreementAction, null);

  return (
    <Card variant="surface" padding="md">
      <h2 className={styles.sectionTitle}>New Royalty Agreement</h2>
      <p className={styles.mutedCell} style={{ marginBottom: "1rem" }}>
        Authors cannot modify royalty agreements. Total author pool shares across all co-authors on
        a book must equal 100.00% before activation.
      </p>
      {state?.message && (
        <div className={state.success ? styles.alertSuccess : styles.alertError}>
          {state.message}
        </div>
      )}
      <form action={formAction} className={styles.formGrid}>
        <Select
          id="roy-book"
          name="bookId"
          label="Publication"
          required
          options={[
            { value: "", label: "Select book..." },
            ...books.map((b) => ({ value: b.id, label: b.label })),
          ]}
        />
        <Select
          id="roy-author"
          name="authorId"
          label="Author"
          required
          options={[
            { value: "", label: "Select author..." },
            ...authors.map((a) => ({ value: a.id, label: a.label })),
          ]}
        />
        <Input
          id="roy-ref"
          name="contractReference"
          label="Contract Reference"
          placeholder="YUV-2026-COZ-001"
          required
        />
        <Input
          id="roy-platform"
          name="platformSharePct"
          type="number"
          step="0.01"
          label="Yuverse Platform Share (%)"
          defaultValue="30.00"
          required
        />
        <Input
          id="roy-author-pct"
          name="authorPoolSharePct"
          type="number"
          step="0.01"
          label="Author Share of Author Pool (%)"
          defaultValue="100.00"
          hint="Must total 100% across all authors on this book."
          required
        />
        <div className={styles.fullSpan}>
          <Button type="submit" variant="primary" isLoading={isPending}>
            Create Draft Agreement
          </Button>
        </div>
      </form>
    </Card>
  );
}
