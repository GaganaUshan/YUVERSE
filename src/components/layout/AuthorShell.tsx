"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Bell,
  BookOpen,
  Coins,
  FilePlus2,
  FileText,
  Image as ImageIcon,
  LayoutDashboard,
  Menu,
  Send,
  Sparkles,
  Upload,
  User,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { signOutAction } from "@/services/auth/actions";
import styles from "./AdminShell.module.css";

const AUTHOR_GROUPS = [
  {
    label: "Studio",
    items: [
      { href: "/author/dashboard", label: "Dashboard", icon: <LayoutDashboard size={17} /> },
      { href: "/author/books", label: "My Books", icon: <BookOpen size={17} /> },
      { href: "/author/books/new", label: "Create Book", icon: <FilePlus2 size={17} /> },
      { href: "/author/manuscripts", label: "Manuscripts", icon: <Upload size={17} /> },
      { href: "/author/characters", label: "Characters", icon: <Sparkles size={17} /> },
      { href: "/author/media", label: "Media Library", icon: <ImageIcon size={17} /> },
      { href: "/author/submissions", label: "Submissions", icon: <Send size={17} /> },
    ],
  },
  {
    label: "Sales & Royalties",
    items: [
      { href: "/author/analytics", label: "Sales Analytics", icon: <BarChart3 size={17} /> },
      { href: "/author/earnings", label: "Earnings", icon: <Coins size={17} /> },
      { href: "/author/statements", label: "Statements", icon: <FileText size={17} /> },
    ],
  },
  {
    label: "Account",
    items: [
      { href: "/author/profile", label: "Author Profile", icon: <User size={17} /> },
      { href: "/author/notifications", label: "Notifications", icon: <Bell size={17} /> },
    ],
  },
];

export function AuthorShell({
  children,
  userEmail,
  penName,
  isDevPreview,
}: {
  children: ReactNode;
  userEmail: string;
  penName: string;
  isDevPreview: boolean;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className={styles.layout}>
      <aside className={`${styles.sidebar} ${mobileOpen ? styles.sidebarOpen : ""}`}>
        <div className={styles.sidebarHeader}>
          <BrandLogo href="/author/dashboard" size="sm" />
          <button
            type="button"
            className={styles.mobileClose}
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <nav className={styles.nav} aria-label="Author workspace navigation">
          {AUTHOR_GROUPS.map((group) => (
            <div key={group.label} className={styles.navGroup}>
              <p className={styles.groupLabel}>{group.label}</p>
              {group.items.map((item) => {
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
          ))}
        </nav>

        <div className={styles.sidebarFooter}>
          <div className={styles.userMeta}>
            <strong style={{ fontSize: "0.85rem" }}>{penName}</strong>
            <p className={styles.userEmail}>{userEmail}</p>
            <Badge tone="gold">Author Studio</Badge>
          </div>
          <div className={styles.footerBtns}>
            <Button href="/reader/library" variant="ghost" size="sm" fullWidth>
              Switch to Reader Portal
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
          <p className={styles.topBarTitle}>YUVERSE AUTHOR WORKSPACE</p>
          <div className={styles.topBarRight}>
            {isDevPreview && <Badge tone="warning">Dev Preview</Badge>}
            <ThemeToggle />
          </div>
        </header>

        <main className={styles.content}>{children}</main>
      </div>
    </div>
  );
}
