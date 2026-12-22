"use client";

import { useTransition } from "react";
import { deleteBookmarkAction } from "@/services/reader/actions";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";

export function DeleteBookmarkButton({ bookmarkId }: { bookmarkId: string }) {
  const { pushToast } = useToast();
  const [isPending, startTransition] = useTransition();

  function handleDelete() {
    startTransition(async () => {
      const fd = new FormData();
      fd.set("bookmarkId", bookmarkId);
      const res = await deleteBookmarkAction(fd);
      pushToast({
        tone: res.success ? "success" : "error",
        title: res.success ? "Bookmark Deleted" : "Error",
        description: res.message,
      });
    });
  }

  return (
    <Button size="sm" variant="danger" disabled={isPending} onClick={handleDelete}>
      Remove
    </Button>
  );
}
