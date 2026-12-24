"use client";

import { useState, useTransition } from "react";
import { Archive, Check, Mail, MailCheck, Trash2 } from "lucide-react";
import {
  deleteContactMessageAction,
  updateContactMessageStatusAction,
} from "@/services/cms/actions";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/Feedback";
import { useToast } from "@/components/ui/Toast";
import type { AdminContactMessageRow } from "@/services/cms/queries";
import styles from "@/components/dashboards/AdminCommon.module.css";

type FilterTab = "all" | "new" | "submission" | "general";

const STATUS_TONE: Record<AdminContactMessageRow["status"], BadgeTone> = {
  new: "warning",
  read: "info",
  replied: "success",
  archived: "neutral",
};

const CATEGORY_LABEL: Record<AdminContactMessageRow["category"], string> = {
  general: "General",
  submission: "Manuscript Pitch",
  support: "Reader Support",
  rights: "Rights & Licensing",
};

export function InboxClient({ messages }: { messages: AdminContactMessageRow[] }) {
  const { pushToast } = useToast();
  const [tab, setTab] = useState<FilterTab>("all");
  const [isPending, startTransition] = useTransition();

  const unreadCount = messages.filter((m) => m.status === "new").length;
  const submissionCount = messages.filter((m) => m.category === "submission").length;

  const filtered = messages.filter((m) => {
    if (tab === "new") return m.status === "new";
    if (tab === "submission") return m.category === "submission";
    if (tab === "general") return m.category !== "submission";
    return true;
  });

  function handleStatus(messageId: string, status: AdminContactMessageRow["status"]) {
    startTransition(async () => {
      const fd = new FormData();
      fd.set("messageId", messageId);
      fd.set("status", status);
      const res = await updateContactMessageStatusAction(fd);
      pushToast({
        tone: res.success ? "success" : "error",
        title: res.success ? "Inbox Updated" : "Update Failed",
        description: res.message,
      });
    });
  }

  function handleDelete(messageId: string) {
    startTransition(async () => {
      const fd = new FormData();
      fd.set("messageId", messageId);
      const res = await deleteContactMessageAction(fd);
      pushToast({
        tone: res.success ? "success" : "error",
        title: res.success ? "Message Deleted" : "Delete Failed",
        description: res.message,
      });
    });
  }

  return (
    <div className={styles.sectionStack}>
      <div className={styles.inlineActions}>
        <Button size="sm" variant={tab === "all" ? "primary" : "outline"} onClick={() => setTab("all")}>
          All ({messages.length})
        </Button>
        <Button size="sm" variant={tab === "new" ? "primary" : "outline"} onClick={() => setTab("new")}>
          Unread ({unreadCount})
        </Button>
        <Button
          size="sm"
          variant={tab === "submission" ? "primary" : "outline"}
          onClick={() => setTab("submission")}
        >
          Manuscript Pitches ({submissionCount})
        </Button>
        <Button
          size="sm"
          variant={tab === "general" ? "primary" : "outline"}
          onClick={() => setTab("general")}
        >
          Support &amp; General ({messages.length - submissionCount})
        </Button>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No Messages Here"
          description="Incoming inquiries from /contact and manuscript pitches from /submissions appear here automatically."
        />
      ) : (
        <div className={styles.sectionStack}>
          {filtered.map((msg) => (
            <Card key={msg.id} variant="surface" padding="md">
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "flex-start",
                  justifyContent: "space-between",
                  gap: "0.75rem",
                  marginBottom: "0.75rem",
                }}
              >
                <div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem", marginBottom: 6 }}>
                    <Badge tone={msg.category === "submission" ? "gold" : "info"}>
                      {CATEGORY_LABEL[msg.category] ?? msg.category}
                    </Badge>
                    <Badge tone={STATUS_TONE[msg.status]}>{msg.status}</Badge>
                  </div>
                  <h2 style={{ fontSize: "1.2rem", color: "var(--text-primary)" }}>{msg.subject}</h2>
                  <p className={styles.mutedCell}>
                    From <strong>{msg.name}</strong> ({msg.email}) •{" "}
                    {new Date(msg.created_at).toLocaleString()}
                  </p>
                </div>

                <div className={styles.inlineActions}>
                  <Button
                    href={`mailto:${msg.email}?subject=${encodeURIComponent(`Re: ${msg.subject}`)}`}
                    size="sm"
                    variant="primary"
                  >
                    <Mail size={13} /> Reply
                  </Button>
                  {msg.status === "new" && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={isPending}
                      onClick={() => handleStatus(msg.id, "read")}
                    >
                      <Check size={13} /> Mark Read
                    </Button>
                  )}
                  {msg.status !== "replied" && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={isPending}
                      onClick={() => handleStatus(msg.id, "replied")}
                    >
                      <MailCheck size={13} /> Replied
                    </Button>
                  )}
                  {msg.status !== "archived" && (
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={isPending}
                      onClick={() => handleStatus(msg.id, "archived")}
                    >
                      <Archive size={13} /> Archive
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="danger"
                    disabled={isPending}
                    onClick={() => handleDelete(msg.id)}
                  >
                    <Trash2 size={13} /> Delete
                  </Button>
                </div>
              </div>

              <div
                style={{
                  padding: "0.85rem 1rem",
                  borderRadius: 10,
                  background: "var(--bg-secondary)",
                  color: "var(--text-secondary)",
                  fontSize: "0.9rem",
                  lineHeight: 1.7,
                  whiteSpace: "pre-wrap",
                }}
              >
                {msg.message}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
