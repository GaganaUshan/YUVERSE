"use client";

import { useActionState, useRef, useState, useTransition } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { deleteSeriesAction, upsertSeriesAction } from "@/services/cms/actions";
import { Card } from "@/components/ui/Card";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { ConfirmDialog } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { slugify } from "@/lib/utils/format";
import type { AdminSeriesRow } from "@/services/cms/queries";
import styles from "@/components/dashboards/AdminCommon.module.css";

interface SeriesFormState {
  id: string;
  name: string;
  slug: string;
  universeId: string;
  description: string;
  isFeatured: boolean;
}

const EMPTY_SERIES: SeriesFormState = {
  id: "",
  name: "",
  slug: "",
  universeId: "",
  description: "",
  isFeatured: false,
};

export function SeriesFormClient({
  seriesList,
  universes,
}: {
  seriesList: AdminSeriesRow[];
  universes: Array<{ id: string; label: string }>;
}) {
  const { pushToast } = useToast();
  const formCardRef = useRef<HTMLDivElement | null>(null);
  const [form, setForm] = useState<SeriesFormState>(EMPTY_SERIES);
  const [deleteTarget, setDeleteTarget] = useState<AdminSeriesRow | null>(null);
  const [isDeleting, startDelete] = useTransition();

  const isEditing = Boolean(form.id);

  const [state, formAction, isPending] = useActionState(
    async (prev: Awaited<ReturnType<typeof upsertSeriesAction>> | null, fd: FormData) => {
      const res = await upsertSeriesAction(prev, fd);
      if (res.success) {
        setForm(EMPTY_SERIES);
        pushToast({
          tone: "success",
          title: isEditing ? "Series Updated" : "Series Created",
          description: res.message,
        });
      }
      return res;
    },
    null,
  );

  function startEditing(s: AdminSeriesRow) {
    setForm({
      id: s.id,
      name: s.name,
      slug: s.slug,
      universeId: s.universe_id ?? "",
      description: s.description ?? "",
      isFeatured: s.is_featured,
    });
    formCardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function handleDelete(s: AdminSeriesRow) {
    startDelete(async () => {
      const fd = new FormData();
      fd.set("seriesId", s.id);
      const res = await deleteSeriesAction(fd);
      pushToast({
        tone: res.success ? "success" : "error",
        title: res.success ? "Series Deleted" : "Delete Failed",
        description: res.message,
      });
      if (res.success && form.id === s.id) {
        setForm(EMPTY_SERIES);
      }
      setDeleteTarget(null);
    });
  }

  return (
    <div className={styles.sectionStack}>
      <Card variant="surface" padding="md">
        <h2 className={styles.sectionTitle}>Series Catalogue ({seriesList.length})</h2>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Series</th>
                <th>Universe</th>
                <th>Visibility</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {seriesList.map((s) => (
                <tr key={s.id}>
                  <td>
                    <strong>{s.name}</strong>
                    <div className={styles.mutedCell}>/series/{s.slug}</div>
                  </td>
                  <td className={styles.mutedCell}>{s.universe_name}</td>
                  <td>
                    <Badge tone={s.is_featured ? "gold" : "neutral"}>
                      {s.is_featured ? "Featured" : "Standard"}
                    </Badge>
                  </td>
                  <td>
                    <div className={styles.inlineActions}>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={isDeleting}
                        onClick={() => startEditing(s)}
                      >
                        <Pencil size={13} /> Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        disabled={isDeleting}
                        onClick={() => setDeleteTarget(s)}
                      >
                        <Trash2 size={13} /> Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {seriesList.length === 0 && (
                <tr>
                  <td colSpan={4} className={styles.mutedCell}>
                    No book series yet. Create one below.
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
              {isEditing ? `Edit Series: ${form.name}` : "Create Book Series"}
            </h2>
            {isEditing && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setForm(EMPTY_SERIES)}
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
              id="series-name"
              name="name"
              label="Series Name"
              value={form.name}
              onChange={(e) => {
                const nextName = e.target.value;
                setForm((prev) => ({
                  ...prev,
                  name: nextName,
                  slug: isEditing ? prev.slug : slugify(nextName),
                }));
              }}
              required
              error={state?.fieldErrors?.name?.[0]}
            />
            <Input
              id="series-slug"
              name="slug"
              label="Slug"
              value={form.slug}
              onChange={(e) => setForm((prev) => ({ ...prev, slug: e.target.value }))}
              required
              error={state?.fieldErrors?.slug?.[0]}
            />
            <div className={styles.fullSpan}>
              <Select
                id="series-universe"
                name="universeId"
                label="Fictional Universe"
                value={form.universeId}
                onChange={(e) => setForm((prev) => ({ ...prev, universeId: e.target.value }))}
                options={[
                  { value: "", label: "Standalone Series" },
                  ...universes.map((u) => ({ value: u.id, label: u.label })),
                ]}
              />
            </div>
            <div className={styles.fullSpan}>
              <Textarea
                id="series-desc"
                name="description"
                label="Description"
                value={form.description}
                onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
              />
            </div>
            <label className={`${styles.checkboxRow} ${styles.fullSpan}`}>
              <input
                type="checkbox"
                name="isFeatured"
                checked={form.isFeatured}
                onChange={(e) => setForm((prev) => ({ ...prev, isFeatured: e.target.checked }))}
              />
              <span>Featured Series</span>
            </label>
            <div className={`${styles.inlineActions} ${styles.fullSpan}`}>
              <Button type="submit" variant="primary" isLoading={isPending}>
                {isEditing ? "Update Series" : "Save Series"}
              </Button>
              {isEditing && (
                <Button type="button" variant="outline" onClick={() => setForm(EMPTY_SERIES)}>
                  Cancel
                </Button>
              )}
            </div>
          </form>
        </Card>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) handleDelete(deleteTarget);
        }}
        title="Delete Book Series"
        message={`Are you sure you want to delete "${deleteTarget?.name ?? ""}"? Linked books will remain in the catalogue as standalone publications.`}
        confirmLabel="Delete Series"
        destructive
        isLoading={isDeleting}
      />
    </div>
  );
}
