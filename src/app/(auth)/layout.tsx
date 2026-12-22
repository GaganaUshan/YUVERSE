import type { ReactNode } from "react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import styles from "./auth.module.css";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <BrandLogo size="md" showTagline />
      </header>
      <main className={styles.main}>{children}</main>
      <footer className={styles.footer}>
        <p>© {new Date().getFullYear()} Yuverse Publishing. All rights reserved.</p>
      </footer>
    </div>
  );
}
