"use client";

import { useState, useTransition } from "react";
import { Star } from "lucide-react";
import {
  toggleFeaturedEntityAction,
  updateHomepageSectionAction,
  updateSiteSettingAction,
} from "@/services/cms/actions";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { useToast } from "@/components/ui/Toast";
import styles from "@/components/dashboards/AdminCommon.module.css";

interface SectionRow {
  id: string;
  section_key: string;
  title: string | null;
  subtitle: string | null;
  display_order: number;
  is_enabled: boolean;
}

interface SettingRow {
  key: string;
  value: unknown;
  category: string;
  description: string | null;
  is_public: boolean;
}

interface CurationItem {
  id: string;
  title: string;
  meta: string;
  isFeatured: boolean;
}

type CurationTab = "books" | "universes" | "series" | "authors";

const CURATION_TABS: Array<{ key: CurationTab; label: string }> = [
  { key: "books", label: "Featured Books" },
  { key: "universes", label: "Featured Universes" },
  { key: "series", label: "Featured Series" },
  { key: "authors", label: "Featured Authors" },
];

export function SettingsClient({
  sections,
  settings,
  curations,
}: {
  sections: SectionRow[];
  settings: SettingRow[];
  curations: Record<CurationTab, CurationItem[]>;
}) {
  const { pushToast } = useToast();
  const [isPending, startTransition] = useTransition();
  const [activeTab, setActiveTab] = useState<CurationTab>("books");
  const [curationState, setCurationState] = useState<Record<CurationTab, CurationItem[]>>(curations);

  function handleSectionSubmit(formData: FormData) {
    startTransition(async () => {
      const res = await updateHomepageSectionAction(formData);
      pushToast({
        tone: res.success ? "success" : "error",
        title: res.success ? "Section Saved" : "Save Failed",
        description: res.message,
      });
    });
  }

  function handleSettingSubmit(formData: FormData) {
    startTransition(async () => {
      const res = await updateSiteSettingAction(formData);
      pushToast({
        tone: res.success ? "success" : "error",
        title: res.success ? "Setting Updated" : "Update Failed",
        description: res.message,
      });
    });
  }

  function handleToggleFeatured(entityType: CurationTab, item: CurationItem) {
    const nextFeatured = !item.isFeatured;
    // Optimistically update UI
    setCurationState((prev) => ({
      ...prev,
      [entityType]: prev[entityType].map((row) =>
        row.id === item.id ? { ...row, isFeatured: nextFeatured } : row,
      ),
    }));

    startTransition(async () => {
      const fd = new FormData();
      fd.set("entityType", entityType);
      fd.set("entityId", item.id);
      fd.set("isFeatured", String(nextFeatured));
      const res = await toggleFeaturedEntityAction(fd);
      if (!res.success) {
        // Revert on error
        setCurationState((prev) => ({
          ...prev,
          [entityType]: prev[entityType].map((row) =>
            row.id === item.id ? { ...row, isFeatured: item.isFeatured } : row,
          ),
        }));
      }
      pushToast({
        tone: res.success ? "success" : "error",
        title: res.success ? "Homepage Curation Updated" : "Update Failed",
        description: res.message,
      });
    });
  }

  const activeItems = curationState[activeTab] ?? [];

  return (
    <div className={styles.sectionStack}>
      {/* Featured Content Curation Selector */}
      <Card variant="surface" padding="md">
        <h2 className={styles.sectionTitle}>
          <Star size={18} style={{ display: "inline", verticalAlign: "text-bottom", marginRight: 6 }} />
          Featured Homepage Curation
        </h2>
        <p className={styles.mutedCell} style={{ marginBottom: "1rem" }}>
          Choose exactly which books, universes, book series, and authors appear in the Featured
          sections on the public homepage. Items marked Standard remain accessible in the catalogue
          but are hidden from homepage featured spotlights.
        </p>

        <div className={styles.inlineActions} style={{ marginBottom: "1rem" }}>
          {CURATION_TABS.map((tab) => {
            const selectedCount = curationState[tab.key].filter((i) => i.isFeatured).length;
            return (
              <Button
                key={tab.key}
                type="button"
                size="sm"
                variant={activeTab === tab.key ? "primary" : "outline"}
                onClick={() => setActiveTab(tab.key)}
              >
                {tab.label} ({selectedCount})
              </Button>
            );
          })}
        </div>

        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Item</th>
                <th>Details</th>
                <th>Homepage Visibility</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {activeItems.map((item) => (
                <tr key={item.id}>
                  <td>
                    <strong>{item.title}</strong>
                  </td>
                  <td className={styles.mutedCell}>{item.meta}</td>
                  <td>
                    <Badge tone={item.isFeatured ? "gold" : "neutral"}>
                      {item.isFeatured ? "Featured on Homepage" : "Hidden from Featured"}
                    </Badge>
                  </td>
                  <td>
                    <Button
                      type="button"
                      size="sm"
                      variant={item.isFeatured ? "outline" : "primary"}
                      disabled={isPending}
                      onClick={() => handleToggleFeatured(activeTab, item)}
                    >
                      {item.isFeatured ? "Remove from Featured" : "Feature on Homepage"}
                    </Button>
                  </td>
                </tr>
              ))}
              {activeItems.length === 0 && (
                <tr>
                  <td colSpan={4} className={styles.mutedCell}>
                    No {activeTab} created yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Card variant="surface" padding="md">
        <h2 className={styles.sectionTitle}>Dynamic Homepage Sections</h2>
        <div className={styles.sectionStack}>
          {sections.map((section) => (
            <form
              key={section.id}
              action={handleSectionSubmit}
              className={styles.formGrid}
              style={{
                paddingBottom: "1.25rem",
                borderBottom: "1px solid var(--border-subtle)",
              }}
            >
              <input type="hidden" name="id" value={section.id} />
              <div className={styles.fullSpan}>
                <Badge tone="gold">{section.section_key}</Badge>
              </div>
              <Input
                id={`sec-title-${section.id}`}
                name="title"
                label="Section Title"
                defaultValue={section.title ?? ""}
                required
              />
              <Input
                id={`sec-order-${section.id}`}
                name="displayOrder"
                type="number"
                label="Display Order"
                defaultValue={String(section.display_order)}
                required
              />
              <div className={styles.fullSpan}>
                <Input
                  id={`sec-sub-${section.id}`}
                  name="subtitle"
                  label="Subtitle"
                  defaultValue={section.subtitle ?? ""}
                />
              </div>
              <label className={styles.checkboxRow}>
                <input type="checkbox" name="isEnabled" defaultChecked={section.is_enabled} />
                <span>Visible on public homepage</span>
              </label>
              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <Button type="submit" size="sm" variant="outline" disabled={isPending}>
                  Save Section
                </Button>
              </div>
            </form>
          ))}
        </div>
      </Card>

      <Card variant="surface" padding="md">
        <h2 className={styles.sectionTitle}>Platform Site Settings</h2>
        <div className={styles.sectionStack}>
          {settings.map((setting) => (
            <form
              key={setting.key}
              action={handleSettingSubmit}
              className={styles.formGrid}
              style={{
                paddingBottom: "1rem",
                borderBottom: "1px solid var(--border-subtle)",
              }}
            >
              <input type="hidden" name="key" value={setting.key} />
              <div>
                <strong>{setting.key}</strong>
                <div className={styles.mutedCell}>{setting.description ?? setting.category}</div>
              </div>
              <div className={styles.inlineActions}>
                <div style={{ flex: 1 }}>
                  <Input
                    id={`set-${setting.key}`}
                    name="valueJson"
                    label="JSON Value"
                    defaultValue={JSON.stringify(setting.value)}
                    required
                  />
                </div>
                <Button
                  type="submit"
                  size="sm"
                  variant="secondary"
                  disabled={isPending}
                  style={{ marginTop: "1.65rem" }}
                >
                  Update
                </Button>
              </div>
            </form>
          ))}
        </div>
      </Card>
    </div>
  );
}
