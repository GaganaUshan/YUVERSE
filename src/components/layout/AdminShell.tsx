"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  Coins,
  CreditCard,
  FileClock,
  Globe2,
  Image as ImageIcon,
  LayoutDashboard,
  Layers,
  Mail,
  Menu,
  MessageSquare,
  Receipt,
  Settings,
  Shield,
  Sparkles,
  Users,
  UserCheck,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { signOutAction } from "@/services/auth/actions";
import type { RoleSlug } from "@/types/domain";
import styles from "./AdminShell.module.css";

interface NavItem {
  href: string;
  label: string;
  icon: ReactNode;
  roles: RoleSlug[];
}

const NAV_GROUPS: Array<{ label: string; items: NavItem[] }> = [
  {
    label: "Overview",
    items: [
      {
        href: "/admin/dashboard",
        label: "Dashboard",
        icon: <LayoutDashboard size={17} />,
        roles: ["super_admin", "publishing_admin", "finance_admin"],
      },
    ],
  },
  {
    label: "Publishing House",
    items: [
      {
        href: "/admin/books",
        label: "Books & Approvals",
        icon: <BookOpen size={17} />,
        roles: ["super_admin", "publishing_admin"],
      },
      {
        href: "/admin/authors",
        label: "Authors",
        icon: <UserCheck size={17} />,
        roles: ["super_admin", "publishing_admin"],
      },
      {
        href: "/admin/characters",
        label: "Characters",
        icon: <Sparkles size={17} />,
        roles: ["super_admin", "publishing_admin"],
      },
      {
        href: "/admin/series",
        label: "Book Series",
        icon: <Layers size={17} />,
        roles: ["super_admin", "publishing_admin"],
      },
      {
        href: "/admin/universes",
        label: "Universes",
        icon: <Globe2 size={17} />,
        roles: ["super_admin", "publishing_admin"],
      },
      {
        href: "/admin/reviews",
        label: "Reviews",
        icon: <MessageSquare size={17} />,
        roles: ["super_admin", "publishing_admin"],
      },
      {
        href: "/admin/inbox",
        label: "Editorial Inbox",
        icon: <Mail size={17} />,
        roles: ["super_admin", "publishing_admin"],
      },
      {
        href: "/admin/media",
        label: "Media Library",
        icon: <ImageIcon size={17} />,
        roles: ["super_admin", "publishing_admin"],
      },
    ],
  },
  {
    label: "Commerce & Finance",
    items: [
      {
        href: "/admin/readers",
        label: "Readers",
        icon: <Users size={17} />,
        roles: ["super_admin", "publishing_admin", "finance_admin"],
      },
      {
        href: "/admin/orders",
        label: "Orders",
        icon: <Receipt size={17} />,
        roles: ["super_admin", "finance_admin"],
      },
      {
        href: "/admin/payments",
        label: "Payments",
        icon: <CreditCard size={17} />,
        roles: ["super_admin", "finance_admin"],
      },
      {
        href: "/admin/royalties",
        label: "Royalties",
        icon: <Coins size={17} />,
        roles: ["super_admin", "finance_admin"],
      },
      {
        href: "/admin/reports",
        label: "Reports",
        icon: <BarChart3 size={17} />,
        roles: ["super_admin", "finance_admin"],
      },
    ],
  },
  {
    label: "Platform & Security",
    items: [
      {
        href: "/admin/settings",
        label: "Settings & CMS",
        icon: <Settings size={17} />,
        roles: ["super_admin", "publishing_admin"],
      },
      {
        href: "/admin/roles",
        label: "Users & Roles",
        icon: <Shield size={17} />,
        roles: ["super_admin"],
      },
      {
        href: "/admin/audit-logs",
        label: "Audit Logs",
        icon: <FileClock size={17} />,
        roles: ["super_admin", "publishing_admin", "finance_admin"],
      },
    ],
  },
];

interface AdminShellProps {
  children: ReactNode;
  userEmail: string;
  roles: RoleSlug[];
  isDevPreview: boolean;
}

export function AdminShell({ children, userEmail, roles, isDevPreview }: AdminShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const visibleGroups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => item.roles.some((r) => roles.includes(r))),
  })).filter((g) => g.items.length > 0);

  return (
    <div className={styles.layout}>
      <aside className={`${styles.sidebar} ${mobileOpen ? styles.sidebarOpen : ""}`}>
        <div className={styles.sidebarHeader}>
          <BrandLogo href="/admin/dashboard" size="sm" />
          <button
            type="button"
            className={styles.mobileClose}
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <nav className={styles.nav} aria-label="Admin CMS navigation">
          {visibleGroups.map((group) => (
            <div key={group.label} className={styles.navGroup}>
              <p className={styles.groupLabel}>{group.label}</p>
              {group.items.map((item) => {
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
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
            <p className={styles.userEmail}>{userEmail}</p>
            <Badge tone="gold">{roles[0]?.replace("_", " ") ?? "admin"}</Badge>
          </div>
          <div className={styles.footerBtns}>
            <Button href="/" variant="ghost" size="sm" fullWidth>
              Public Site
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
          <p className={styles.topBarTitle}>YUVERSE ADMINISTRATIVE CMS</p>
          <div className={styles.topBarRight}>
            {isDevPreview && <Badge tone="warning">Dev Preview</Badge>}
            <ThemeToggle />
          </div>
        </header>

        <main className={styles.content}>
          {isDevPreview && (
            <div className={styles.devNotice}>
              <strong>Development Preview Mode:</strong> Supabase credentials are not yet set in{" "}
              <code>.env.local</code>. Displaying sample structure; connect Supabase and run
              migrations to enable live database persistence and MFA enforcement.
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
