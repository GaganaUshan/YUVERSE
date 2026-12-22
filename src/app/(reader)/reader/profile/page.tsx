import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/dashboards/AdminPrimitives";
import { getCurrentUserContext } from "@/lib/permissions/rbac";
import { ReaderProfileForm } from "./ReaderProfileForm";

export const metadata: Metadata = {
  title: "Reader Profile",
};

export default async function ReaderProfilePage() {
  const user = await getCurrentUserContext();

  return (
    <div>
      <AdminPageHeader
        eyebrow="Account"
        title="Reader Profile"
        subtitle="Manage your public display name and preferred checkout currency."
      />
      <ReaderProfileForm
        defaultFullName={user?.profile?.full_name ?? ""}
        defaultDisplayName={user?.profile?.display_name ?? ""}
        defaultCurrency={user?.profile?.preferred_currency ?? "LKR"}
      />
    </div>
  );
}
