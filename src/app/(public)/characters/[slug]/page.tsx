import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { SpoilerGuard } from "@/components/characters/SpoilerGuard";
import { getPublicCharacterBySlug } from "@/services/public/queries";
import styles from "../../public.module.css";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const character = await getPublicCharacterBySlug(slug);
  return { title: character ? `${character.name} — Character Dossier` : "Character Not Found" };
}

export default async function CharacterProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const character = await getPublicCharacterBySlug(slug);
  if (!character) notFound();

  return (
    <div className={`container-narrow ${styles.section}`}>
      <Link
        href={character.universe_slug ? `/universes/${character.universe_slug}` : "/catalogue"}
        style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "0.85rem", color: "var(--text-secondary)", marginBottom: "1.5rem" }}
      >
        <ArrowLeft size={15} /> Back to {character.universe_name ?? "Catalogue"}
      </Link>

      <Card variant="translucent" padding="lg">
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginBottom: "1rem" }}>
          <Badge tone="gold">{character.role}</Badge>
          {character.zodiac_sign && <Badge tone="info">{character.zodiac_sign}</Badge>}
          {character.element && <Badge tone="neutral">{character.element}</Badge>}
          {character.is_spoiler && <Badge tone="warning">Spoiler Protected</Badge>}
        </div>

        <h1 style={{ fontSize: "clamp(2rem, 4vw, 3rem)", color: "var(--accent-gold-light)" }}>
          {character.name}
        </h1>
        {character.short_description && (
          <p className={styles.bodyCopy} style={{ marginTop: "0.75rem" }}>
            {character.short_description}
          </p>
        )}

        <div style={{ marginTop: "2rem" }}>
          <SpoilerGuard isSpoiler={character.is_spoiler} warning={character.spoiler_warning}>
            <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
              {character.biography && (
                <div>
                  <h2 style={{ fontSize: "1.35rem", color: "var(--accent-gold)", marginBottom: "0.5rem" }}>
                    Biography
                  </h2>
                  <p className={styles.bodyCopy}>{character.biography}</p>
                </div>
              )}
              {character.powers && (
                <div>
                  <h2 style={{ fontSize: "1.35rem", color: "var(--accent-gold)", marginBottom: "0.5rem" }}>
                    Powers &amp; Abilities
                  </h2>
                  <p className={styles.bodyCopy}>{character.powers}</p>
                </div>
              )}
              {character.personality && (
                <div>
                  <h2 style={{ fontSize: "1.35rem", color: "var(--accent-gold)", marginBottom: "0.5rem" }}>
                    Personality
                  </h2>
                  <p className={styles.bodyCopy}>{character.personality}</p>
                </div>
              )}
            </div>
          </SpoilerGuard>
        </div>
      </Card>
    </div>
  );
}
