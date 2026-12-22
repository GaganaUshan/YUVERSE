"use client";

import { useState, type ChangeEvent } from "react";
import { UploadCloud, Copy, Check } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Select } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import styles from "@/components/dashboards/AdminCommon.module.css";

const FOLDER_OPTIONS = [
  { value: "yuverse/covers", label: "Book Covers (yuverse/covers)" },
  { value: "yuverse/characters", label: "Character Portraits (yuverse/characters)" },
  { value: "yuverse/authors", label: "Author Portraits (yuverse/authors)" },
  { value: "yuverse/banners", label: "Universe & Site Banners (yuverse/banners)" },
  { value: "yuverse/promo", label: "Promotional Artwork (yuverse/promo)" },
];

export function CloudinaryUploader() {
  const { pushToast } = useToast();
  const [folder, setFolder] = useState("yuverse/covers");
  const [uploading, setUploading] = useState(false);
  const [uploadedUrls, setUploadedUrls] = useState<string[]>([]);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);

  async function handleFileSelect(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      pushToast({
        tone: "error",
        title: "Invalid File Type",
        description: "Cloudinary public media only accepts image files (PNG, JPEG, WebP).",
      });
      return;
    }

    setUploading(true);
    try {
      const signRes = await fetch("/api/media/cloudinary/sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folder }),
      });

      const signJson = await signRes.json();
      if (!signRes.ok) {
        pushToast({
          tone: "error",
          title: "Upload Signing Blocked",
          description: signJson.error?.message ?? "Unable to sign upload.",
        });
        return;
      }

      const { apiKey, timestamp, signature, uploadUrl } = signJson.data;
      const uploadForm = new FormData();
      uploadForm.append("file", file);
      uploadForm.append("api_key", apiKey);
      uploadForm.append("timestamp", String(timestamp));
      uploadForm.append("signature", signature);
      uploadForm.append("folder", folder);

      const cldRes = await fetch(uploadUrl, { method: "POST", body: uploadForm });
      const cldJson = await cldRes.json();

      if (!cldRes.ok || !cldJson.secure_url) {
        pushToast({
          tone: "error",
          title: "Cloudinary Upload Failed",
          description: cldJson.error?.message ?? "Please verify Cloudinary credentials.",
        });
        return;
      }

      setUploadedUrls((prev) => [cldJson.secure_url as string, ...prev]);
      pushToast({
        tone: "success",
        title: "Artwork Uploaded",
        description: "Signed upload completed. Copy the secure CDN URL below.",
      });
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function copyUrl(url: string) {
    await navigator.clipboard.writeText(url);
    setCopiedUrl(url);
    window.setTimeout(() => setCopiedUrl(null), 2000);
  }

  return (
    <div className={styles.sectionStack}>
      <Card variant="surface" padding="md">
        <h2 className={styles.sectionTitle}>Signed Public Media Upload</h2>
        <p className={styles.mutedCell} style={{ marginBottom: "1rem" }}>
          Public book covers, portraits, and banners are uploaded directly to Cloudinary using
          short-lived server-signed parameters. Private manuscripts must never be uploaded here.
        </p>
        <div className={styles.formGrid}>
          <Select
            id="media-folder"
            label="Target Cloudinary Folder"
            value={folder}
            onChange={(e) => setFolder(e.target.value)}
            options={FOLDER_OPTIONS}
          />
          <div style={{ display: "flex", alignItems: "flex-end" }}>
            <label style={{ width: "100%" }}>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleFileSelect}
                disabled={uploading}
                style={{ display: "none" }}
              />
              <Button
                type="button"
                variant="primary"
                fullWidth
                isLoading={uploading}
                onClick={(e) => {
                  const input = e.currentTarget.parentElement?.querySelector("input");
                  input?.click();
                }}
              >
                <UploadCloud size={16} /> Select Image to Upload
              </Button>
            </label>
          </div>
        </div>
      </Card>

      {uploadedUrls.length > 0 && (
        <Card variant="surface" padding="md">
          <h2 className={styles.sectionTitle}>Session Uploads</h2>
          <div className={styles.sectionStack}>
            {uploadedUrls.map((url) => (
              <div
                key={url}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "1rem",
                  padding: "0.75rem",
                  border: "1px solid var(--border-subtle)",
                  borderRadius: "var(--radius-md)",
                }}
              >
                <code style={{ fontSize: "0.75rem", wordBreak: "break-all" }}>{url}</code>
                <Button size="sm" variant="outline" onClick={() => copyUrl(url)}>
                  {copiedUrl === url ? <Check size={14} /> : <Copy size={14} />}
                  {copiedUrl === url ? "Copied" : "Copy URL"}
                </Button>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
