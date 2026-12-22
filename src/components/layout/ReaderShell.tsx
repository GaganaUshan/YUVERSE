"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bookmark,
  BookOpen,
  Clock,
  LayoutDashboard,
  Library,
  Menu,
  Receipt,
  Settings,
  User,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { signOutAction } from "@/services/auth/actions";
import styles from "./AdminShell.module.css";

const READER_NAV = [
  { href: "/reader/dashboard", label: "Dashboard", icon: <LayoutDashboard size={17} /> },
  { href: "/reader/library", label: "My Library", icon: <Library size={17} /> },
  { href: "/reader/purchased", label: "Purchased Books", icon: <BookOpen size={17} /> },
  { href: "/reader/history", label: "Reading History", icon: <Clock size={17} /> },
  { href: "/reader/bookmarks", label: "Bookmarks", icon: <Bookmark size={17} /> },
  { href: "/reader/orders", label: "Orders", icon: <Receipt size={17} /> },
  { href: "/reader/profile", label: "Profile", icon: <User size={17} /> },
  { href: "/reader/settings", label: "Reading Settings", icon: <Settings size={17} /> },
];

export function ReaderShell({
  children,
  userEmail,
  isDevPreview,
}: {
  children: ReactNode;
  userEmail: string;
  isDevPreview: boolean;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className={styles.layout}>
      <aside className={`${styles.sidebar} ${mobileOpen ? styles.sidebarOpen : ""}`}>
        <div className={styles.sidebarHeader}>
          <BrandLogo href="/" size="sm" />
          <button
            type="button"
            className={styles.mobileClose}
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <nav className={styles.nav} aria-label="Reader portal navigation">
          <div className={styles.navGroup}>
            <p className={styles.groupLabel}>Reader Portal</p>
            {READER_NAV.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`${styles.navLink} ${active ? styles.navLinkActive : ""}`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>

        <div className={styles.sidebarFooter}>
          <div className={styles.userMeta}>
            <p className={styles.userEmail}>{userEmail}</p>
            <Badge tone="gold">Reader</Badge>
          </div>
          <div className={styles.footerBtns}>
            <Button href="/catalogue" variant="ghost" size="sm" fullWidth>
              Browse Bookstore
            </Button>
            {!isDevPreview && (
              <form action={signOutAction} style={{ width: "100%" }}>
                <Button type="submit" variant="outline" size="sm" fullWidth>
                  Sign Out
                </Button>
              </form>
            )}
          </div>
        </div>
      </aside>

      <div className={styles.mainWrap}>
        <header className={styles.topBar}>
          <button
            type="button"
            className={styles.mobileTrigger}
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
          >
            <Menu size={20} />
          </button>
          <p className={styles.topBarTitle}>YUVERSE READER PORTAL</p>
          <div className={styles.topBarRight}>
            {isDevPreview && <Badge tone="warning">Dev Preview</Badge>}
          </div>
        </header>

        <main className={styles.content}>{children}</main>
      </div>
    </div>
  );
}
