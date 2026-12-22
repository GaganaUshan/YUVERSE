"use client";

import { useActionState, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Copy, FileText, KeyRound, Pause, Play, Sparkles, Trash2, Upload } from "lucide-react";
import {
  createBookAccessCodeAction,
  deleteBookAccessCodeAction,
  deleteBookFileAction,
  toggleBookAccessCodeAction,
} from "@/services/cms/actions";
import { Card } from "@/components/ui/Card";
import { Input, Select } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { useToast } from "@/components/ui/Toast";
import type { AdminAccessCodeRow, AdminBookFileRow } from "@/services/cms/queries";
import styles from "@/components/dashboards/AdminCommon.module.css";

interface OptionItem {
  id: string;
  label: string;
}

const FILE_TYPE_LABELS: Record<AdminBookFileRow["file_type"], string> = {
  full_pdf: "Full Book PDF",
  full_epub: "Full Book EPUB",
  preview_pdf: "Free Preview PDF (5 Ch.)",
  preview_epub: "Free Preview EPUB (5 Ch.)",
  manuscript_draft: "Manuscript Draft",
};

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function generateRandomCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let part = "";
  for (let i = 0; i < 6; i++) {
    part += chars[Math.floor(Math.random() * chars.length)];
  }
  return `YUV-${part}`;
}

