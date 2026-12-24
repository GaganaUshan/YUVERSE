"use client";

import { useActionState, useState } from "react";
import { Star } from "lucide-react";
import { submitReviewAction } from "@/services/reader/actions";
import { Card } from "@/components/ui/Card";
import { Input, Textarea } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import styles from "@/components/dashboards/AdminCommon.module.css";

export function WriteReviewForm({
  bookId,
  bookSlug,
  isAuthenticated,
}: {
  bookId: string;
  bookSlug: string;
  isAuthenticated: boolean;
}) {
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [state, formAction, isPending] = useActionState(submitReviewAction, null);

  if (!isAuthenticated) {
    return (
      <Card variant="outlined" padding="md">
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.75rem",
          }}
        >
          <div>
            <strong style={{ fontSize: "0.95rem" }}>Share Your Reflection</strong>
            <p className={styles.mutedCell}>Sign in with your reader account to rate and review this book.</p>
          </div>
          <Button href={`/login?redirect=/books/${bookSlug}`} variant="outline" size="sm">
            Sign In to Review
          </Button>
        </div>
      </Card>
    );
  }

  const activeStars = hoverRating || rating;

  return (
    <Card variant="outlined" padding="md">
      <h3 style={{ fontSize: "1.15rem", marginBottom: "0.5rem" }}>Write a Review</h3>
      {state?.message && (
        <div className={state.success ? styles.alertSuccess : styles.alertError} style={{ marginBottom: "0.75rem" }}>
          {state.message}
        </div>
      )}

      <form action={formAction} style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
        <input type="hidden" name="bookId" value={bookId} />
        <input type="hidden" name="rating" value={rating} />

        <div>
          <span
            style={{
              display: "block",
              fontSize: "0.76rem",
              color: "var(--text-secondary)",
              marginBottom: 6,
            }}
          >
            Your Rating ({rating} / 5)
          </span>
          <div
            role="radiogroup"
            aria-label="Star rating"
            style={{ display: "inline-flex", gap: 4 }}
            onMouseLeave={() => setHoverRating(0)}
          >
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                role="radio"
                aria-checked={rating === star}
                aria-label={`${star} star${star > 1 ? "s" : ""}`}
                onMouseEnter={() => setHoverRating(star)}
                onClick={() => setRating(star)}
                style={{
                  background: "transparent",
                  border: 0,
                  padding: 4,
                  cursor: "pointer",
                  color: star <= activeStars ? "#e09145" : "var(--border-strong)",
                  transition: "transform 120ms ease",
                }}
              >
                <Star size={20} fill={star <= activeStars ? "currentColor" : "none"} />
              </button>
            ))}
          </div>
        </div>

        <Input
          id="rev-title"
          name="title"
          label="Headline (Optional)"
          placeholder="Unforgettable world-building..."
          error={state?.fieldErrors?.title?.[0]}
        />
        <Textarea
          id="rev-body"
          name="body"
          label="Your Review"
          placeholder="What did you enjoy most about this edition? (Minimum 10 characters)"
          required
          error={state?.fieldErrors?.body?.[0]}
        />
        <div>
          <Button type="submit" variant="primary" size="sm" isLoading={isPending}>
            Submit Review
          </Button>
        </div>
      </form>
    </Card>
  );
}
