"use client";

import { useActionState } from "react";
import Link from "next/link";
import { loginAction } from "@/services/auth/actions";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import styles from "../auth.module.css";

interface LoginFormProps {
  redirectTo?: string;
  notice?: string;
}

export function LoginForm({ redirectTo, notice }: LoginFormProps) {
  const [state, formAction, isPending] = useActionState(loginAction, null);

  return (
    <form action={formAction} className={styles.form} noValidate>
      {redirectTo && <input type="hidden" name="redirectTo" value={redirectTo} />}
      {notice && <div className={styles.alertSuccess}>{notice}</div>}
      {state?.message && !state.success && (
        <div className={styles.alertError} role="alert">
          {state.message}
        </div>
      )}

      <Input
        id="login-email"
        name="email"
        type="email"
        label="Email Address"
        placeholder="reader@yuverse.lk"
        autoComplete="email"
        required
        error={state?.fieldErrors?.email?.[0]}
      />

      <Input
        id="login-password"
        name="password"
        type="password"
        label="Password"
        placeholder="••••••••"
        autoComplete="current-password"
        required
        error={state?.fieldErrors?.password?.[0]}
      />

      <div className={styles.rowBetween}>
        <Link href="/forgot-password" className={styles.linkGold}>
          Forgot your password?
        </Link>
      </div>

      <Button type="submit" variant="primary" fullWidth isLoading={isPending}>
        Sign In to Yuverse
      </Button>
    </form>
  );
}
