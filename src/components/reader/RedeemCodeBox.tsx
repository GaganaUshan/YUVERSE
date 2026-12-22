"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { KeyRound } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import styles from "./RedeemCodeBox.module.css";

export function RedeemCodeBox({
  bookId,
  redirectAfterUnlock,
  title = "Have a Free Access Code?",
  description = "Enter your Yuverse access code to unlock this book in your Reading Portal without paying.",
  compact = false,
}: {
  bookId?: string;
  redirectAfterUnlock?: "reader" | "refresh";
  title?: string;
  description?: string;
  compact?: boolean;
}) {
  const router = useRouter();
  const { pushToast } = useToast();
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = code.trim();
    if (!trimmed) {
      setError("Please enter an access code.");
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/reader/redeem-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: trimmed, bookId }),
      });

      const json = await res.json();
      if (res.status === 401) {
        pushToast({
          tone: "info",
          title: "Sign In Required",
          description: "Please sign in to your reader account to redeem your free access code.",
        });
        const currentPath =
          typeof window !== "undefined" ? window.location.pathname : "/reader/library";
        router.push(`/login?redirect=${encodeURIComponent(currentPath)}`);
        return;
      }

      if (!res.ok || !json.data) {
        setError(json.error?.message ?? "Could not redeem access code.");
        return;
      }

      setCode("");
      pushToast({
        tone: "success",
        title: "Book Unlocked",
        description: json.data.message,
      });

      if (redirectAfterUnlock === "refresh") {
        router.refresh();
      } else if (json.data.bookSlug) {
        router.push(`/read/${json.data.bookSlug}`);
        router.refresh();
      } else {
        router.refresh();
      }
    } catch {
      setError("Network error while redeeming code. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={`${styles.box} ${compact ? styles.compact : ""}`}>
      <div className={styles.head}>
        <KeyRound size={15} className={styles.icon} aria-hidden="true" />
        <h3 className={styles.title}>{title}</h3>
      </div>
      {!compact && <p className={styles.desc}>{description}</p>}

      <form onSubmit={handleSubmit} className={styles.form}>
        <input
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="Enter access code (e.g. YUV-A1B2C3)"
          aria-label="Free access code"
          className={styles.input}
          disabled={loading}
        />
        <Button type="submit" variant="outline" size="sm" isLoading={loading}>
          Unlock Free
        </Button>
      </form>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
