"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Clock } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Feedback";

function CheckoutSuccessContent() {
  const sp = useSearchParams();
  const orderId = sp.get("orderId");
  const bookSlug = sp.get("book");
  const [status, setStatus] = useState<string>("pending");
  const [orderNumber, setOrderNumber] = useState<string | null>(null);

  useEffect(() => {
    if (!orderId) return;
    let active = true;

    async function poll() {
      try {
        const res = await fetch(`/api/orders/${orderId}/status`);
        if (!res.ok) return;
        const json = await res.json();
        if (active && json.data) {
          setStatus(json.data.status);
          setOrderNumber(json.data.order_number);
        }
      } catch {
        // Ignore transient network errors during poll
      }
    }

    poll();
    const interval = window.setInterval(poll, 3000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [orderId]);

  const isPaid = status === "paid";

  return (
    <Card variant="translucent" padding="lg">
      <div style={{ textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: "1rem" }}>
        {isPaid ? (
          <CheckCircle2 size={44} style={{ color: "var(--status-success)" }} />
        ) : (
          <Clock size={44} style={{ color: "var(--accent-gold)" }} />
        )}
        <p style={{ fontSize: "0.75rem", letterSpacing: "0.18em", color: "var(--accent-gold)" }}>
          {isPaid ? "✦ PAYMENT VERIFIED ✦" : "✦ AWAITING PAYHERE CONFIRMATION ✦"}
        </p>
        <h1 style={{ fontSize: "2.2rem" }}>
          {isPaid ? "Your Edition Is Unlocked" : "Verifying Your Payment"}
        </h1>
        <p style={{ color: "var(--text-secondary)", maxWidth: "500px", fontSize: "0.95rem" }}>
          {isPaid
            ? `Order ${orderNumber ?? ""} has been verified server-side. You now have full online reader access and PDF/EPUB downloads.`
            : "For your security, book entitlements are granted strictly upon server-to-server PayHere IPN verification. This page refreshes automatically."}
        </p>
        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", marginTop: "0.75rem" }}>
          {isPaid && bookSlug ? (
            <Button href={`/read/${bookSlug}`} variant="primary">
              Start Reading Now
            </Button>
          ) : null}
          <Button href="/reader/library" variant={isPaid ? "outline" : "primary"}>
            Go to My Library
          </Button>
          <Button href="/reader/orders" variant="ghost">
            View Orders
          </Button>
        </div>
      </div>
    </Card>
  );
}

export default function CheckoutSuccessPage() {
  return (
    <div className="container-narrow" style={{ paddingBlock: "5rem" }}>
      <Suspense fallback={<Skeleton height="240px" />}>
        <CheckoutSuccessContent />
      </Suspense>
    </div>
  );
}
