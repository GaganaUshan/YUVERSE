import Link from "next/link";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Button } from "@/components/ui/Button";
import { getCurrentUserContext, hasRole, isAdmin } from "@/lib/permissions/rbac";
import { signOutAction } from "@/services/auth/actions";
import styles from "./PublicHeader.module.css";

const PUBLIC_NAV = [
  { href: "/catalogue", label: "Catalogue" },
  { href: "/authors", label: "Authors" },
  { href: "/universes", label: "Universes" },
  { href: "/series", label: "Series" },
  { href: "/submissions", label: "Publish With Us" },
  { href: "/about", label: "About" },
];

export async function PublicHeader() {
  const user = await getCurrentUserContext();
  const userIsAdmin = isAdmin(user);
  const userIsAuthor = hasRole(user, "author");

  return (
    <header className={styles.header}>
      <div className={`container ${styles.inner}`}>
        <BrandLogo href="/" size="sm" />

        <nav className={styles.nav} aria-label="Main navigation">
          {PUBLIC_NAV.map((item) => (
            <Link key={item.href} href={item.href} className={styles.navLink}>
              {item.label}
            </Link>
          ))}
        </nav>

        <div className={styles.actions}>
          {user ? (
            <>
              <Button href="/reader/library" variant="ghost" size="sm">
                My Library
              </Button>
              {userIsAuthor && (
                <Button href="/author/dashboard" variant="ghost" size="sm">
                  Author Studio
                </Button>
              )}
              {userIsAdmin && (
                <Button href="/admin/dashboard" variant="outline" size="sm">
                  Admin CMS
                </Button>
              )}
              <form action={signOutAction}>
                <Button type="submit" variant="ghost" size="sm">
                  Sign Out
                </Button>
              </form>
            </>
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
  );
}
