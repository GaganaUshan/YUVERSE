"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { formatCurrency } from "@/lib/utils/format";
import type { CurrencyCode } from "@/types/domain";

export function PurchaseBookPanel({
  bookId,
  bookSlug,
  priceLkr,
  priceUsd,
}: {
  bookId: string;
  bookSlug: string;
  priceLkr: number | null;
  priceUsd: number | null;
}) {
  const router = useRouter();
  const { pushToast } = useToast();
  const [currency, setCurrency] = useState<CurrencyCode>(priceLkr !== null ? "LKR" : "USD");
  const [loading, setLoading] = useState(false);

  async function handleCheckout() {
    setLoading(true);
    try {
      const res = await fetch("/api/checkout/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookId, currency }),
      });

      if (res.status === 401) {
        router.push(`/login?redirect=/books/${bookSlug}`);
        return;
      }

      const json = await res.json();
      if (!res.ok || !json.data) {
        pushToast({
          tone: "error",
          title: "Checkout Unavailable",
          description: json.error?.message ?? "Unable to initialize PayHere checkout.",
        });
        return;
      }

      // Build and submit standard PayHere hosted checkout POST form
      const form = document.createElement("form");
      form.method = "POST";
      form.action = json.data.checkoutUrl as string;

      for (const [key, val] of Object.entries(
        json.data.payhereParams as Record<string, string>,
      )) {
        const input = document.createElement("input");
        input.type = "hidden";
        input.name = key;
        input.value = val;
        form.appendChild(input);
      }

      document.body.appendChild(form);
      form.submit();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.75rem" }}>
      <div
        role="group"
        aria-label="Select checkout currency"
        style={{
          display: "inline-flex",
          border: "1px solid var(--accent-gold-border)",
          borderRadius: "9999px",
          padding: "2px",
          background: "var(--bg-secondary)",
        }}
      >
        {priceLkr !== null && (
          <button
            type="button"
            onClick={() => setCurrency("LKR")}
            style={{
              border: 0,
              borderRadius: "9999px",
              padding: "6px 14px",
              fontSize: "0.78rem",
              cursor: "pointer",
              background: currency === "LKR" ? "var(--accent-gold)" : "transparent",
              color: currency === "LKR" ? "#100d1b" : "var(--text-secondary)",
              fontWeight: currency === "LKR" ? 600 : 400,
            }}
          >
            {formatCurrency(priceLkr, "LKR")}
          </button>
        )}
        {priceUsd !== null && (
          <button
            type="button"
            onClick={() => setCurrency("USD")}
            style={{
              border: 0,
              borderRadius: "9999px",
              padding: "6px 14px",
              fontSize: "0.78rem",
              cursor: "pointer",
              background: currency === "USD" ? "var(--accent-gold)" : "transparent",
              color: currency === "USD" ? "#100d1b" : "var(--text-secondary)",
              fontWeight: currency === "USD" ? 600 : 400,
            }}
          >
            {formatCurrency(priceUsd, "USD")}
          </button>
        )}
      </div>

      <Button variant="primary" isLoading={loading} onClick={handleCheckout}>
        <ShoppingBag size={16} /> Purchase ({currency})
      </Button>
    </div>
  );
}
