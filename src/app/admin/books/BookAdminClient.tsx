"use client";

import { useActionState, useRef, useState, useTransition } from "react";
import { FileText, Pencil, Plus, Tag, Trash2 } from "lucide-react";
import {
  deleteBookAction,
  quickCreateGenreAction,
  reviewBookStatusAction,
  upsertBookAction,
} from "@/services/cms/actions";
import { Card } from "@/components/ui/Card";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { CloudinaryImageField } from "@/components/ui/CloudinaryImageField";
import { Button } from "@/components/ui/Button";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { ConfirmDialog } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { formatCurrency, slugify } from "@/lib/utils/format";
import type { AdminAccessCodeRow, AdminBookFileRow, AdminBookRow } from "@/services/cms/queries";
import { UniverseSeriesFields } from "@/components/books/UniverseSeriesFields";
import { BookFilesAndCodesPanel } from "./BookFilesAndCodesPanel";
import styles from "@/components/dashboards/AdminCommon.module.css";

interface OptionItem {
  id: string;
  label: string;
}

const STATUS_TONE: Record<string, BadgeTone> = {
  published: "success",
  approved: "info",
  under_review: "warning",
  scheduled: "info",
  draft: "neutral",
  unpublished: "danger",
  archived: "danger",
};

interface BookFormState {
  id: string;
  title: string;
  subtitle: string;
  slug: string;
  primaryAuthorId: string;
  universeId: string;
  seriesId: string;
  seriesSequence: string;
  genreIds: string[];
  coverImageUrl: string;
  priceLkr: string;
  priceUsd: string;
  isbn: string;
  edition: string;
  language: string;
  pageCount: string;
  shortDescription: string;
  fullSynopsis: string;
  isFeatured: boolean;
}

const EMPTY_BOOK_FORM: BookFormState = {
  id: "",
  title: "",
  subtitle: "",
  slug: "",
  primaryAuthorId: "",
  universeId: "",
  seriesId: "",
  seriesSequence: "1",
  genreIds: [],
  coverImageUrl: "",
  priceLkr: "2450.00",
  priceUsd: "8.99",
  isbn: "",
  edition: "First Edition",
  language: "English",
  pageCount: "",
  shortDescription: "",
  fullSynopsis: "",
  isFeatured: false,
};

