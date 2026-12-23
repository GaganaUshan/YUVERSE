"use client";

import { useTransition } from "react";
import { Check, X } from "lucide-react";
import { reviewAuthorRequestAction } from "@/services/cms/actions";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { useToast } from "@/components/ui/Toast";
import type { PendingAuthorRequestRow } from "@/services/cms/queries";
import styles from "@/components/dashboards/AdminCommon.module.css";

export function AuthorRequestsPanel({ requests }: { requests: PendingAuthorRequestRow[] }) {
  const { pushToast } = useToast();
  const [isPending, startTransition] = useTransition();

  if (requests.length === 0) return null;

  function handleDecision(authorId: string, decision: "approve" | "decline") {
    startTransition(async () => {
      const fd = new FormData();
      fd.set("authorId", authorId);
      fd.set("decision", decision);
      const res = await reviewAuthorRequestAction(fd);
      pushToast({
        tone: res.success ? "success" : "error",
        title: res.success ? "Author Request Updated" : "Action Failed",
        description: res.message,
      });
    });
  }

  return (
    <Card variant="surface" padding="md">
      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "1rem" }}>
        <h2 className={styles.sectionTitle} style={{ marginBottom: 0 }}>
          Pending Author Requests ({requests.length})
        </h2>
        <Badge tone="warning">Action Required</Badge>
      </div>
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Applicant</th>
              <th>Bio &amp; Publishing Pitch</th>
              <th>Decision</th>
            </tr>
          </thead>
          <tbody>
            {requests.map((req) => (
              <tr key={req.id}>
                <td>
                  <strong>{req.pen_name}</strong>
                  <div className={styles.mutedCell}>{req.applicant_email}</div>
                  {req.country && <div className={styles.mutedCell}>{req.country}</div>}
                </td>
                <td className={styles.mutedCell} style={{ maxWidth: 420 }}>
                  {req.short_bio && <p style={{ marginBottom: 4 }}>{req.short_bio}</p>}
                  {req.pitch && <p><strong>Pitch:</strong> {req.pitch}</p>}
                </td>
                <td>
                  <div className={styles.inlineActions}>
                    <Button
                      size="sm"
                      variant="primary"
                      disabled={isPending}
                      onClick={() => handleDecision(req.id, "approve")}
                    >
                      <Check size={14} /> Approve Author
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      disabled={isPending}
                      onClick={() => handleDecision(req.id, "decline")}
                    >
                      <X size={14} /> Decline
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
