import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/dashboards/AdminPrimitives";
import { getAdminSettingsAndHomepage } from "@/services/cms/queries";
import { SettingsClient } from "./SettingsClient";

export const metadata: Metadata = {
  title: "Site Settings & Homepage CMS",
};

export default async function AdminSettingsPage() {
  const { settings, sections } = await getAdminSettingsAndHomepage();

  return (
    <div>
      <AdminPageHeader
        eyebrow="Platform Configuration"
        title="Website Settings & Dynamic Homepage"
        subtitle="Control public homepage composition, announcements, refund access policies, and default royalty parameters without modifying source code."
      />
      <SettingsClient sections={sections} settings={settings} />
    </div>
  );
}
