"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";

export function DownloadFileButton({
  bookFileId,
  label,
}: {
  bookFileId: string;
  label: string;
}) {
  const { pushToast } = useToast();
  const [loading, setLoading] = useState(false);

  async function handleDownload() {
    setLoading(true);
    try {
      const res = await fetch(`/api/reader/downloads/${bookFileId}`, { method: "POST" });
      const json = await res.json();
      if (!res.ok || !json.data?.signedUrl) {
        pushToast({
          tone: "error",
          title: "Download Unavailable",
          description: json.error?.message ?? "Unable to issue secure download link.",
        });
        return;
      }
      window.open(json.data.signedUrl as string, "_blank", "noopener,noreferrer");
      pushToast({
        tone: "success",
        title: "Secure Download Ready",
        description: `Link expires in ${json.data.expiresInSeconds} seconds.`,
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button size="sm" variant="outline" isLoading={loading} onClick={handleDownload}>
      <Download size={14} /> {label}
    </Button>
  );
}
