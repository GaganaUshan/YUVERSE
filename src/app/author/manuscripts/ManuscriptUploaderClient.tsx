"use client";

import { useState, type ChangeEvent } from "react";
import { UploadCloud } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Select } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import styles from "@/components/dashboards/AdminCommon.module.css";

export function ManuscriptUploaderClient({
  books,
}: {
  books: Array<{ id: string; label: string }>;
}) {
  const { pushToast } = useToast();
  const [bookId, setBookId] = useState(books[0]?.id ?? "");
  const [fileType, setFileType] = useState<"manuscript_draft" | "preview_pdf" | "preview_epub">(
    "manuscript_draft",
  );
  const [uploading, setUploading] = useState(false);

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !bookId) return;

    setUploading(true);
    try {
      const signRes = await fetch("/api/author/manuscripts/sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookId,
          fileType,
          filename: file.name,
          mimeType: file.type || "application/pdf",
          fileSizeBytes: file.size,
        }),
      });

      const signJson = await signRes.json();
      if (!signRes.ok || !signJson.data?.signedUrl) {
        pushToast({
          tone: "error",
          title: "Upload Signing Blocked",
          description: signJson.error?.message ?? "Unable to sign private manuscript upload.",
        });
        return;
      }

      const putRes = await fetch(signJson.data.signedUrl as string, {
        method: "PUT",
        headers: { "Content-Type": file.type || "application/pdf" },
        body: file,
      });

      if (!putRes.ok) {
        pushToast({
          tone: "error",
          title: "Upload Failed",
          description: "Could not upload file to private Supabase Storage.",
        });
        return;
      }

      pushToast({
        tone: "success",
        title: "Manuscript Uploaded",
        description: `${file.name} uploaded to private storage and queued for editorial review.`,
      });
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  return (
    <Card variant="surface" padding="lg">
      <h2 className={styles.sectionTitle}>Upload to Private Supabase Storage</h2>
      <p className={styles.mutedCell} style={{ marginBottom: "1rem" }}>
        Files are stored strictly in private buckets (<code>manuscript-drafts</code> or{" "}
        <code>book-previews</code>) and isolated by author ownership RLS.
      </p>
      <div className={styles.formGrid}>
        <Select
          id="ms-book"
          label="Target Publication"
          value={bookId}
          onChange={(e) => setBookId(e.target.value)}
          options={
            books.length > 0
              ? books.map((b) => ({ value: b.id, label: b.label }))
              : [{ value: "", label: "Create a draft book first" }]
          }
        />
        <Select
          id="ms-type"
          label="Deliverable Type"
          value={fileType}
          onChange={(e) =>
            setFileType(e.target.value as "manuscript_draft" | "preview_pdf" | "preview_epub")
          }
          options={[
            { value: "manuscript_draft", label: "Full Manuscript Draft (PDF / EPUB / DOCX)" },
            { value: "preview_pdf", label: "Independent Preview PDF (Max 5 Chapters)" },
            { value: "preview_epub", label: "Independent Preview EPUB (Max 5 Chapters)" },
          ]}
        />
        <div className={styles.fullSpan}>
          <label>
            <input
              type="file"
              accept=".pdf,.epub,.docx"
              onChange={handleFileChange}
              disabled={uploading || !bookId}
              style={{ display: "none" }}
            />
            <Button
              type="button"
              variant="primary"
              isLoading={uploading}
              disabled={!bookId}
              onClick={(e) => {
                const input = e.currentTarget.parentElement?.querySelector("input");
                input?.click();
              }}
            >
              <UploadCloud size={16} /> Select Manuscript File
            </Button>
          </label>
        </div>
      </div>
    </Card>
  );
}
