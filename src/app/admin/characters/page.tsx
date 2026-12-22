import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/dashboards/AdminPrimitives";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { listAdminBooks, listAdminCharacters, listAdminUniverses } from "@/services/cms/queries";
import { CharacterFormClient } from "./CharacterFormClient";
import styles from "@/components/dashboards/AdminCommon.module.css";

export const metadata: Metadata = {
  title: "Character Encyclopedia CMS",
};

export default async function AdminCharactersPage() {
  const [characters, books, universes] = await Promise.all([
    listAdminCharacters(),
    listAdminBooks(),
    listAdminUniverses(),
  ]);

  return (
    <div>
      <AdminPageHeader
        eyebrow="Publishing CMS"
        title="Character Encyclopedia"
        subtitle="Curate character profiles, zodiac affinities, elemental powers, spoiler visibility, and cross-book linkages."
      />
      <div className={styles.sectionStack}>
        <Card variant="surface" padding="md">
          <h2 className={styles.sectionTitle}>Characters ({characters.length})</h2>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Role</th>
                  <th>Zodiac &amp; Element</th>
                  <th>Spoiler Guard</th>
                </tr>
              </thead>
              <tbody>
                {characters.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <strong>{c.name}</strong>
                      <div className={styles.mutedCell}>/characters/{c.slug}</div>
                    </td>
                    <td>
                      <Badge tone="gold">{c.role}</Badge>
                    </td>
                    <td className={styles.mutedCell}>
                      {c.zodiac_sign ?? "—"} • {c.element ?? "—"}
                    </td>
                    <td>
                      <Badge tone={c.is_spoiler ? "warning" : "success"}>
                        {c.is_spoiler ? "Spoiler Protected" : "Public Safe"}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <CharacterFormClient
          books={books.map((b) => ({ id: b.id, label: b.title }))}
          universes={universes.map((u) => ({ id: u.id, label: u.name }))}
        />
      </div>
    </div>
  );
}
