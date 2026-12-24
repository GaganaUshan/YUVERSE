"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Link2, MessageCircle, Share2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import styles from "./ShareButton.module.css";

interface ShareButtonProps {
  title: string;
  text?: string;
  path: string;
}

export function ShareButton({ title, text, path }: ShareButtonProps) {
  const { pushToast } = useToast();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    function onDocClick(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [open]);

  function getShareUrl(): string {
    if (typeof window !== "undefined") {
      return `${window.location.origin}${path}`;
    }
    return `https://yuverse-books.vercel.app${path}`;
  }

  async function handlePrimaryClick() {
    const url = getShareUrl();
    const shareText = text || `Explore "${title}" on Yuverse`;

    // Use native mobile share sheet when supported (Android / iOS)
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ title, text: shareText, url });
        return;
      } catch {
        // User cancelled or browser fell back — open custom menu instead
      }
    }

    setOpen((v) => !v);
  }

  async function handleCopy() {
    const url = getShareUrl();
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      pushToast({ tone: "success", title: "Link Copied", description: "Share link copied to clipboard." });
      setTimeout(() => {
        setCopied(false);
        setOpen(false);
      }, 1200);
    } catch {
      pushToast({ tone: "error", title: "Copy Failed", description: url });
    }
  }

  function openSocial(kind: "whatsapp" | "facebook" | "x") {
    const url = encodeURIComponent(getShareUrl());
    const msg = encodeURIComponent(text ? `${text} — ${getShareUrl()}` : `Check out "${title}" on Yuverse: ${getShareUrl()}`);
    const shareMap = {
      whatsapp: `https://wa.me/?text=${msg}`,
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${url}`,
      x: `https://twitter.com/intent/tweet?text=${encodeURIComponent(text || `Explore "${title}" on Yuverse`)}&url=${url}`,
    };
    window.open(shareMap[kind], "_blank", "noopener,noreferrer");
    setOpen(false);
  }

  return (
    <div ref={wrapRef} className={styles.wrap}>
      <Button type="button" variant="outline" size="sm" onClick={handlePrimaryClick}>
        <Share2 size={14} /> Share
      </Button>

      {open && (
        <div className={styles.menu} role="menu" aria-label={`Share ${title}`}>
          <button type="button" role="menuitem" className={styles.item} onClick={handleCopy}>
            {copied ? <Check size={14} className={styles.goldIcon} /> : <Link2 size={14} />}
            <span>{copied ? "Copied!" : "Copy Link"}</span>
          </button>
          <button
            type="button"
            role="menuitem"
            className={styles.item}
            onClick={() => openSocial("whatsapp")}
          >
            <MessageCircle size={14} />
            <span>WhatsApp</span>
          </button>
          <button
            type="button"
            role="menuitem"
            className={styles.item}
            onClick={() => openSocial("facebook")}
          >
            <Share2 size={14} />
            <span>Facebook</span>
          </button>
          <button
            type="button"
            role="menuitem"
            className={styles.item}
            onClick={() => openSocial("x")}
          >
            <Share2 size={14} />
            <span>X / Twitter</span>
          </button>
        </div>
      )}
    </div>
  );
}
