"use client";

import { useActionState } from "react";
import Link from "next/link";
import { forgotPasswordAction } from "@/services/auth/actions";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import styles from "../auth.module.css";

export default function ForgotPasswordPage() {
  const [state, formAction, isPending] = useActionState(forgotPasswordAction, null);

  return (
    <Card variant="translucent" padding="lg">
      <div className={styles.cardHeader}>
        <p className={styles.eyebrow}>✦ Account Recovery ✦</p>
        <h1 className={styles.heading}>Reset Password</h1>
        <p className={styles.subheading}>
          Enter your registered email address and we will send a secure recovery link.
        </p>
      </div>

      <form action={formAction} className={styles.form} noValidate>
        {state?.message && (
          <div
            className={state.success ? styles.alertSuccess : styles.alertError}
            role={state.success ? "status" : "alert"}
          >
            {state.message}
          </div>
        )}

        <Input
          id="forgot-email"
          name="email"
          type="email"
          label="Email Address"
          placeholder="you@example.com"
          autoComplete="email"
          required
          error={state?.fieldErrors?.email?.[0]}
        />

        <Button type="submit" variant="primary" fullWidth isLoading={isPending}>
          Send Recovery Link
        </Button>
      </form>

      <p className={styles.switchPrompt}>
        Remembered your password?{" "}
        <Link href="/login" className={styles.linkGold}>
          Back to Sign In
        </Link>
      </p>
    </Card>
  );
}