export function BookAdminClient({
  books,
  authors,
  universes,
  seriesList,
  genres: initialGenres,
  bookFiles,
  accessCodes,
}: {
  books: AdminBookRow[];
  authors: OptionItem[];
  universes: OptionItem[];
  seriesList: OptionItem[];
  genres: Array<{ id: string; name: string; slug: string }>;
  bookFiles: AdminBookFileRow[];
  accessCodes: AdminAccessCodeRow[];
}) {
  const { pushToast } = useToast();
  const formCardRef = useRef<HTMLDivElement | null>(null);
  const filesPanelRef = useRef<HTMLDivElement | null>(null);
  const [form, setForm] = useState<BookFormState>(EMPTY_BOOK_FORM);
  const [genreList, setGenreList] = useState(initialGenres);
  const [newGenreName, setNewGenreName] = useState("");
  const [selectedFileBookId, setSelectedFileBookId] = useState<string>(books[0]?.id ?? "");
  const [archiveTarget, setArchiveTarget] = useState<AdminBookRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminBookRow | null>(null);
  const [isTransitioning, startTransition] = useTransition();

  const isEditing = Boolean(form.id);

  const [state, formAction, isSaving] = useActionState(
    async (prev: Awaited<ReturnType<typeof upsertBookAction>> | null, fd: FormData) => {
      const res = await upsertBookAction(prev, fd);
      if (res.success) {
        setForm(EMPTY_BOOK_FORM);
        pushToast({
          tone: "success",
          title: isEditing ? "Publication Updated" : "Publication Saved",
          description: res.message,
        });
      }
      return res;
    },
    null,
  );

  function startEditing(book: AdminBookRow) {
    setForm({
      id: book.id,
      title: book.title,
      subtitle: book.subtitle ?? "",
      slug: book.slug,
      primaryAuthorId: book.primaryAuthorId ?? "",
      universeId: book.universe_id ?? "",
      seriesId: book.series_id ?? "",
      seriesSequence: book.series_sequence !== null ? String(book.series_sequence) : "1",
      genreIds: book.genreIds ?? [],
      coverImageUrl: book.cover_image_url ?? "",
      priceLkr: book.priceLkr !== null ? String(book.priceLkr) : "2450.00",
      priceUsd: book.priceUsd !== null ? String(book.priceUsd) : "8.99",
      isbn: book.isbn ?? "",
      edition: book.edition || "First Edition",
      language: book.language || "English",
      pageCount: book.page_count !== null ? String(book.page_count) : "",
      shortDescription: book.short_description ?? "",
      fullSynopsis: book.full_synopsis ?? "",
      isFeatured: book.is_featured,
    });
    formCardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function toggleGenre(genreId: string) {
    setForm((prev) => ({
      ...prev,
      genreIds: prev.genreIds.includes(genreId)
        ? prev.genreIds.filter((id) => id !== genreId)
        : [...prev.genreIds, genreId],
    }));
  }

  function handleAddGenre() {
    if (!newGenreName.trim()) return;
    startTransition(async () => {
      const res = await quickCreateGenreAction(newGenreName);
      pushToast({
        tone: res.success ? "success" : "error",
        title: res.success ? "Genre Added" : "Could Not Add Genre",
        description: res.message,
      });
      if (res.success && res.data) {
        const created = res.data;
        setGenreList((prev) => [...prev, created]);
        setForm((prev) => ({
          ...prev,
          genreIds: prev.genreIds.includes(created.id)
            ? prev.genreIds
            : [...prev.genreIds, created.id],
        }));
        setNewGenreName("");
      }
    });
  }

  function handleStatusChange(bookId: string, status: string) {
    startTransition(async () => {
      const fd = new FormData();
      fd.set("bookId", bookId);
      fd.set("status", status);
      const res = await reviewBookStatusAction(fd);
      pushToast({
        tone: res.success ? "success" : "error",
        title: res.success ? "Publication Updated" : "Update Failed",
        description: res.message,
      });
      setArchiveTarget(null);
    });
  }

  function handleDeleteBook(book: AdminBookRow) {
    startTransition(async () => {
      const fd = new FormData();
      fd.set("bookId", book.id);
      const res = await deleteBookAction(fd);
      pushToast({
        tone: res.success ? "success" : "error",
        title: res.success ? "Publication Deleted" : "Delete Failed",
        description: res.message,
      });
      if (res.success && form.id === book.id) {
        setForm(EMPTY_BOOK_FORM);
      }
      setDeleteTarget(null);
    });
  }

  return (
    <div className={styles.sectionStack}>
      <Card variant="surface" padding="md">
        <h2 className={styles.sectionTitle}>Catalogue &amp; Approval Queue ({books.length})</h2>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Publication</th>
                <th>Author(s)</th>
                <th>Pricing (LKR / USD)</th>
                <th>Status</th>
                <th>Editorial Actions</th>
              </tr>
            </thead>
            <tbody>
              {books.map((book) => (
                <tr key={book.id}>
                  <td>
                    <strong>{book.title}</strong>
                    <div className={styles.mutedCell}>
                      /{book.slug} • {book.edition}
                    </div>
                  </td>
                  <td className={styles.mutedCell}>{book.authors.join(", ") || "Unassigned"}</td>
                  <td className={styles.mutedCell}>
                    {book.priceLkr !== null ? formatCurrency(book.priceLkr, "LKR") : "—"} /{" "}
                    {book.priceUsd !== null ? formatCurrency(book.priceUsd, "USD") : "—"}
                  </td>
                  <td>
                    <Badge tone={STATUS_TONE[book.status] ?? "neutral"}>
                      {book.status.replace("_", " ")}
                    </Badge>
                  </td>
                  <td>
                    <div className={styles.inlineActions}>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={isTransitioning}
                        onClick={() => startEditing(book)}
                      >
                        <Pencil size={13} /> Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={isTransitioning}
                        onClick={() => {
                          setSelectedFileBookId(book.id);
                          filesPanelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                        }}
                      >
                        <FileText size={13} /> PDF / Codes
                      </Button>
                      {book.status !== "published" && (
                        <Button
                          size="sm"
                          variant="primary"
                          disabled={isTransitioning}
                          onClick={() => handleStatusChange(book.id, "published")}
                        >
                          Publish
                        </Button>
                      )}
                      {book.status === "under_review" && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isTransitioning}
                          onClick={() => handleStatusChange(book.id, "draft")}
                        >
                          Request Revision
                        </Button>
                      )}
                      {book.status !== "archived" && (
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={isTransitioning}
                          onClick={() => setArchiveTarget(book)}
                        >
                          Archive
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="danger"
                        disabled={isTransitioning}
                        onClick={() => setDeleteTarget(book)}
                      >
                        <Trash2 size={13} /> Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {books.length === 0 && (
                <tr>
                  <td colSpan={5} className={styles.mutedCell}>
                    No publications yet. Use the form below to create your first book.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <div ref={formCardRef}>
        <Card variant="surface" padding="md">
          <div className={styles.inlineActions} style={{ justifyContent: "space-between", marginBottom: "1rem" }}>
            <h2 className={styles.sectionTitle} style={{ marginBottom: 0 }}>
              {isEditing ? `Edit Publication: ${form.title}` : "Create New Publication"}
            </h2>
            {isEditing && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setForm(EMPTY_BOOK_FORM)}
              >
                Cancel Editing
              </Button>
            )}
          </div>

          {state?.message && (
            <div className={state.success ? styles.alertSuccess : styles.alertError}>
              {state.message}
            </div>
          )}

          <form action={formAction} className={styles.formGrid}>
            {isEditing && <input type="hidden" name="id" value={form.id} />}
            <Input
              id="book-title"
              name="title"
              label="Title"
              placeholder="The College of Zodiac – Book II"
              value={form.title}
              onChange={(e) => {
                const nextTitle = e.target.value;
                setForm((prev) => ({
                  ...prev,
                  title: nextTitle,
                  slug: isEditing ? prev.slug : slugify(nextTitle),
                }));
              }}
              required
              error={state?.fieldErrors?.title?.[0]}
            />
            <Input
              id="book-slug"
              name="slug"
              label="URL Slug"
              placeholder="the-college-of-zodiac-book-2"
              value={form.slug}
              onChange={(e) => setForm((prev) => ({ ...prev, slug: e.target.value }))}
              required
              error={state?.fieldErrors?.slug?.[0]}
            />
            <Input
              id="book-subtitle"
              name="subtitle"
              label="Subtitle"
              placeholder="Eclipse of the Archons"
              value={form.subtitle}
              onChange={(e) => setForm((prev) => ({ ...prev, subtitle: e.target.value }))}
            />
            <Select
              id="book-author"
              name="primaryAuthorId"
              label="Primary Author"
              value={form.primaryAuthorId}
              onChange={(e) => setForm((prev) => ({ ...prev, primaryAuthorId: e.target.value }))}
              options={[
                { value: "", label: "Select an author..." },
                ...authors.map((a) => ({ value: a.id, label: a.label })),
              ]}
            />
            <UniverseSeriesFields
              initialUniverses={universes}
              initialSeries={seriesList}
              universeId={form.universeId}
              seriesId={form.seriesId}
              seriesSequence={form.seriesSequence}
              onUniverseChange={(id) => setForm((prev) => ({ ...prev, universeId: id }))}
              onSeriesChange={(id) => setForm((prev) => ({ ...prev, seriesId: id }))}
              onSequenceChange={(seq) => setForm((prev) => ({ ...prev, seriesSequence: seq }))}
              idPrefix="admin-book"
            />
            <div className={styles.fullSpan}>
              <label
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  fontSize: "0.78rem",
                  fontWeight: 500,
                  color: "var(--text-secondary)",
                  marginBottom: "0.5rem",
                }}
              >
                <Tag size={13} /> Literary Genres (Powers Catalogue &amp; Homepage Filters)
              </label>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.65rem" }}>
                {genreList.map((g) => {
                  const active = form.genreIds.includes(g.id);
                  return (
                    <label
                      key={g.id}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 6,
                        padding: "6px 12px",
                        borderRadius: 9999,
                        fontSize: "0.78rem",
                        cursor: "pointer",
                        border: active
                          ? "1px solid var(--accent-gold)"
                          : "1px solid var(--border-default)",
                        background: active ? "var(--accent-gold-soft)" : "var(--bg-primary)",
                        color: active ? "var(--accent-gold-dark)" : "var(--text-secondary)",
                        fontWeight: active ? 600 : 400,
                        transition: "all 150ms ease",
                      }}
                    >
                      <input
                        type="checkbox"
                        name="genreIds"
                        value={g.id}
                        checked={active}
                        onChange={() => toggleGenre(g.id)}
                        style={{ accentColor: "var(--accent-gold)" }}
                      />
                      <span>{g.name}</span>
                    </label>
                  );
                })}
              </div>
              <div style={{ display: "flex", gap: "0.5rem", maxWidth: 360 }}>
                <input
                  type="text"
                  value={newGenreName}
                  onChange={(e) => setNewGenreName(e.target.value)}
                  placeholder="Add custom genre (e.g. Romance)..."
                  style={{
                    flex: 1,
                    height: 36,
                    paddingInline: 12,
                    borderRadius: 9999,
                    border: "1px solid var(--border-default)",
                    background: "var(--bg-primary)",
                    color: "var(--text-primary)",
                    fontSize: "0.8rem",
                  }}
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={isTransitioning || !newGenreName.trim()}
                  onClick={handleAddGenre}
                >
                  <Plus size={13} /> Add Genre
                </Button>
              </div>
            </div>
            <Input
              id="book-edition"
              name="edition"
              label="Edition"
              placeholder="First Edition"
              value={form.edition}
              onChange={(e) => setForm((prev) => ({ ...prev, edition: e.target.value }))}
            />
            <div className={styles.fullSpan}>
              <CloudinaryImageField
                id="book-cover"
                name="coverImageUrl"
                label="Book Cover Artwork"
                folder="yuverse/covers"
                aspect="book"
                value={form.coverImageUrl}
                onChange={(url) => setForm((prev) => ({ ...prev, coverImageUrl: url }))}
                error={state?.fieldErrors?.coverImageUrl?.[0]}
              />
            </div>
            <Input
              id="book-lkr"
              name="priceLkr"
              type="number"
              step="0.01"
              label="Price (LKR)"
              value={form.priceLkr}
              onChange={(e) => setForm((prev) => ({ ...prev, priceLkr: e.target.value }))}
              required
            />
            <Input
              id="book-usd"
              name="priceUsd"
              type="number"
              step="0.01"
              label="Price (USD)"
              value={form.priceUsd}
              onChange={(e) => setForm((prev) => ({ ...prev, priceUsd: e.target.value }))}
              required
            />
            <Input
              id="book-isbn"
              name="isbn"
              label="ISBN"
              placeholder="978-..."
              value={form.isbn}
              onChange={(e) => setForm((prev) => ({ ...prev, isbn: e.target.value }))}
            />
            <Input
              id="book-pages"
              name="pageCount"
              type="number"
              label="Page Count"
              placeholder="384"
              value={form.pageCount}
              onChange={(e) => setForm((prev) => ({ ...prev, pageCount: e.target.value }))}
            />
            <div className={styles.fullSpan}>
              <Textarea
                id="book-short"
                name="shortDescription"
                label="Short Description"
                placeholder="Concise editorial pitch displayed in catalogue cards."
                value={form.shortDescription}
                onChange={(e) => setForm((prev) => ({ ...prev, shortDescription: e.target.value }))}
                required
                error={state?.fieldErrors?.shortDescription?.[0]}
              />
            </div>
            <div className={styles.fullSpan}>
              <Textarea
                id="book-synopsis"
                name="fullSynopsis"
                label="Full Synopsis"
                placeholder="Complete literary synopsis for the book details page."
                value={form.fullSynopsis}
                onChange={(e) => setForm((prev) => ({ ...prev, fullSynopsis: e.target.value }))}
              />
            </div>
            <label className={`${styles.checkboxRow} ${styles.fullSpan}`}>
              <input
                type="checkbox"
                name="isFeatured"
                checked={form.isFeatured}
                onChange={(e) => setForm((prev) => ({ ...prev, isFeatured: e.target.checked }))}
              />
              <span>Feature this publication on the homepage</span>
            </label>
            <div className={`${styles.inlineActions} ${styles.fullSpan}`}>
              <Button type="submit" variant="primary" isLoading={isSaving}>
                {isEditing ? "Update Publication" : "Save Draft Publication"}
              </Button>
              {isEditing && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setForm(EMPTY_BOOK_FORM)}
                >
                  Cancel
                </Button>
              )}
            </div>
          </form>
        </Card>
      </div>

      <div ref={filesPanelRef}>
        <BookFilesAndCodesPanel
          books={books.map((b) => ({ id: b.id, label: b.title }))}
          bookFiles={bookFiles}
          accessCodes={accessCodes}
          selectedBookId={selectedFileBookId}
          onSelectBookId={setSelectedFileBookId}
        />
      </div>

      <ConfirmDialog
        open={Boolean(archiveTarget)}
        onClose={() => setArchiveTarget(null)}
        onConfirm={() => {
          if (archiveTarget) handleStatusChange(archiveTarget.id, "archived");
        }}
        title="Archive Publication"
        message={`Are you sure you want to archive "${archiveTarget?.title ?? ""}"? It will no longer appear in the public bookstore, though existing reader entitlements remain preserved.`}
        confirmLabel="Archive Book"
        destructive
        isLoading={isTransitioning}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) handleDeleteBook(deleteTarget);
        }}
        title="Delete Publication"
        message={`Delete "${deleteTarget?.title ?? ""}" from Yuverse CMS and remove its cover image from Cloudinary? Historical order records remain safely archived.`}
        confirmLabel="Delete Book"
        destructive
        isLoading={isTransitioning}
      />
    </div>
  );
}
