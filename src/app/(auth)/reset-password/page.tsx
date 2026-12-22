"use client";

import { useActionState } from "react";
import { resetPasswordAction } from "@/services/auth/actions";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import styles from "../auth.module.css";

export default function ResetPasswordPage() {
  const [state, formAction, isPending] = useActionState(resetPasswordAction, null);

  return (
    <Card variant="translucent" padding="lg">
      <div className={styles.cardHeader}>
        <p className={styles.eyebrow}>✦ Security Update ✦</p>
        <h1 className={styles.heading}>Choose New Password</h1>
        <p className={styles.subheading}>
          Set a strong password to protect your Yuverse library and account.
        </p>
      </div>

      <form action={formAction} className={styles.form} noValidate>
        {state?.message && (
          <div className={styles.alertError} role="alert">
            {state.message}
          </div>
        )}

        <Input
          id="reset-password"
          name="password"
          type="password"
          label="New Password"
          hint="At least 8 characters with uppercase, lowercase, and a number."
          autoComplete="new-password"
          required
          error={state?.fieldErrors?.password?.[0]}
        />

        <Input
          id="reset-confirm"
          name="confirmPassword"
          type="password"
          label="Confirm New Password"
          autoComplete="new-password"
          required
          error={state?.fieldErrors?.confirmPassword?.[0]}
        />

        <Button type="submit" variant="primary" fullWidth isLoading={isPending}>
          Update Password
        </Button>
      </form>
    </Card>
  );
}
