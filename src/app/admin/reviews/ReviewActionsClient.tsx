"use client";

import { useTransition } from "react";
import { moderateReviewAction } from "@/services/cms/actions";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import styles from "@/components/dashboards/AdminCommon.module.css";

export function ReviewActionsClient({ reviewId, currentStatus }: { reviewId: string; currentStatus: string }) {
  const { pushToast } = useToast();
  const [isPending, startTransition] = useTransition();

  function moderate(status: "approved" | "rejected" | "flagged") {
    startTransition(async () => {
      const fd = new FormData();
      fd.set("reviewId", reviewId);
      fd.set("status", status);
      const res = await moderateReviewAction(fd);
      pushToast({
        tone: res.success ? "success" : "error",
        title: res.success ? "Review Moderated" : "Moderation Failed",
        description: res.message,
      });
    });
  }

  return (
    <div className={styles.inlineActions}>
      {currentStatus !== "approved" && (
        <Button size="sm" variant="primary" disabled={isPending} onClick={() => moderate("approved")}>
          Approve
        </Button>
      )}
      {currentStatus !== "rejected" && (
        <Button size="sm" variant="danger" disabled={isPending} onClick={() => moderate("rejected")}>
          Reject
        </Button>
      )}
    </div>
  );
}
