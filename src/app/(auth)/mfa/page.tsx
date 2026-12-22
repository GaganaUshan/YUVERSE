"use client";

import { Suspense, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Feedback";
import { sanitizeRedirectPath } from "@/lib/utils/format";
import styles from "../auth.module.css";

function MfaVerifyForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTarget = sanitizeRedirectPath(searchParams.get("redirect"), "/admin/dashboard");

  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleVerify(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!/^\d{6}$/.test(code.trim())) {
      setError("Please enter a valid 6-digit authenticator code.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { data: factors, error: listErr } = await supabase.auth.mfa.listFactors();
      if (listErr) {
        setError(listErr.message);
        return;
      }

      const totpFactor = factors.totp[0];
      if (!totpFactor) {
        setError("No TOTP authenticator is enrolled on this account yet.");
        return;
      }

      const { data: challenge, error: challengeErr } = await supabase.auth.mfa.challenge({
        factorId: totpFactor.id,
      });
      if (challengeErr) {
        setError(challengeErr.message);
        return;
      }

      const { error: verifyErr } = await supabase.auth.mfa.verify({
        factorId: totpFactor.id,
        challengeId: challenge.id,
        code: code.trim(),
      });
      if (verifyErr) {
        setError("Invalid or expired verification code.");
        return;
      }

      router.replace(redirectTarget);
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleVerify} className={styles.form} noValidate>
      {error && (
        <div className={styles.alertError} role="alert">
          {error}
        </div>
      )}

      <Input
        id="mfa-code"
        name="code"
        type="text"
        inputMode="numeric"
        maxLength={6}
        label="Authenticator Code"
        placeholder="000000"
        value={code}
        onChange={(e) => setCode(e.target.value)}
        required
      />

      <Button type="submit" variant="primary" fullWidth isLoading={loading}>
        Verify & Continue
      </Button>
    </form>
  );
}

export default function MfaVerifyPage() {
  return (
    <Card variant="translucent" padding="lg">
      <div className={styles.cardHeader}>
        <p className={styles.eyebrow}>✦ Administrative Security ✦</p>
        <h1 className={styles.heading}>Two-Factor Verification</h1>
        <p className={styles.subheading}>
          Enter the 6-digit code from your authenticator app to access protected controls.
        </p>
      </div>
      <Suspense fallback={<Skeleton height="120px" />}>
        <MfaVerifyForm />
      </Suspense>
    </Card>
  );
}
