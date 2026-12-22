"use client";

import { useActionState } from "react";
import { subscribeNewsletterAction } from "@/services/public/actions";
import { Button } from "@/components/ui/Button";

export function NewsletterForm() {
  const [state, formAction, isPending] = useActionState(subscribeNewsletterAction, null);

  return (
    <form action={formAction} style={{ width: "100%", maxWidth: "480px", marginInline: "auto" }}>
      <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
        <input
          type="email"
          name="email"
          required
          placeholder="Enter your email address"
          aria-label="Email address for newsletter"
          style={{
            flex: "1 1 240px",
            height: "46px",
            padding: "0 1.25rem",
            borderRadius: "9999px",
            border: "1px solid var(--accent-gold-border)",
            background: "var(--bg-secondary)",
            color: "var(--text-primary)",
            fontSize: "0.9rem",
          }}
        />
        <Button type="submit" variant="primary" isLoading={isPending}>
          Subscribe
        </Button>
      </div>
      {state?.message && (
        <p
          role={state.success ? "status" : "alert"}
          style={{
            marginTop: "0.75rem",
            fontSize: "0.85rem",
            color: state.success ? "var(--status-success)" : "var(--status-danger)",
          }}
        >
          {state.message}
        </p>
      )}
      {state?.fieldErrors?.email?.[0] && (
        <p role="alert" style={{ marginTop: "0.5rem", fontSize: "0.8rem", color: "var(--status-danger)" }}>
          {state.fieldErrors.email[0]}
        </p>
      )}
    </form>
  );
}
