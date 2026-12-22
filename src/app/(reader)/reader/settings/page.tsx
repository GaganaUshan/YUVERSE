import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/dashboards/AdminPrimitives";
import { getCurrentUserContext } from "@/lib/permissions/rbac";
import { ReaderSettingsForm } from "./ReaderSettingsForm";

export const metadata: Metadata = {
  title: "Reading Settings",
};

export default async function ReaderSettingsPage() {
  const user = await getCurrentUserContext();

  return (
    <div>
      <AdminPageHeader
        eyebrow="Reading Experience"
        title="Settings & Preferences"
        subtitle="Customize your default online reader theme, typography scale, and account security."
      />
      <ReaderSettingsForm
        defaultTheme={user?.profile?.reader_theme ?? "midnight"}
        defaultFontSize={user?.profile?.reader_font_size ?? 18}
      />
    </div>
  );
}
