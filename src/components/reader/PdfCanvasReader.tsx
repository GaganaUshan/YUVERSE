"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { Button } from "@/components/ui/Button";
import styles from "./PdfCanvasReader.module.css";

export interface PdfTocItem {
  id: string;
  title: string;
  pageNumber: number;
  level: number;
}

interface PdfCanvasReaderProps {
  pdfUrl: string;
  title: string;
  initialPage?: number;
  jumpTarget?: { page: number; nonce: number } | null;
  onPageChange?: (page: number, totalPages: number) => void;
  onTocLoaded?: (items: PdfTocItem[]) => void;
}

type PdfOutlineNode = {
  title?: string;
  dest?: string | unknown[] | null;
  items?: PdfOutlineNode[];
};

type PdfDocProxy = {
  numPages: number;
  getOutline: () => Promise<PdfOutlineNode[] | null>;
  getDestination: (id: string) => Promise<unknown[] | null>;
  getPageIndex: (ref: unknown) => Promise<number>;
  getPage: (pageNum: number) => Promise<{
    getViewport: (opts: { scale: number }) => { width: number; height: number };
    getTextContent: () => Promise<{ items: Array<{ str?: string; hasEOL?: boolean }> }>;
    render: (opts: {
      canvas: HTMLCanvasElement;
      canvasContext: CanvasRenderingContext2D;
      viewport: { width: number; height: number };
    }) => { promise: Promise<void>; cancel: () => void };
  }>;
  destroy: () => Promise<void>;
};

const CHAPTER_HEADING_RE =
  /^(prologue|epilogue|preface|foreword|introduction|afterword|interlude|appendix|acknowledg(?:e)?ments?|part\s+(?:[ivxlcdm]+|\d+|one|two|three|four|five|six|seven|eight|nine|ten)\b.*|chapter\s+(?:[ivxlcdm]+|\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty)\b.*)$/i;

async function extractPdfToc(doc: PdfDocProxy): Promise<PdfTocItem[]> {
  const results: PdfTocItem[] = [];

  // 1. Primary: Read embedded PDF Outline / Bookmarks tree
  try {
    const outline = await doc.getOutline();
    if (outline && outline.length > 0) {
      let counter = 0;
      const walk = async (nodes: PdfOutlineNode[], level: number) => {
        for (const node of nodes) {
          const rawTitle = (node.title ?? "").trim();
          let pageNum: number | null = null;
          try {
            let destArr: unknown[] | null = null;
            if (typeof node.dest === "string") {
              destArr = await doc.getDestination(node.dest);
            } else if (Array.isArray(node.dest)) {
              destArr = node.dest;
            }
            if (destArr && destArr[0]) {
              const idx = await doc.getPageIndex(destArr[0]);
              if (Number.isInteger(idx) && idx >= 0) {
                pageNum = idx + 1;
              }
            }
          } catch {
            // Skip unresolved outline destination
          }
          if (rawTitle && pageNum !== null) {
            counter += 1;
            results.push({
              id: `outline-${counter}-${pageNum}`,
              title: rawTitle,
              pageNumber: pageNum,
              level,
            });
          }
          if (node.items && node.items.length > 0) {
            await walk(node.items, Math.min(level + 1, 2));
          }
        }
      };
      await walk(outline, 0);
      if (results.length > 0) return results;
    }
  } catch {
    // Fall through to text-heading scan
  }

  // 2. Fallback: Scan top lines of pages for Chapter / Prologue / Epilogue / Part headings
  const scanLimit = Math.min(doc.numPages, 250);
  const seenKeys = new Set<string>();

  for (let p = 1; p <= scanLimit; p++) {
    try {
      const page = await doc.getPage(p);
      const textContent = await page.getTextContent();
      const lines: string[] = [];
      let currentLine = "";

      for (const item of textContent.items) {
        const piece = (item.str ?? "").trim();
        if (piece) {
          currentLine = currentLine ? `${currentLine} ${piece}` : piece;
        }
        if (item.hasEOL && currentLine) {
          lines.push(currentLine.trim());
          currentLine = "";
          if (lines.length >= 10) break;
        }
      }
      if (currentLine && lines.length < 10) {
        lines.push(currentLine.trim());
      }

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i]!;
        if (line.length > 90) continue;
        if (CHAPTER_HEADING_RE.test(line)) {
          let label = line;
          const nextLine = lines[i + 1];
          // If line is just "Chapter 1" and next line is a short title, pair them nicely
          if (
            nextLine &&
            nextLine.length >= 2 &&
            nextLine.length <= 64 &&
            !CHAPTER_HEADING_RE.test(nextLine) &&
            !/^\d+$/.test(nextLine) &&
            line.length <= 22
          ) {
            label = `${line} — ${nextLine}`;
          }
          const dedupeKey = `${p}:${label.toLowerCase()}`;
          if (!seenKeys.has(dedupeKey)) {
            seenKeys.add(dedupeKey);
            results.push({
              id: `scan-${p}-${results.length}`,
              title: label,
              pageNumber: p,
              level: 0,
            });
          }
          break;
        }
      }
    } catch {
      // Continue scanning remaining pages
    }
  }

  if (results.length > 0) return results;

  // 3. Final fallback for scanned/unstructured PDFs: clean page landmarks
  const step = doc.numPages <= 20 ? 2 : doc.numPages <= 80 ? 5 : 10;
  for (let p = 1; p <= doc.numPages; p += step) {
    results.push({
      id: `page-${p}`,
      title: p === 1 ? "Cover / Page 1" : `Page ${p}`,
      pageNumber: p,
      level: 0,
    });
  }
  return results;
}

