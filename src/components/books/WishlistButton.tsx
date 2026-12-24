"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { toggleWishlistAction } from "@/services/reader/actions";

export function WishlistButton({
  bookId,
  bookSlug,
  initialSaved = false,
  isAuthenticated = false,
}: {
  bookId: string;
  bookSlug: string;
  initialSaved?: boolean;
  isAuthenticated?: boolean;
}) {
  const router = useRouter();
  const { pushToast } = useToast();
  const [saved, setSaved] = useState(initialSaved);
  const [isPending, startTransition] = useTransition();

  function handleToggle() {
    if (!isAuthenticated) {
      pushToast({
        tone: "info",
        title: "Sign In Required",
        description: "Sign in to save books to your personal Wishlist.",
      });
      router.push(`/login?redirect=/books/${bookSlug}`);
      return;
    }

    const optimistic = !saved;
    setSaved(optimistic);

    startTransition(async () => {
      const res = await toggleWishlistAction(bookId);
      if (res.success && res.data) {
        setSaved(res.data.saved);
      } else {
        setSaved(!optimistic);
      }
      pushToast({
        tone: res.success ? "success" : "error",
        title: res.success ? (res.data?.saved ? "Saved to Wishlist" : "Removed from Wishlist") : "Error",
        description: res.message,
      });
    });
  }

  return (
    <Button
      type="button"
      variant={saved ? "secondary" : "outline"}
      size="sm"
      disabled={isPending}
      onClick={handleToggle}
    >
      <Heart
        size={14}
        fill={saved ? "#D96B6B" : "none"}
        color={saved ? "#D96B6B" : "currentColor"}
      />
      {saved ? "Saved" : "Wishlist"}
    </Button>
  );
}
