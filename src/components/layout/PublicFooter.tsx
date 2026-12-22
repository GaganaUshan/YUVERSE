import Link from "next/link";
import { BrandLogo } from "@/components/ui/BrandLogo";
import styles from "./PublicFooter.module.css";

export function PublicFooter() {
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.grid}`}>
        <div className={styles.brandCol}>
          <BrandLogo href="/" size="sm" showTagline />
          <p className={styles.blurb}>
            An independent digital publishing house and literary ecosystem based in Sri Lanka,
            bringing imaginative worlds and multi-author chronicles to readers worldwide.
          </p>
        </div>

        <div>
          <p className={styles.colTitle}>Explore</p>
          <ul className={styles.list}>
            <li><Link href="/catalogue">Book Catalogue</Link></li>
            <li><Link href="/authors">Author Directory</Link></li>
            <li><Link href="/universes">Fictional Universes</Link></li>
            <li><Link href="/series">Book Series</Link></li>
          </ul>
        </div>

        <div>
          <p className={styles.colTitle}>Publishing House</p>
          <ul className={styles.list}>
            <li><Link href="/about">About Yuverse</Link></li>
            <li><Link href="/submissions">Submit a Manuscript</Link></li>
            <li><Link href="/contact">Contact Us</Link></li>
            <li><Link href="/admin/dashboard">Editorial CMS</Link></li>
          </ul>
        </div>

        <div>
          <p className={styles.colTitle}>Legal</p>
          <ul className={styles.list}>
            <li><Link href="/privacy">Privacy Policy</Link></li>
            <li><Link href="/terms">Terms &amp; Conditions</Link></li>
          </ul>
        </div>
      </div>

      <div className={`container ${styles.bottom}`}>
        <p>© {new Date().getFullYear()} Yuverse Publishing. All rights reserved.</p>
        <p className={styles.currencies}>Supporting LKR &amp; USD Digital Editions</p>
      </div>
    </footer>
  );
}