export function PdfCanvasReader({
  pdfUrl,
  title,
  initialPage = 1,
  jumpTarget,
  onPageChange,
  onTocLoaded,
}: PdfCanvasReaderProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pdfDocRef = useRef<PdfDocProxy | null>(null);
  const renderTaskRef = useRef<{ cancel: () => void } | null>(null);
  const touchStartXRef = useRef<number | null>(null);

  const [numPages, setNumPages] = useState<number>(0);
  const [pageNumber, setPageNumber] = useState<number>(Math.max(1, initialPage));
  const [zoomMultiplier, setZoomMultiplier] = useState<number>(1);
  const [loadingDoc, setLoadingDoc] = useState<boolean>(true);
  const [renderingPage, setRenderingPage] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Load PDF document client-side with self-hosted PDF.js worker
  useEffect(() => {
    let cancelled = false;
    setLoadingDoc(true);
    setError(null);

    async function loadPdf() {
      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

        const loadingTask = pdfjs.getDocument({
          url: pdfUrl,
          withCredentials: false,
        });

        const doc = (await loadingTask.promise) as unknown as PdfDocProxy;
        if (cancelled) {
          await doc.destroy().catch(() => {});
          return;
        }

        pdfDocRef.current = doc;
        setNumPages(doc.numPages);
        setPageNumber((prev) => Math.min(Math.max(1, prev), doc.numPages));
        setLoadingDoc(false);

        // Extract real PDF chapters/topics in background for the Contents sidebar
        extractPdfToc(doc).then((items) => {
          if (!cancelled) {
            onTocLoaded?.(items);
          }
        });
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load this PDF right now. Please refresh or try again.",
          );
          setLoadingDoc(false);
        }
      }
    }

    loadPdf();

    return () => {
      cancelled = true;
      renderTaskRef.current?.cancel();
      if (pdfDocRef.current) {
        pdfDocRef.current.destroy().catch(() => {});
        pdfDocRef.current = null;
      }
    };
  }, [pdfUrl, onTocLoaded]);

  // Respond to external Contents sidebar jumps
  useEffect(() => {
    if (!jumpTarget || numPages === 0) return;
    const clamped = Math.min(Math.max(1, jumpTarget.page), numPages);
    setPageNumber(clamped);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [jumpTarget, numPages]);

  // Render active page onto HiDPI canvas (crisp on Android/iOS/Desktop)
  const renderCurrentPage = useCallback(async () => {
    const doc = pdfDocRef.current;
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!doc || !canvas || !container || numPages === 0) return;

    renderTaskRef.current?.cancel();
    setRenderingPage(true);

    try {
      const page = await doc.getPage(pageNumber);
      const baseViewport = page.getViewport({ scale: 1 });
      const availableWidth = Math.max(280, container.clientWidth - 16);
      const fitScale = Math.min(availableWidth / baseViewport.width, 2.2);
      const cssScale = Math.max(0.5, fitScale * zoomMultiplier);

      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      const cssViewport = page.getViewport({ scale: cssScale });
      const hiDpiViewport = page.getViewport({ scale: cssScale * dpr });

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      canvas.width = Math.floor(hiDpiViewport.width);
      canvas.height = Math.floor(hiDpiViewport.height);
      canvas.style.width = `${Math.floor(cssViewport.width)}px`;
      canvas.style.height = `${Math.floor(cssViewport.height)}px`;

      const task = page.render({
        canvas,
        canvasContext: ctx,
        viewport: hiDpiViewport,
      });
      renderTaskRef.current = task;
      await task.promise;
    } catch (err) {
      // Ignore intentional cancellation when user flips pages quickly
      if (!(err instanceof Error && err.name === "RenderingCancelledException")) {
        console.error("[Yuverse PDF Reader] Render error:", err);
      }
    } finally {
      setRenderingPage(false);
    }
  }, [numPages, pageNumber, zoomMultiplier]);

  useEffect(() => {
    renderCurrentPage();
  }, [renderCurrentPage]);

  // Re-fit smoothly on screen rotation / resize
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    function onResize() {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        renderCurrentPage();
      }, 160);
    }
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      if (timer) clearTimeout(timer);
    };
  }, [renderCurrentPage]);

  // Notify parent for reading progress persistence
  useEffect(() => {
    if (numPages > 0) {
      onPageChange?.(pageNumber, numPages);
    }
  }, [pageNumber, numPages, onPageChange]);

  const goPrev = useCallback(() => {
    setPageNumber((p) => {
      const next = Math.max(1, p - 1);
      if (next !== p) window.scrollTo({ top: 0, behavior: "smooth" });
      return next;
    });
  }, []);

  const goNext = useCallback(() => {
    setPageNumber((p) => {
      const next = Math.min(numPages || 1, p + 1);
      if (next !== p) window.scrollTo({ top: 0, behavior: "smooth" });
      return next;
    });
  }, [numPages]);

  // Keyboard arrow navigation
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "ArrowLeft") goPrev();
      if (e.key === "ArrowRight") goNext();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goPrev, goNext]);

  function handleTouchStart(e: React.TouchEvent) {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  }

  function handleTouchEnd(e: React.TouchEvent) {
    if (touchStartXRef.current === null || zoomMultiplier > 1.05) return;
    const endX = e.changedTouches[0]?.clientX;
    if (endX === undefined) return;
    const delta = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (delta > 60) goPrev();
    if (delta < -60) goNext();
  }

  if (error) {
    return (
      <div className={styles.errorBox}>
        <p className={styles.errorTitle}>Could not display PDF inline</p>
        <p className={styles.errorText}>{error}</p>
        <div className={styles.errorActions}>
          <Button type="button" variant="primary" size="sm" onClick={() => window.location.reload()}>
            Retry
          </Button>
          <Button href={pdfUrl} target="_blank" rel="noopener noreferrer" variant="outline" size="sm">
            Open PDF in Browser
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.wrapper} aria-label={`${title} PDF Reader`}>
      {/* Top PDF Controls */}
      <div className={styles.controlsBar}>
        <div className={styles.pageGroup}>
          <Button type="button" variant="outline" size="sm" disabled={pageNumber <= 1 || loadingDoc} onClick={goPrev}>
            <ArrowLeft size={14} /> Prev
          </Button>
          <span className={styles.pageLabel}>
            Page{" "}
            <input
              type="number"
              min={1}
              max={Math.max(1, numPages)}
              value={pageNumber}
              aria-label="Jump to page number"
              className={styles.pageInput}
              onChange={(e) => {
                const v = Number.parseInt(e.target.value, 10);
                if (!Number.isNaN(v) && v >= 1 && v <= numPages) {
                  setPageNumber(v);
                }
              }}
            />{" "}
            of {numPages || "—"}
          </span>
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={pageNumber >= numPages || loadingDoc}
            onClick={goNext}
          >
            Next <ArrowRight size={14} />
          </Button>
        </div>

        <div className={styles.zoomGroup}>
          <button
            type="button"
            className={styles.toolBtn}
            onClick={() => setZoomMultiplier((z) => Math.max(0.7, Number((z - 0.15).toFixed(2))))}
            aria-label="Zoom out"
          >
            <ZoomOut size={15} />
          </button>
          <span className={styles.zoomLabel}>{Math.round(zoomMultiplier * 100)}%</span>
          <button
            type="button"
            className={styles.toolBtn}
            onClick={() => setZoomMultiplier((z) => Math.min(2.2, Number((z + 0.15).toFixed(2))))}
            aria-label="Zoom in"
          >
            <ZoomIn size={15} />
          </button>
          {zoomMultiplier !== 1 && (
            <button
              type="button"
              className={styles.toolBtn}
              onClick={() => setZoomMultiplier(1)}
              aria-label="Reset zoom"
              title="Reset zoom"
            >
              <RotateCcw size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Canvas Stage (Swipeable on Android & iOS) */}
      <div
        ref={containerRef}
        className={styles.stage}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {loadingDoc ? (
          <div className={styles.loadingBox}>
            <div className={styles.spinner} />
            <p>Loading digital edition…</p>
          </div>
        ) : (
          <div className={styles.canvasFrame}>
            <canvas ref={canvasRef} className={styles.canvas} />
            {renderingPage && <div className={styles.pageOverlay}>Rendering page…</div>}
          </div>
        )}
      </div>

      {/* Bottom Page Navigation */}
      {numPages > 1 && (
        <div className={styles.bottomBar}>
          <Button type="button" variant="outline" size="sm" disabled={pageNumber <= 1} onClick={goPrev}>
            <ArrowLeft size={14} /> Previous Page
          </Button>
          <span className={styles.pageHint}>
            {pageNumber} / {numPages} • Swipe or tap to turn pages
          </span>
          <Button type="button" variant="primary" size="sm" disabled={pageNumber >= numPages} onClick={goNext}>
            Next Page <ArrowRight size={14} />
          </Button>
        </div>
      )}
    </div>
  );
}
