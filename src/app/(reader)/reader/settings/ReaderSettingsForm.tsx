"use client";

import { useActionState } from "react";
import { updateReaderSettingsAction } from "@/services/reader/actions";
import { Card } from "@/components/ui/Card";
import { Input, Select } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import type { ReaderTheme } from "@/types/domain";
import styles from "@/components/dashboards/AdminCommon.module.css";

export function ReaderSettingsForm({
  defaultTheme,
  defaultFontSize,
}: {
  defaultTheme: ReaderTheme;
  defaultFontSize: number;
}) {
  const [state, formAction, isPending] = useActionState(updateReaderSettingsAction, null);

  return (
    <Card variant="surface" padding="lg">
      {state?.message && (
        <div className={state.success ? styles.alertSuccess : styles.alertError}>
          {state.message}
        </div>
      )}
      <form action={formAction} className={styles.formGrid}>
        <Select
          id="set-theme"
          name="readerTheme"
          label="Default Reading Theme"
          defaultValue={defaultTheme}
          options={[
            { value: "midnight", label: "Yuverse Midnight Purple" },
            { value: "dark", label: "Classic Dark" },
            { value: "light", label: "Warm Paper Light" },
          ]}
        />
        <Input
          id="set-font"
          name="readerFontSize"
          type="number"
          min={14}
          max={28}
          label="Default Font Size (px)"
          defaultValue={String(defaultFontSize)}
          required
        />
        <div className={styles.fullSpan} style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
          <Button type="submit" variant="primary" isLoading={isPending}>
            Save Reading Defaults
          </Button>
          <Button href="/forgot-password" variant="outline">
            Reset Account Password
          </Button>
        </div>
      </form>
    </Card>
  );
}
