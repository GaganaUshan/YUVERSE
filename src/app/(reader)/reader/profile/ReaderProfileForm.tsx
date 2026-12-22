"use client";

import { useActionState } from "react";
import { updateReaderProfileAction } from "@/services/reader/actions";
import { Card } from "@/components/ui/Card";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import styles from "@/components/dashboards/AdminCommon.module.css";

export function ReaderProfileForm({
  defaultFullName,
  defaultDisplayName,
  defaultCurrency,
}: {
  defaultFullName: string;
  defaultDisplayName: string;
  defaultCurrency: "LKR" | "USD";
}) {
  const [state, formAction, isPending] = useActionState(updateReaderProfileAction, null);

  return (
    <Card variant="surface" padding="lg">
      {state?.message && (
        <div className={state.success ? styles.alertSuccess : styles.alertError}>
          {state.message}
        </div>
      )}
      <form action={formAction} className={styles.formGrid}>
        <Input
          id="prof-name"
          name="fullName"
          label="Full Name"
          defaultValue={defaultFullName}
          required
          error={state?.fieldErrors?.fullName?.[0]}
        />
        <Input
          id="prof-display"
          name="displayName"
          label="Display Name (Shown on Reviews)"
          defaultValue={defaultDisplayName}
          required
          error={state?.fieldErrors?.displayName?.[0]}
        />
        <div className={styles.fullSpan}>
          <Select
            id="prof-currency"
            name="preferredCurrency"
            label="Preferred Bookstore Currency"
            defaultValue={defaultCurrency}
            options={[
              { value: "LKR", label: "Sri Lankan Rupee (LKR)" },
              { value: "USD", label: "US Dollar (USD)" },
            ]}
          />
        </div>
        <div className={styles.fullSpan}>
          <Textarea id="prof-bio" name="bio" label="Reader Bio (Optional)" />
        </div>
        <div className={styles.fullSpan}>
          <Button type="submit" variant="primary" isLoading={isPending}>
            Save Profile
          </Button>
        </div>
      </form>
    </Card>
  );
}
