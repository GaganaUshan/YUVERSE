"use client";

import { useTransition } from "react";
import { updateHomepageSectionAction, updateSiteSettingAction } from "@/services/cms/actions";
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

export function SettingsClient({
  sections,
  settings,
}: {
  sections: SectionRow[];
  settings: SettingRow[];
}) {
  const { pushToast } = useToast();
  const [isPending, startTransition] = useTransition();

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

  return (
    <div className={styles.sectionStack}>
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
