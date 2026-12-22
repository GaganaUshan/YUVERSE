"use client";

import { useRef, useState, type ChangeEvent } from "react";
import Image from "next/image";
import { ImagePlus, RefreshCw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import type { MediaFolder } from "@/lib/cloudinary/sign";
import styles from "./CloudinaryImageField.module.css";

interface CloudinaryImageFieldProps {
  id: string;
  name: string;
  label: string;
  folder: MediaFolder;
  defaultValue?: string;
  value?: string;
  onChange?: (url: string) => void;
  aspect?: "book" | "square" | "banner";
  error?: string;
}

export function CloudinaryImageField({
  id,
  name,
  label,
  folder,
  defaultValue = "",
  value,
  onChange,
  aspect = "book",
  error,
}: CloudinaryImageFieldProps) {
  const { pushToast } = useToast();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [internalUrl, setInternalUrl] = useState<string>(defaultValue);
  const [busy, setBusy] = useState(false);

  const currentUrl = value !== undefined ? value : internalUrl;

  function setUrl(next: string) {
    if (value === undefined) {
      setInternalUrl(next);
    }
    onChange?.(next);
  }

  async function destroyOldImage(oldUrl: string) {
    if (!oldUrl) return;
    await fetch("/api/media/cloudinary/destroy", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: oldUrl }),
    }).catch(() => {});
  }

  async function handleFileSelect(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      pushToast({
        tone: "error",
        title: "Invalid Image",
        description: "Please select a PNG, JPEG, or WebP image.",
      });
      e.target.value = "";
      return;
    }

    const previousUrl = currentUrl;
    setBusy(true);

    try {
      const signRes = await fetch("/api/media/cloudinary/sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folder }),
      });

      const signJson = await signRes.json();
      if (!signRes.ok || !signJson.data) {
        pushToast({
          tone: "error",
          title: "Upload Not Ready",
          description: signJson.error?.message ?? "Unable to sign Cloudinary upload.",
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
          title: "Upload Failed",
          description: cldJson.error?.message ?? "Cloudinary rejected the upload.",
        });
        return;
      }

      const newUrl = cldJson.secure_url as string;
      setUrl(newUrl);

      // Automatically remove the replaced image from Cloudinary so no orphan files remain
      if (previousUrl && previousUrl !== newUrl) {
        await destroyOldImage(previousUrl);
      }

      pushToast({
        tone: "success",
        title: previousUrl ? "Image Replaced" : "Image Uploaded",
        description: previousUrl
          ? "New image uploaded and previous Cloudinary image removed."
          : "Image uploaded securely to Cloudinary.",
      });
    } finally {
      setBusy(false);
      e.target.value = "";
    }
  }

  async function handleRemove() {
    if (!currentUrl) return;
    setBusy(true);
    try {
      await destroyOldImage(currentUrl);
      setUrl("");
      pushToast({
        tone: "info",
        title: "Image Removed",
        description: "Removed image from Cloudinary storage.",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>

      {/* Hidden input carries the managed Cloudinary URL into FormData */}
      <input type="hidden" name={name} value={currentUrl} />
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={handleFileSelect}
        disabled={busy}
        className={styles.fileInput}
      />

      <div className={styles.box}>
        {currentUrl ? (
          <div className={`${styles.previewWrap} ${styles[aspect]}`}>
            <Image
              src={currentUrl}
              alt={label}
              fill
              sizes="180px"
              className={styles.previewImg}
            />
          </div>
        ) : (
          <div className={`${styles.emptyPreview} ${styles[aspect]}`}>
            <ImagePlus size={22} />
            <span>No image uploaded</span>
          </div>
        )}

        <div className={styles.controls}>
          <Button
            type="button"
            size="sm"
            variant={currentUrl ? "outline" : "primary"}
            isLoading={busy}
            onClick={() => inputRef.current?.click()}
          >
            {currentUrl ? <RefreshCw size={14} /> : <ImagePlus size={14} />}
            {currentUrl ? "Replace Image" : "Upload Image"}
          </Button>

          {currentUrl && (
            <Button
              type="button"
              size="sm"
              variant="danger"
              disabled={busy}
              onClick={handleRemove}
            >
              <Trash2 size={14} /> Remove
            </Button>
          )}
          <p className={styles.hint}>
            PNG, JPEG, or WebP • Replacing automatically deletes the previous Cloudinary file.
          </p>
        </div>
      </div>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
