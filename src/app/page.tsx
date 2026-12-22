import { ArrowRight, BookOpen, ShieldCheck, Sparkles } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { getCurrentUserContext } from "@/lib/permissions/rbac";
import { signOutAction } from "@/services/auth/actions";
import styles from "./page.module.css";

const GENRES = [
  "FANTASY",
  "ZODIAC MYTHOLOGY",
  "SCIENCE FICTION",
  "EPIC CHRONICLES",
  "YOUNG ADULT",
  "SPECULATIVE FICTION",
];

export default async function HomePage() {
  const user = await getCurrentUserContext();

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={`container ${styles.headerInner}`}>
          <BrandLogo size="sm" />
          <nav className={styles.nav} aria-label="Primary navigation">
            <a href="#flagship" className={styles.navLink}>
              Flagship Edition
            </a>
            <a href="#who-we-are" className={styles.navLink}>
              Publishing House
            </a>
            <a href="/api/health" className={styles.navLink}>
              System Status
            </a>
          </nav>
          <div className={styles.authActions}>
            {user ? (
              <form action={signOutAction} className={styles.userRow}>
                <Badge tone="gold">{user.roles[0]?.replace("_", " ") ?? "reader"}</Badge>
                <Button type="submit" variant="ghost" size="sm">
                  Sign Out
                </Button>
              </form>
            ) : (
              <>
                <Button href="/login" variant="ghost" size="sm">
                  Sign In
                </Button>
                <Button href="/register" variant="outline" size="sm">
                  Join Yuverse
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* Hero — Explora-inspired midnight literary composition */}
        <section className={`container ${styles.hero}`}>
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}>
              <Sparkles size={14} aria-hidden="true" />
              <span>INDEPENDENT DIGITAL PUBLISHING HOUSE</span>
            </p>
            <h1 className={styles.heroTitle}>
              A UNIVERSE OF <span className={styles.goldText}>STORIES</span>
            </h1>
            <p className={styles.heroLead}>
              Curating mythic worlds, serialized chronicles, and multi-author literary universes
              from Sri Lanka to readers across the globe.
            </p>
            <div className={styles.heroCtas}>
              <Button href="/register" variant="primary" size="lg">
                Begin Reading <ArrowRight size={16} />
              </Button>
              <Button href="#flagship" variant="orbital" size="lg">
                Discover Book I <ArrowRight size={14} />
              </Button>
            </div>
          </div>

          <div className={styles.heroArtwork}>
            <div className={styles.constellationCard}>
              <span className={styles.sparkleTop} aria-hidden="true">
                ✦
              </span>
              <span className={styles.sparkleSide} aria-hidden="true">
                ✧
              </span>
              <p className={styles.editionLabel}>INAUGURAL PUBLICATION • BOOK I</p>
              <h2 className={styles.bookTitleArt}>
                The College of
                <br />
                Zodiac
              </h2>
              <p className={styles.authorArt}>GAGANA YUSHAN</p>
              <div className={styles.dividerGold} />
              <p className={styles.pricePair}>LKR 2,450.00 &nbsp;•&nbsp; USD 8.99</p>
            </div>
          </div>
        </section>

        {/* Editorial Genre Marquee Strip */}
        <section className={styles.genreBand} aria-label="Literary genres">
          <div className={styles.genreTrack}>
            {GENRES.map((genre) => (
              <span key={genre} className={styles.genreItem}>
                {genre} <span className={styles.genreStar}>✦</span>
              </span>
            ))}
          </div>
        </section>

        {/* Who We Are + Flagship Spotlight */}
        <section id="who-we-are" className={`container ${styles.aboutSection}`}>
          <div className={styles.aboutLeft}>
            <p className={styles.sectionEyebrow}>WHO WE ARE</p>
            <h2 className={styles.sectionTitle}>
              Crafted Like a Literary House, Engineered for Modern Readers.
            </h2>
          </div>
          <div className={styles.aboutRight}>
            <p className={styles.bodyCopy}>
              Yuverse brings together independent authors, rich character encyclopedias, free
              five-chapter previews, and a distraction-free online reader—backed by dual-currency
              LKR &amp; USD commerce and transparent author royalty statements.
            </p>
            <p className={styles.bodyCopy}>
              Phase 1 Foundation is now live: Supabase PostgreSQL relational schema, Row Level
              Security, role-based access control, authentication with Admin MFA, and the Yuverse
              editorial design system.
            </p>
          </div>
        </section>

        {/* Flagship Publication Preview Card */}
        <section id="flagship" className={`container ${styles.flagshipSection}`}>
          <Card variant="translucent" padding="lg">
            <div className={styles.flagshipGrid}>
              <div>
                <Badge tone="gold">Flagship Release</Badge>
                <h2 className={styles.flagshipTitle}>The College of Zodiac – Book I</h2>
                <p className={styles.flagshipAuthor}>By Gagana Yushan • Published by Yuverse</p>
                <p className={styles.bodyCopy}>
                  When the thirteenth eclipse fractures the celestial seal above the Astral Citadel,
                  a reluctant initiate is drawn into the rivalries and elemental trials of the
                  twelve zodiac houses.
                </p>
                <div className={styles.metaList}>
                  <span>
                    <BookOpen size={15} /> 5-Chapter Free Preview (Independent &amp; Isolated)
                  </span>
                  <span>
                    <ShieldCheck size={15} /> Verified PDF &amp; EPUB Entitlements
                  </span>
                </div>
              </div>
              <div className={styles.flagshipActions}>
                <Button href="/register" variant="primary" fullWidth>
                  Create Reader Account
                </Button>
                <Button href="/login" variant="outline" fullWidth>
                  Sign In to Existing Account
                </Button>
              </div>
            </div>
          </Card>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={`container ${styles.footerInner}`}>
          <BrandLogo size="sm" showTagline />
          <p className={styles.footerCopy}>
            © {new Date().getFullYear()} Yuverse Publishing. Sri Lanka &amp; International Readers.
          </p>
        </div>
      </footer>
    </div>
  );
}
