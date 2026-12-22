"use client";

import { useActionState } from "react";
import { registerAction } from "@/services/auth/actions";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import styles from "../auth.module.css";

export function RegisterForm() {
  const [state, formAction, isPending] = useActionState(registerAction, null);

  return (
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
        id="register-name"
        name="fullName"
        type="text"
        label="Full Name"
        placeholder="Gagana Yushan"
        autoComplete="name"
        required
        error={state?.fieldErrors?.fullName?.[0]}
      />

      <Input
        id="register-email"
        name="email"
        type="email"
        label="Email Address"
        placeholder="you@example.com"
        autoComplete="email"
        required
        error={state?.fieldErrors?.email?.[0]}
      />

      <Input
        id="register-password"
        name="password"
        type="password"
        label="Password"
        placeholder="At least 8 characters"
        hint="Include uppercase, lowercase, and a number."
        autoComplete="new-password"
        required
        error={state?.fieldErrors?.password?.[0]}
      />

      <Input
        id="register-confirm"
        name="confirmPassword"
        type="password"
        label="Confirm Password"
        placeholder="Re-enter your password"
        autoComplete="new-password"
        required
        error={state?.fieldErrors?.confirmPassword?.[0]}
      />

      <Button type="submit" variant="primary" fullWidth isLoading={isPending}>
        Create Account
      </Button>
    </form>
  );
}
