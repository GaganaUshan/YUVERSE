"use client";

import { useState, type ReactNode } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/Button";

export function SpoilerGuard({
  isSpoiler,
  warning,
  children,
}: {
  isSpoiler: boolean;
  warning?: string | null;
  children: ReactNode;
}) {
  const [revealed, setRevealed] = useState(!isSpoiler);

  if (!isSpoiler || revealed) {
    return (
      <div>
        {children}
        {isSpoiler && (
          <div style={{ marginTop: "1rem" }}>
            <Button size="sm" variant="ghost" onClick={() => setRevealed(false)}>
              <EyeOff size={14} /> Hide Spoiler Content
            </Button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      style={{
        padding: "1.5rem",
        borderRadius: "var(--radius-md)",
        border: "1px dashed var(--accent-gold-border)",
        background: "rgba(25, 20, 38, 0.72)",
        textAlign: "center",
      }}
    >
      <p style={{ color: "var(--status-warning)", fontSize: "0.75rem", letterSpacing: "0.14em" }}>
        ✦ SPOILER PROTECTION ✦
      </p>
      <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem", margin: "0.5rem 0 1rem" }}>
        {warning || "This character biography contains plot spoilers."}
      </p>
      <Button size="sm" variant="outline" onClick={() => setRevealed(true)}>
        <Eye size={14} /> Reveal Spoiler Biography
      </Button>
    </div>
  );
}
