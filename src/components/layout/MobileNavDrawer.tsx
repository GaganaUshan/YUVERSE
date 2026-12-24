"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Menu, X } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { signOutAction } from "@/services/auth/actions";
import styles from "./MobileNavDrawer.module.css";

interface NavItem {
  href: string;
  label: string;
}

interface MobileNavDrawerProps {
  navItems: readonly NavItem[];
  isAuthenticated: boolean;
  isAuthor: boolean;
  isAdmin: boolean;
}

export function MobileNavDrawer({
  navItems,
  isAuthenticated,
  isAuthor,
  isAdmin,
}: MobileNavDrawerProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // Close drawer automatically on route navigation
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Close on Escape and lock body scroll while open
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        className={styles.trigger}
        onClick={() => setOpen(true)}
        aria-label="Open navigation menu"
        aria-expanded={open}
      >
        <Menu size={18} />
      </button>

      {open && (
        <div className={styles.backdrop} onClick={() => setOpen(false)} role="presentation">
          <aside
            className={styles.drawer}
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.drawerHead}>
              <BrandLogo href="/" size="sm" />
              <button
                type="button"
                className={styles.closeBtn}
                onClick={() => setOpen(false)}
                aria-label="Close navigation menu"
              >
                <X size={18} />
              </button>
            </div>

            <nav className={styles.navList} aria-label="Mobile main navigation">
              <p className={styles.groupLabel}>Explore Yuverse</p>
              {navItems.map((item) => {
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`${styles.navLink} ${active ? styles.navLinkActive : ""}`}
                    onClick={() => setOpen(false)}
                  >
                    <span>{item.label}</span>
                    <ArrowRight size={14} className={styles.chevron} />
                  </Link>
                );
              })}
            </nav>

            {(isAuthor || isAdmin) && (
              <div className={styles.section}>
                <p className={styles.groupLabel}>Workspaces</p>
                <div className={styles.pillStack}>
                  {isAuthor && (
                    <Link
                      href="/author/dashboard"
                      className={styles.workspaceBtn}
                      onClick={() => setOpen(false)}
                    >
                      Author Studio
                    </Link>
                  )}
                  {isAdmin && (
                    <Link
                      href="/admin/dashboard"
                      className={styles.cmsBtn}
                      onClick={() => setOpen(false)}
                    >
                      Admin CMS
                    </Link>
                  )}
                </div>
              </div>
            )}

            <div className={styles.footer}>
              {isAuthenticated ? (
                <>
                  <Link
                    href="/reader/dashboard"
                    className={styles.primaryBtn}
                    onClick={() => setOpen(false)}
                  >
                    My Library
                  </Link>
                  <Link
                    href="/reader/profile"
                    className={styles.workspaceBtn}
                    onClick={() => setOpen(false)}
                  >
                    My Profile
                  </Link>
                  <form action={signOutAction} style={{ width: "100%" }}>
                    <button type="submit" className={styles.signOutBtn}>
                      Sign Out
                    </button>
                  </form>
                </>
              ) : (
                <>
                  <Link
                    href="/register"
                    className={styles.primaryBtn}
                    onClick={() => setOpen(false)}
                  >
                    Join Yuverse
                  </Link>
                  <Link
                    href="/login"
                    className={styles.workspaceBtn}
                    onClick={() => setOpen(false)}
                  >
                    Sign In
                  </Link>
                </>
              )}
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
