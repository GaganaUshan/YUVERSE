"use client";

import { useActionState, useRef, useState, useTransition } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { deleteUniverseAction, upsertUniverseAction } from "@/services/cms/actions";
import { Card } from "@/components/ui/Card";
import { Input, Textarea } from "@/components/ui/Input";
import { CloudinaryImageField } from "@/components/ui/CloudinaryImageField";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { ConfirmDialog } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { slugify } from "@/lib/utils/format";
import type { AdminUniverseRow } from "@/services/cms/queries";
import styles from "@/components/dashboards/AdminCommon.module.css";

interface UniverseFormState {
  id: string;
  name: string;
  slug: string;
  tagline: string;
  description: string;
  bannerUrl: string;
  isFeatured: boolean;
}

const EMPTY_UNIVERSE: UniverseFormState = {
  id: "",
  name: "",
  slug: "",
  tagline: "",
  description: "",
  bannerUrl: "",
  isFeatured: false,
};

export function UniverseFormClient({ universes }: { universes: AdminUniverseRow[] }) {
  const { pushToast } = useToast();
  const formCardRef = useRef<HTMLDivElement | null>(null);
  const [form, setForm] = useState<UniverseFormState>(EMPTY_UNIVERSE);
  const [deleteTarget, setDeleteTarget] = useState<AdminUniverseRow | null>(null);
  const [isDeleting, startDelete] = useTransition();

  const isEditing = Boolean(form.id);

  const [state, formAction, isPending] = useActionState(
    async (prev: Awaited<ReturnType<typeof upsertUniverseAction>> | null, fd: FormData) => {
      const res = await upsertUniverseAction(prev, fd);
      if (res.success) {
        setForm(EMPTY_UNIVERSE);
        pushToast({
          tone: "success",
          title: isEditing ? "Universe Updated" : "Universe Created",
          description: res.message,
        });
      }
      return res;
    },
    null,
  );

  function startEditing(u: AdminUniverseRow) {
    setForm({
      id: u.id,
      name: u.name,
      slug: u.slug,
      tagline: u.tagline ?? "",
      description: u.description ?? "",
      bannerUrl: u.banner_url ?? "",
      isFeatured: u.is_featured,
    });
    formCardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function handleDelete(u: AdminUniverseRow) {
    startDelete(async () => {
      const fd = new FormData();
      fd.set("universeId", u.id);
      const res = await deleteUniverseAction(fd);
      pushToast({
        tone: res.success ? "success" : "error",
        title: res.success ? "Universe Deleted" : "Delete Failed",
        description: res.message,
      });
      if (res.success && form.id === u.id) {
        setForm(EMPTY_UNIVERSE);
      }
      setDeleteTarget(null);
    });
  }

  return (
    <div className={styles.sectionStack}>
      <Card variant="surface" padding="md">
        <h2 className={styles.sectionTitle}>Universes ({universes.length})</h2>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Universe</th>
                <th>Tagline</th>
                <th>Featured</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {universes.map((u) => (
                <tr key={u.id}>
                  <td>
                    <strong>{u.name}</strong>
                    <div className={styles.mutedCell}>/universes/{u.slug}</div>
                  </td>
                  <td className={styles.mutedCell}>{u.tagline ?? "—"}</td>
                  <td>
                    <Badge tone={u.is_featured ? "gold" : "neutral"}>
                      {u.is_featured ? "Featured" : "Standard"}
                    </Badge>
                  </td>
                  <td>
                    <div className={styles.inlineActions}>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={isDeleting}
                        onClick={() => startEditing(u)}
                      >
                        <Pencil size={13} /> Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        disabled={isDeleting}
                        onClick={() => setDeleteTarget(u)}
                      >
                        <Trash2 size={13} /> Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {universes.length === 0 && (
                <tr>
                  <td colSpan={4} className={styles.mutedCell}>
                    No fictional universes yet. Create one below.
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
              {isEditing ? `Edit Universe: ${form.name}` : "Create Fictional Universe"}
            </h2>
            {isEditing && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setForm(EMPTY_UNIVERSE)}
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
              id="uni-name"
              name="name"
              label="Universe Name"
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
              id="uni-slug"
              name="slug"
              label="Slug"
              value={form.slug}
              onChange={(e) => setForm((prev) => ({ ...prev, slug: e.target.value }))}
              required
              error={state?.fieldErrors?.slug?.[0]}
            />
            <div className={styles.fullSpan}>
              <Input
                id="uni-tagline"
                name="tagline"
                label="Tagline"
                placeholder="Twelve Houses. Four Elements."
                value={form.tagline}
                onChange={(e) => setForm((prev) => ({ ...prev, tagline: e.target.value }))}
              />
            </div>
            <div className={styles.fullSpan}>
              <CloudinaryImageField
                id="uni-banner"
                name="bannerUrl"
                label="Universe Banner Artwork"
                folder="yuverse/banners"
                aspect="banner"
                value={form.bannerUrl}
                onChange={(url) => setForm((prev) => ({ ...prev, bannerUrl: url }))}
              />
            </div>
            <div className={styles.fullSpan}>
              <Textarea
                id="uni-desc"
                name="description"
                label="Lore & Description"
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
              <span>Feature Universe on Homepage</span>
            </label>
            <div className={`${styles.inlineActions} ${styles.fullSpan}`}>
              <Button type="submit" variant="primary" isLoading={isPending}>
                {isEditing ? "Update Universe" : "Save Universe"}
              </Button>
              {isEditing && (
                <Button type="button" variant="outline" onClick={() => setForm(EMPTY_UNIVERSE)}>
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
        title="Delete Fictional Universe"
        message={`Delete "${deleteTarget?.name ?? ""}" and remove its banner from Cloudinary? Any books or series linked to it will become Standalone.`}
        confirmLabel="Delete Universe"
        destructive
        isLoading={isDeleting}
      />
    </div>
  );
}
