import Link from "next/link";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Button } from "@/components/ui/Button";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { MobileNavDrawer } from "@/components/layout/MobileNavDrawer";
import { getCurrentUserContext, hasRole, isAdmin } from "@/lib/permissions/rbac";
import { signOutAction } from "@/services/auth/actions";
import styles from "./PublicHeader.module.css";

const PUBLIC_NAV = [
  { href: "/catalogue", label: "Catalogue" },
  { href: "/authors", label: "Authors" },
  { href: "/universes", label: "Universes" },
  { href: "/series", label: "Series" },
  { href: "/submissions", label: "Publish" },
  { href: "/about", label: "About" },
];

export async function PublicHeader() {
  const user = await getCurrentUserContext();
  const userIsAdmin = isAdmin(user);
  const userIsAuthor = hasRole(user, "author");
  const hasWorkspace = userIsAuthor || userIsAdmin;

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <div className={styles.brandZone}>
          <BrandLogo href="/" size="sm" />
        </div>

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
              {hasWorkspace && (
                <div className={styles.workspaceGroup}>
                  {userIsAuthor && (
                    <Link href="/author/dashboard" className={styles.workspaceLink}>
                      Author Studio
                    </Link>
                  )}
                  {userIsAdmin && (
                    <Link href="/admin/dashboard" className={styles.cmsLink}>
                      Admin CMS
                    </Link>
                  )}
                </div>
              )}

              {hasWorkspace && <span className={styles.divider} aria-hidden="true" />}

              <div className={styles.readerGroup}>
                <Link href="/reader/dashboard" className={styles.libraryLink}>
                  My Library
                </Link>
                <form action={signOutAction} className={styles.desktopSignOut}>
                  <button type="submit" className={styles.signOutBtn}>
                    Sign Out
                  </button>
                </form>
                <ThemeToggle />
                <MobileNavDrawer
                  navItems={PUBLIC_NAV}
                  isAuthenticated={true}
                  isAuthor={userIsAuthor}
                  isAdmin={userIsAdmin}
                />
              </div>
            </>
          ) : (
            <div className={styles.readerGroup}>
              <span className={styles.desktopAuthBtns}>
                <Button href="/login" variant="ghost" size="sm">
                  Sign In
                </Button>
                <Button href="/register" variant="primary" size="sm">
                  Join Yuverse
                </Button>
              </span>
              <ThemeToggle />
              <MobileNavDrawer
                navItems={PUBLIC_NAV}
                isAuthenticated={false}
                isAuthor={false}
                isAdmin={false}
              />
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
