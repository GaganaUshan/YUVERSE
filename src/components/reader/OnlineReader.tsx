"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  List,
  Lock,
  Minus,
  Plus,
  ShoppingBag,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { useToast } from "@/components/ui/Toast";
import { DownloadFileButton } from "./DownloadFileButton";
import { PdfCanvasReader, type PdfTocItem } from "./PdfCanvasReader";
import { RedeemCodeBox } from "./RedeemCodeBox";
import { createBookmarkAction } from "@/services/reader/actions";
import { formatCurrency } from "@/lib/utils/format";
import type { ReaderBookSession } from "@/services/reader/queries";
import type { ReaderTheme } from "@/types/domain";
import styles from "./OnlineReader.module.css";

export function OnlineReader({ session }: { session: ReaderBookSession }) {
  const { pushToast } = useToast();
  const [chapterIndex, setChapterIndex] = useState(() => {
    const idx = session.chapters.findIndex(
      (c) => c.chapter_number === session.initialChapterNumber,
    );
    return idx >= 0 ? idx : 0;
  });
  const [theme, setTheme] = useState<ReaderTheme>(session.readerTheme);
  const [fontSize, setFontSize] = useState<number>(session.readerFontSize);
  const [tocOpen, setTocOpen] = useState(false);
  const [bookmarkNote, setBookmarkNote] = useState("");
  const [bookmarkOpen, setBookmarkOpen] = useState(false);
  const [isSavingBm, startBmTransition] = useTransition();
  const [pdfProgressPct, setPdfProgressPct] = useState<number>(0);
  const [currentPdfPage, setCurrentPdfPage] = useState<number>(Math.max(1, session.initialChapterNumber));
  const [pdfToc, setPdfToc] = useState<PdfTocItem[]>([]);
  const [pdfJumpTarget, setPdfJumpTarget] = useState<{ page: number; nonce: number } | null>(null);

  const currentChapter = session.chapters[chapterIndex];
  const isPdfMode = Boolean(session.pdfUrl && (!currentChapter || session.chapters.length === 0));
  const totalAvailable = session.chapters.length;
  const percentComplete = isPdfMode
    ? pdfProgressPct
    : totalAvailable > 0
      ? Math.round(((chapterIndex + 1) / totalAvailable) * 100)
      : 0;
  const isLastPreviewChapter = !session.hasEntitlement && chapterIndex === totalAvailable - 1;

  const handleTocLoaded = useCallback((items: PdfTocItem[]) => {
    setPdfToc(items);
  }, []);

  const handlePdfPageChange = useCallback(
    (page: number, totalPages: number) => {
      setCurrentPdfPage(page);
      const pct = totalPages > 0 ? Math.round((page / totalPages) * 100) : 0;
      setPdfProgressPct(pct);
      if (!session.isAuthenticated) return;
      fetch("/api/reader/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookId: session.bookId,
          currentChapterNumber: page,
          scrollOffset: 0,
          percentComplete: pct,
        }),
      }).catch(() => {});
    },
    [session.isAuthenticated, session.bookId],
  );

  // Determine active PDF chapter/topic based on currentPdfPage
  const activePdfTocId = (() => {
    let activeId: string | null = null;
    for (const item of pdfToc) {
      if (item.pageNumber <= currentPdfPage) {
        activeId = item.id;
      }
    }
    return activeId;
  })();

  // Persist reading progress automatically for authenticated readers
  useEffect(() => {
    if (!session.isAuthenticated || !currentChapter) return;
    const controller = new AbortController();
    fetch("/api/reader/progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        bookId: session.bookId,
        currentChapterNumber: currentChapter.chapter_number,
        scrollOffset: 0,
        percentComplete,
      }),
      signal: controller.signal,
    }).catch(() => {});

    return () => controller.abort();
  }, [session.isAuthenticated, session.bookId, currentChapter, percentComplete]);

  function handleSaveBookmark() {
    const bookmarkTargetNumber = isPdfMode
      ? currentPdfPage
      : currentChapter?.chapter_number;
    if (!bookmarkTargetNumber) return;
    if (!session.isAuthenticated) {
      pushToast({
        tone: "info",
        title: "Sign In Required",
        description: "Sign in to save personal bookmarks across devices.",
      });
      return;
    }

    startBmTransition(async () => {
      const fd = new FormData();
      fd.set("bookId", session.bookId);
      fd.set("chapterNumber", String(bookmarkTargetNumber));
      fd.set("note", bookmarkNote);
      const res = await createBookmarkAction(fd);
      pushToast({
        tone: res.success ? "success" : "error",
        title: res.success ? "Bookmark Saved" : "Could Not Save",
        description: res.message,
      });
      if (res.success) {
        setBookmarkNote("");
        setBookmarkOpen(false);
      }
    });
  }

  return (
    <div className={styles.shell} data-reader-theme={theme}>
      {/* Progress Bar */}
      <div className={styles.progressTrack} aria-hidden="true">
        <div className={styles.progressFill} style={{ width: `${percentComplete}%` }} />
      </div>

      {/* Top Reader Toolbar */}
      <header className={styles.toolbar}>
        <div className={styles.toolbarLeft}>
          <Link href={`/books/${session.slug}`} className={styles.iconBtn} aria-label="Back to book">
            <ArrowLeft size={18} />
          </Link>
          <button
            type="button"
            className={styles.iconBtn}
            onClick={() => setTocOpen(true)}
            aria-label="Open chapter list"
          >
            <List size={18} />
          </button>
          <div className={styles.titleBlock}>
            <p className={styles.bookTitle}>{session.title}</p>
            <p className={styles.metaSub}>
              {session.hasEntitlement ? "Full Edition" : "Free Preview (Up to 5 Chapters)"} •{" "}
              {percentComplete}%
            </p>
          </div>
        </div>

        <div className={styles.toolbarRight}>
          <div className={styles.fontControls} aria-label="Font size controls">
            <button
              type="button"
              className={styles.iconBtn}
              onClick={() => setFontSize((s) => Math.max(14, s - 2))}
              aria-label="Decrease font size"
            >
              <Minus size={15} />
            </button>
            <span className={styles.fontReadout}>{fontSize}px</span>
            <button
              type="button"
              className={styles.iconBtn}
              onClick={() => setFontSize((s) => Math.min(28, s + 2))}
              aria-label="Increase font size"
            >
              <Plus size={15} />
            </button>
          </div>

          <div className={styles.themeSwitcher} role="group" aria-label="Reading theme">
            {(["midnight", "dark", "light"] as const).map((t) => (
              <button
                key={t}
                type="button"
                className={`${styles.themePill} ${theme === t ? styles.themePillActive : ""}`}
                onClick={() => setTheme(t)}
              >
                {t}
              </button>
            ))}
          </div>

          <button
            type="button"
            className={styles.iconBtn}
            onClick={() => setBookmarkOpen((o) => !o)}
            aria-label="Bookmark chapter"
          >
            <Bookmark size={17} />
          </button>
        </div>
      </header>

      {/* Bookmark Popover */}
      {bookmarkOpen && (currentChapter || isPdfMode) && (
        <div className={styles.bookmarkBar}>
          <div className={styles.bookmarkInner}>
            <span>
              Bookmark {isPdfMode ? `Page ${currentPdfPage}` : currentChapter?.title}:
            </span>
            <input
              type="text"
              value={bookmarkNote}
              onChange={(e) => setBookmarkNote(e.target.value)}
              placeholder="Optional note..."
              className={styles.bookmarkInput}
            />
            <Button size="sm" variant="primary" isLoading={isSavingBm} onClick={handleSaveBookmark}>
              Save
            </Button>
          </div>
        </div>
      )}

      {/* Chapter Drawer */}
      {tocOpen && (
        <div className={styles.drawerBackdrop} onClick={() => setTocOpen(false)}>
          <aside className={styles.drawer} onClick={(e) => e.stopPropagation()}>
            <div className={styles.drawerHead}>
              <h2 className={styles.drawerTitle}>Contents</h2>
              <button
                type="button"
                className={styles.iconBtn}
                onClick={() => setTocOpen(false)}
                aria-label="Close chapters"
              >
                <X size={18} />
              </button>
            </div>
            <div className={styles.drawerList}>
              {isPdfMode ? (
                pdfToc.length > 0 ? (
                  pdfToc.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      style={{ paddingLeft: `${12 + item.level * 14}px` }}
                      className={`${styles.chapterItem} ${item.id === activePdfTocId ? styles.chapterItemActive : ""}`}
                      onClick={() => {
                        setPdfJumpTarget({ page: item.pageNumber, nonce: Date.now() });
                        setTocOpen(false);
                      }}
                    >
                      <span style={{ textAlign: "left" }}>{item.title}</span>
                      <Badge tone="neutral">p. {item.pageNumber}</Badge>
                    </button>
                  ))
                ) : (
                  <div className={styles.lockedHint}>
                    <span>Scanning book chapters &amp; topics…</span>
                  </div>
                )
              ) : (
                session.chapters.map((ch, idx) => (
                  <button
                    key={ch.id}
                    type="button"
                    className={`${styles.chapterItem} ${idx === chapterIndex ? styles.chapterItemActive : ""}`}
                    onClick={() => {
                      setChapterIndex(idx);
                      setTocOpen(false);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                  >
                    <span>{ch.title}</span>
                    {ch.is_preview && !session.hasEntitlement && <Badge tone="gold">Preview</Badge>}
                  </button>
                ))
              )}
              {!session.hasEntitlement && (
                <div className={styles.lockedHint}>
                  <Lock size={15} />
                  <span>Remaining chapters unlock upon verified purchase or access code.</span>
                </div>
              )}
            </div>

            {session.hasEntitlement && session.downloadFiles.length > 0 && (
              <div className={styles.downloadBox}>
                <p className={styles.downloadLabel}>Offline Editions</p>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                  {session.downloadFiles.map((f) => (
                    <DownloadFileButton
                      key={f.id}
                      bookFileId={f.id}
                      label={f.file_type === "full_pdf" ? "Download PDF" : "Download EPUB"}
                    />
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* Main Reading Canvas */}
      <main className={styles.canvas}>
        {session.pdfUrl && (!currentChapter || session.chapters.length === 0) ? (
          <section className={styles.article} style={{ maxWidth: 960, width: "100%" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "0.75rem", marginBottom: "1rem" }}>
              <div>
                <p className={styles.chapterEyebrow}>
                  <BookOpen size={14} />{" "}
                  {session.pdfKind === "full" ? "COMPLETE DIGITAL EDITION (PDF)" : "FREE PREVIEW EDITION (PDF)"}
                </p>
                <h1 className={styles.chapterTitle} style={{ marginBottom: 0 }}>{session.title}</h1>
              </div>
              {session.hasEntitlement && session.downloadFiles.length > 0 && (
                <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                  {session.downloadFiles.map((f) => (
                    <DownloadFileButton
                      key={f.id}
                      bookFileId={f.id}
                      label={f.file_type === "full_pdf" ? "Download PDF" : "Download EPUB"}
                    />
                  ))}
                </div>
              )}
            </div>
            <PdfCanvasReader
              pdfUrl={session.pdfUrl}
              title={session.title}
              initialPage={session.initialChapterNumber}
              jumpTarget={pdfJumpTarget}
              onPageChange={handlePdfPageChange}
              onTocLoaded={handleTocLoaded}
            />
          </section>
        ) : currentChapter ? (
          <article className={styles.article}>
            <p className={styles.chapterEyebrow}>
              <BookOpen size={14} /> CHAPTER {currentChapter.chapter_number}
            </p>
            <h1 className={styles.chapterTitle}>{currentChapter.title}</h1>
            <div className={styles.prose} style={{ fontSize: `${fontSize}px` }}>
              {currentChapter.content.split("\n\n").map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
          </article>
        ) : (
          <div className={styles.article}>
            <h1 className={styles.chapterTitle}>Preview Coming Soon</h1>
            <p>
              No free preview file or chapters have been published for this title yet. If you have
              a free access code or purchased this book, unlock the full edition below.
            </p>
          </div>
        )}

        {/* Post-Chapter-5 or Locked Book Purchase & Free Access Code Wall */}
        {(isLastPreviewChapter || (!session.hasEntitlement && (!currentChapter || session.pdfKind === "preview"))) && (
          <section className={styles.purchaseWall} aria-label="Purchase or unlock full edition">
            <p className={styles.wallEyebrow}>✦ UNLOCK FULL EDITION ✦</p>
            <h2 className={styles.wallTitle}>Continue Reading {session.title}</h2>
            <p className={styles.wallCopy}>
              Unlock the complete online PDF &amp; chapter edition plus private offline downloads.
            </p>
            <p className={styles.wallPrice}>
              {session.priceLkr !== null ? formatCurrency(session.priceLkr, "LKR") : "—"}
              <span> • </span>
              {session.priceUsd !== null ? formatCurrency(session.priceUsd, "USD") : "—"}
            </p>
            <div className={styles.wallActions}>
              <Button href={`/books/${session.slug}`} variant="primary" size="lg">
                <ShoppingBag size={16} /> Purchase Full Edition
              </Button>
              {!session.isAuthenticated && (
                <Button href={`/login?redirect=/read/${session.slug}`} variant="outline" size="lg">
                  Sign In if Already Purchased
                </Button>
              )}
            </div>
            <div style={{ maxWidth: 460, width: "100%", margin: "1.5rem auto 0", textAlign: "left" }}>
              <RedeemCodeBox
                bookId={session.bookId}
                redirectAfterUnlock="refresh"
                title="Have a Free Access Code?"
                description="Enter your code to unlock the full book right here without paying."
              />
            </div>
          </section>
        )}

        {/* Chapter Navigation Footer (text chapters mode only) */}
        {!isPdfMode && totalAvailable > 0 && (
          <nav className={styles.chapterFooter} aria-label="Chapter navigation">
            <Button
              variant="outline"
              disabled={chapterIndex <= 0}
              onClick={() => {
                setChapterIndex((i) => Math.max(0, i - 1));
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            >
              <ArrowLeft size={15} /> Previous Chapter
            </Button>
            <span className={styles.pageCounter}>
              {chapterIndex + 1} / {Math.max(1, totalAvailable)}
            </span>
            <Button
              variant="primary"
              disabled={chapterIndex >= totalAvailable - 1}
              onClick={() => {
                setChapterIndex((i) => Math.min(totalAvailable - 1, i + 1));
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            >
              Next Chapter <ArrowRight size={15} />
            </Button>
          </nav>
        )}
      </main>
    </div>
  );
}
