import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/dashboards/AdminPrimitives";
import { CharacterFormClient } from "@/app/admin/characters/CharacterFormClient";
import { getCurrentUserContext } from "@/lib/permissions/rbac";
import { getAuthorWorkspaceData } from "@/services/author/queries";
import { getPublicUniverses } from "@/services/public/queries";

export const metadata: Metadata = {
  title: "Characters — Author Studio",
};

export default async function AuthorCharactersPage() {
  const user = await getCurrentUserContext();
  const [{ books }, universes] = await Promise.all([
    getAuthorWorkspaceData(user?.id ?? ""),
    getPublicUniverses(),
  ]);

  return (
    <div>
      <AdminPageHeader
        eyebrow="World-Building"
        title="Book Characters"
        subtitle="Create and manage character profiles, zodiac signs, elements, and spoiler protections for your publications."
      />
      <CharacterFormClient
        books={books.map((b) => ({ id: b.id, label: b.title }))}
        universes={universes.map((u) => ({ id: u.id, label: u.name }))}
      />
    </div>
  );
}
