"use client";

import { useActionState, useState, useTransition } from "react";
import { upsertBookAction, reviewBookStatusAction } from "@/services/cms/actions";
import { Card } from "@/components/ui/Card";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { CloudinaryImageField } from "@/components/ui/CloudinaryImageField";
import { Button } from "@/components/ui/Button";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { ConfirmDialog } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { formatCurrency, slugify } from "@/lib/utils/format";
import type { AdminBookRow } from "@/services/cms/queries";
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

export function BookAdminClient({
  books,
  authors,
  universes,
}: {
  books: AdminBookRow[];
  authors: OptionItem[];
  universes: OptionItem[];
}) {
  const { pushToast } = useToast();
  const [state, formAction, isSaving] = useActionState(upsertBookAction, null);
  const [titleValue, setTitleValue] = useState("");
  const [slugValue, setSlugValue] = useState("");
  const [archiveTarget, setArchiveTarget] = useState<AdminBookRow | null>(null);
  const [isTransitioning, startTransition] = useTransition();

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

  return (
    <div className={styles.sectionStack}>
      <Card variant="surface" padding="md">
        <h2 className={styles.sectionTitle}>Catalogue &amp; Approval Queue</h2>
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
                          variant="danger"
                          disabled={isTransitioning}
                          onClick={() => setArchiveTarget(book)}
                        >
                          Archive
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card variant="surface" padding="md">
        <h2 className={styles.sectionTitle}>Create New Publication</h2>
        {state?.message && (
          <div className={state.success ? styles.alertSuccess : styles.alertError}>
            {state.message}
          </div>
        )}
        <form action={formAction} className={styles.formGrid}>
          <Input
            id="book-title"
            name="title"
            label="Title"
            placeholder="The College of Zodiac – Book II"
            value={titleValue}
            onChange={(e) => {
              setTitleValue(e.target.value);
              setSlugValue(slugify(e.target.value));
            }}
            required
            error={state?.fieldErrors?.title?.[0]}
          />
          <Input
            id="book-slug"
            name="slug"
            label="URL Slug"
            placeholder="the-college-of-zodiac-book-2"
            value={slugValue}
            onChange={(e) => setSlugValue(e.target.value)}
            required
            error={state?.fieldErrors?.slug?.[0]}
          />
          <Input
            id="book-subtitle"
            name="subtitle"
            label="Subtitle"
            placeholder="Eclipse of the Archons"
          />
          <Select
            id="book-author"
            name="primaryAuthorId"
            label="Primary Author"
            options={[
              { value: "", label: "Select an author..." },
              ...authors.map((a) => ({ value: a.id, label: a.label })),
            ]}
          />
          <Select
            id="book-universe"
            name="universeId"
            label="Fictional Universe"
            options={[
              { value: "", label: "Standalone / None" },
              ...universes.map((u) => ({ value: u.id, label: u.label })),
            ]}
          />
          <div className={styles.fullSpan}>
            <CloudinaryImageField
              id="book-cover"
              name="coverImageUrl"
              label="Book Cover Artwork"
              folder="yuverse/covers"
              aspect="book"
              error={state?.fieldErrors?.coverImageUrl?.[0]}
            />
          </div>
          <Input
            id="book-lkr"
            name="priceLkr"
            type="number"
            step="0.01"
            label="Price (LKR)"
            defaultValue="2450.00"
            required
          />
          <Input
            id="book-usd"
            name="priceUsd"
            type="number"
            step="0.01"
            label="Price (USD)"
            defaultValue="8.99"
            required
          />
          <Input id="book-isbn" name="isbn" label="ISBN" placeholder="978-..." />
          <Input id="book-pages" name="pageCount" type="number" label="Page Count" placeholder="384" />
          <div className={styles.fullSpan}>
            <Textarea
              id="book-short"
              name="shortDescription"
              label="Short Description"
              placeholder="Concise editorial pitch displayed in catalogue cards."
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
            />
          </div>
          <label className={`${styles.checkboxRow} ${styles.fullSpan}`}>
            <input type="checkbox" name="isFeatured" />
            <span>Feature this publication on the homepage</span>
          </label>
          <div className={styles.fullSpan}>
            <Button type="submit" variant="primary" isLoading={isSaving}>
              Save Draft Publication
            </Button>
          </div>
        </form>
      </Card>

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
    </div>
  );
}
