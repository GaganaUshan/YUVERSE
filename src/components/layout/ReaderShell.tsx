"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bookmark,
  BookOpen,
  Clock,
  Heart,
  Home,
  Library,
  LogOut,
  Receipt,
  Search,
  Settings,
  User,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Badge } from "@/components/ui/Badge";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { signOutAction } from "@/services/auth/actions";
import styles from "./ReaderShell.module.css";

const READER_NAV = [
  { href: "/reader/dashboard", label: "Dashboard", icon: <Home size={18} /> },
  { href: "/reader/library", label: "My Library", icon: <Library size={18} /> },
  { href: "/reader/purchased", label: "Purchased Books", icon: <BookOpen size={18} /> },
  { href: "/reader/history", label: "Reading History", icon: <Clock size={18} /> },
  { href: "/reader/wishlist", label: "Saved Wishlist", icon: <Heart size={18} /> },
  { href: "/reader/bookmarks", label: "Bookmarks", icon: <Bookmark size={18} /> },
  { href: "/reader/orders", label: "Orders", icon: <Receipt size={18} /> },
  { href: "/reader/profile", label: "Profile", icon: <User size={18} /> },
  { href: "/reader/settings", label: "Settings", icon: <Settings size={18} /> },
];

export function ReaderShell({
  children,
  userEmail,
  avatarUrl,
  isDevPreview,
}: {
  children: ReactNode;
  userEmail: string;
  avatarUrl?: string | null;
  isDevPreview: boolean;
}) {
  const pathname = usePathname();
  const displayHandle = userEmail.split("@")[0] ?? "Reader";

  return (
    <div className={styles.layout}>
      <aside className={styles.rail} aria-label="Reader portal navigation">
        <div className={styles.railBrand}>
          <BrandLogo href="/" size="sm" variant="emblem" />
        </div>

        <nav className={styles.railNav}>
          {READER_NAV.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                title={item.label}
                aria-label={item.label}
                className={`${styles.railLink} ${active ? styles.railLinkActive : ""}`}
              >
                {item.icon}
              </Link>
            );
          })}
        </nav>

        <div className={styles.railBottom}>
          {!isDevPreview && (
            <form action={signOutAction}>
              <button
                type="submit"
                title="Sign Out"
                aria-label="Sign Out"
                className={styles.railLink}
                style={{ border: 0, background: "transparent", cursor: "pointer" }}
              >
                <LogOut size={18} />
              </button>
            </form>
          )}
        </div>
      </aside>

      <div className={styles.mainWrap}>
        <header className={styles.topBar}>
          <form action="/catalogue" method="GET" className={styles.searchForm}>
            <Search size={17} aria-hidden="true" />
            <input
              type="search"
              name="q"
              placeholder="Search book name, author, edition..."
              className={styles.searchInput}
              aria-label="Search books"
            />
          </form>

          <div className={styles.userArea}>
            {isDevPreview && <Badge tone="warning">Dev Preview</Badge>}
            <ThemeToggle />
            <Link href="/reader/profile" className={styles.avatarPill}>
              <span className={styles.avatarDot} style={{ overflow: "hidden" }}>
                {avatarUrl ? (
                  <Image
                    src={avatarUrl}
                    alt={displayHandle}
                    width={34}
                    height={34}
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  />
                ) : (
                  <span aria-hidden="true">{displayHandle.charAt(0).toUpperCase()}</span>
                )}
              </span>
              <span>{displayHandle}</span>
            </Link>
          </div>
        </header>

        <main className={styles.content}>{children}</main>
      </div>
    </div>
  );
}
