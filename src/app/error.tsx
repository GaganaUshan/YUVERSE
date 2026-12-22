"use client";

import { Button } from "@/components/ui/Button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        padding: "2rem",
        gap: "1rem",
      }}
    >
      <p style={{ color: "var(--status-danger)", letterSpacing: "0.14em", fontSize: "0.8rem" }}>
        APPLICATION ERROR
      </p>
      <h1 style={{ fontSize: "2.25rem" }}>Something Went Wrong</h1>
      <p style={{ color: "var(--text-secondary)", maxWidth: "480px" }}>
        {error.message || "An unexpected interruption occurred while rendering this page."}
      </p>
      <div style={{ display: "flex", gap: "0.75rem", marginTop: "0.5rem" }}>
        <Button onClick={reset} variant="primary">
          Try Again
        </Button>
        <Button href="/" variant="outline">
          Return Home
        </Button>
      </div>
    </main>
  );
}