export function BookFilesAndCodesPanel({
  books,
  bookFiles,
  accessCodes,
  selectedBookId,
  onSelectBookId,
}: {
  books: OptionItem[];
  bookFiles: AdminBookFileRow[];
  accessCodes: AdminAccessCodeRow[];
  selectedBookId: string;
  onSelectBookId: (id: string) => void;
}) {
  const router = useRouter();
  const { pushToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeBookId = selectedBookId || books[0]?.id || "";
  const [fileType, setFileType] = useState<"full_pdf" | "full_epub" | "preview_pdf" | "preview_epub">("full_pdf");
  const [uploading, setUploading] = useState(false);
  const [isMutating, startMutation] = useTransition();

  const [codeValue, setCodeValue] = useState(() => generateRandomCode());
  const [codeLabel, setCodeLabel] = useState("");
  const [maxUses, setMaxUses] = useState("");
  const [expiresAt, setExpiresAt] = useState("");

  const [codeState, codeFormAction, isCreatingCode] = useActionState(
    async (prev: Awaited<ReturnType<typeof createBookAccessCodeAction>> | null, fd: FormData) => {
      const res = await createBookAccessCodeAction(prev, fd);
      if (res.success) {
        setCodeValue(generateRandomCode());
        setCodeLabel("");
        setMaxUses("");
        setExpiresAt("");
        pushToast({
          tone: "success",
          title: "Access Code Created",
          description: res.message,
        });
      }
      return res;
    },
    null,
  );

  const visibleFiles = activeBookId
    ? bookFiles.filter((f) => f.book_id === activeBookId)
    : bookFiles;

  async function handleUploadFile() {
    const file = fileInputRef.current?.files?.[0];
    if (!activeBookId) {
      pushToast({ tone: "error", title: "Select a Book", description: "Choose a book first." });
      return;
    }
    if (!file) {
      pushToast({ tone: "error", title: "Select a File", description: "Choose a PDF or EPUB file to upload." });
      return;
    }

    setUploading(true);
    try {
      const signRes = await fetch("/api/admin/books/files/sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookId: activeBookId,
          fileType,
          filename: file.name,
          mimeType: file.type || (fileType.endsWith("_pdf") ? "application/pdf" : "application/epub+zip"),
          fileSizeBytes: file.size,
        }),
      });

      const signJson = await signRes.json();
      if (!signRes.ok || !signJson.data?.signedUrl) {
        pushToast({
          tone: "error",
          title: "Upload Sign Failed",
          description: signJson.error?.message ?? "Unable to prepare private storage upload.",
        });
        return;
      }

      const putRes = await fetch(signJson.data.signedUrl, {
        method: "PUT",
        headers: {
          "Content-Type": file.type || (fileType.endsWith("_pdf") ? "application/pdf" : "application/epub+zip"),
        },
        body: file,
      });

      if (!putRes.ok) {
        pushToast({
          tone: "error",
          title: "Storage Upload Failed",
          description: `Supabase Storage rejected the file (${putRes.status}).`,
        });
        return;
      }

      if (fileInputRef.current) fileInputRef.current.value = "";
      pushToast({
        tone: "success",
        title: "Book File Uploaded",
        description: `${FILE_TYPE_LABELS[fileType]} "${file.name}" is now live in private storage.`,
      });
      router.refresh();
    } finally {
      setUploading(false);
    }
  }

  function handleDeleteFile(fileId: string) {
    startMutation(async () => {
      const fd = new FormData();
      fd.set("fileId", fileId);
      const res = await deleteBookFileAction(fd);
      pushToast({
        tone: res.success ? "success" : "error",
        title: res.success ? "File Removed" : "Remove Failed",
        description: res.message,
      });
    });
  }

  function handleToggleCode(codeId: string, nextActive: boolean) {
    startMutation(async () => {
      const fd = new FormData();
      fd.set("codeId", codeId);
      fd.set("isActive", String(nextActive));
      const res = await toggleBookAccessCodeAction(fd);
      pushToast({
        tone: res.success ? "success" : "error",
        title: res.success ? "Access Code Updated" : "Update Failed",
        description: res.message,
      });
    });
  }

  function handleDeleteCode(codeId: string) {
    startMutation(async () => {
      const fd = new FormData();
      fd.set("codeId", codeId);
      const res = await deleteBookAccessCodeAction(fd);
      pushToast({
        tone: res.success ? "success" : "error",
        title: res.success ? "Access Code Deleted" : "Delete Failed",
        description: res.message,
      });
    });
  }

  function copyCode(code: string) {
    navigator.clipboard?.writeText(code).catch(() => {});
    pushToast({ tone: "info", title: "Copied", description: `Copied code "${code}" to clipboard.` });
  }

  return (
    <div className={styles.sectionStack}>
      {/* Book PDF / EPUB Files Panel */}
      <Card variant="surface" padding="md">
        <h2 className={styles.sectionTitle}>
          <FileText size={18} style={{ display: "inline", verticalAlign: "text-bottom", marginRight: 6 }} />
          Book Files — Full PDF, Full EPUB &amp; Free Preview
        </h2>
        <p className={styles.mutedCell} style={{ marginBottom: "1rem" }}>
          Upload full PDF/EPUB editions to private Supabase Storage (<code>book-full</code>) for paying
          or code-unlocked readers, and independent 5-chapter previews to <code>book-previews</code>.
          Uploading the same file type automatically replaces the old file.
        </p>

        <div className={styles.formGrid}>
          <Select
            id="bf-book"
            label="Target Book"
            value={activeBookId}
            onChange={(e) => onSelectBookId(e.target.value)}
            options={
              books.length > 0
                ? books.map((b) => ({ value: b.id, label: b.label }))
                : [{ value: "", label: "Create a book first..." }]
            }
          />
          <Select
            id="bf-type"
            label="Edition / File Type"
            value={fileType}
            onChange={(e) =>
              setFileType(e.target.value as "full_pdf" | "full_epub" | "preview_pdf" | "preview_epub")
            }
            options={[
              { value: "full_pdf", label: "Full Book PDF (Entitled Readers)" },
              { value: "full_epub", label: "Full Book EPUB (Entitled Readers)" },
              { value: "preview_pdf", label: "Free Preview PDF (Max 5 Chapters)" },
              { value: "preview_epub", label: "Free Preview EPUB (Max 5 Chapters)" },
            ]}
          />
          <div className={styles.fullSpan}>
            <label
              htmlFor="bf-file"
              style={{ display: "block", fontSize: "0.78rem", color: "var(--text-secondary)", marginBottom: 6 }}
            >
              Select PDF or EPUB File (Max 100 MB)
            </label>
            <div className={styles.inlineActions}>
              <input
                ref={fileInputRef}
                id="bf-file"
                type="file"
                accept=".pdf,.epub,application/pdf,application/epub+zip"
                disabled={uploading}
                style={{ fontSize: "0.85rem" }}
              />
              <Button
                type="button"
                variant="primary"
                size="sm"
                isLoading={uploading}
                disabled={!activeBookId}
                onClick={handleUploadFile}
              >
                <Upload size={14} /> Upload to Private Storage
              </Button>
            </div>
          </div>
        </div>

        <div className={styles.tableWrap} style={{ marginTop: "1.25rem" }}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Edition Type</th>
                <th>Filename</th>
                <th>Size</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {visibleFiles.map((f) => (
                <tr key={f.id}>
                  <td>
                    <Badge tone={f.file_type.startsWith("full_") ? "gold" : "info"}>
                      {FILE_TYPE_LABELS[f.file_type] ?? f.file_type}
                    </Badge>
                  </td>
                  <td>{f.original_filename}</td>
                  <td className={styles.mutedCell}>{formatFileSize(f.file_size_bytes)}</td>
                  <td>
                    <Badge tone={f.approval_status === "approved" ? "success" : "warning"}>
                      {f.approval_status}
                    </Badge>
                  </td>
                  <td>
                    <Button
                      type="button"
                      size="sm"
                      variant="danger"
                      disabled={isMutating}
                      onClick={() => handleDeleteFile(f.id)}
                    >
                      <Trash2 size={13} /> Remove
                    </Button>
                  </td>
                </tr>
              ))}
              {visibleFiles.length === 0 && (
                <tr>
                  <td colSpan={5} className={styles.mutedCell}>
                    No PDF or EPUB files uploaded for the selected book yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Free Access / Redemption Codes Panel */}
      <Card variant="surface" padding="md">
        <h2 className={styles.sectionTitle}>
          <KeyRound size={18} style={{ display: "inline", verticalAlign: "text-bottom", marginRight: 6 }} />
          Free Access Codes (Unlock Without Paying)
        </h2>
        <p className={styles.mutedCell} style={{ marginBottom: "1rem" }}>
          Generate promo or VIP access codes for any book. Readers can enter a code on the book page,
          inside the Online Reader, or in My Library to unlock full reading and PDF/EPUB access for free.
        </p>

        {codeState?.message && (
          <div className={codeState.success ? styles.alertSuccess : styles.alertError}>
            {codeState.message}
          </div>
        )}

        <form action={codeFormAction} className={styles.formGrid}>
          <Select
            id="ac-book"
            name="bookId"
            label="Book to Unlock"
            value={activeBookId}
            onChange={(e) => onSelectBookId(e.target.value)}
            options={
              books.length > 0
                ? books.map((b) => ({ value: b.id, label: b.label }))
                : [{ value: "", label: "Create a book first..." }]
            }
          />
          <div>
            <Input
              id="ac-code"
              name="code"
              label="Access Code"
              placeholder="ZODIAC-VIP-2026"
              value={codeValue}
              onChange={(e) => setCodeValue(e.target.value.toUpperCase())}
              required
            />
            <button
              type="button"
              onClick={() => setCodeValue(generateRandomCode())}
              style={{
                marginTop: 6,
                background: "transparent",
                border: 0,
                padding: 0,
                fontSize: "0.74rem",
                color: "var(--accent-gold)",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
              }}
            >
              <Sparkles size={12} /> Generate random code
            </button>
          </div>
          <Input
            id="ac-label"
            name="label"
            label="Campaign / Note (Optional)"
            placeholder="Launch Reviewers / Friends & Family"
            value={codeLabel}
            onChange={(e) => setCodeLabel(e.target.value)}
          />
          <Input
            id="ac-max"
            name="maxUses"
            type="number"
            min="1"
            label="Max Uses (Blank = Unlimited)"
            placeholder="e.g. 25"
            value={maxUses}
            onChange={(e) => setMaxUses(e.target.value)}
          />
          <Input
            id="ac-expires"
            name="expiresAt"
            type="date"
            label="Expiry Date (Optional)"
            value={expiresAt}
            onChange={(e) => setExpiresAt(e.target.value)}
          />
          <div className={styles.fullSpan}>
            <Button type="submit" variant="primary" isLoading={isCreatingCode} disabled={!activeBookId}>
              <KeyRound size={14} /> Create Free Access Code
            </Button>
          </div>
        </form>

        <div className={styles.tableWrap} style={{ marginTop: "1.25rem" }}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Code</th>
                <th>Book</th>
                <th>Usage</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {accessCodes.map((c) => (
                <tr key={c.id}>
                  <td>
                    <strong style={{ fontFamily: "monospace", letterSpacing: "0.06em" }}>{c.code}</strong>
                    {c.label && <div className={styles.mutedCell}>{c.label}</div>}
                  </td>
                  <td className={styles.mutedCell}>{c.book_title}</td>
                  <td className={styles.mutedCell}>
                    {c.used_count} / {c.max_uses ?? "∞"}
                    {c.expires_at && (
                      <div>Exp: {new Date(c.expires_at).toLocaleDateString()}</div>
                    )}
                  </td>
                  <td>
                    <Badge tone={c.is_active ? "success" : "neutral"}>
                      {c.is_active ? "Active" : "Paused"}
                    </Badge>
                  </td>
                  <td>
                    <div className={styles.inlineActions}>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => copyCode(c.code)}
                      >
                        <Copy size={13} /> Copy
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={isMutating}
                        onClick={() => handleToggleCode(c.id, !c.is_active)}
                      >
                        {c.is_active ? <Pause size={13} /> : <Play size={13} />}
                        {c.is_active ? "Pause" : "Activate"}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="danger"
                        disabled={isMutating}
                        onClick={() => handleDeleteCode(c.id)}
                      >
                        <Trash2 size={13} /> Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {accessCodes.length === 0 && (
                <tr>
                  <td colSpan={5} className={styles.mutedCell}>
                    No free access codes created yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
