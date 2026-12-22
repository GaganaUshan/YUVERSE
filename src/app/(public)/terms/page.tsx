import type { Metadata } from "next";
import styles from "../public.module.css";

export const metadata: Metadata = {
  title: "Terms & Conditions",
};

export default function TermsPage() {
  return (
    <div className={`container-narrow ${styles.section}`}>
      <p className={styles.eyebrow}>✦ Legal</p>
      <h1 className={styles.sectionTitle} style={{ marginBottom: "1.5rem" }}>
        Terms &amp; Conditions
      </h1>
      <div className={styles.prose}>
        <p>
          By accessing or purchasing digital publications on Yuverse, you agree to these Terms
          &amp; Conditions.
        </p>
        <h2>1. Digital Editions &amp; Licensing</h2>
        <p>
          Purchased digital books (online reader access, PDF, and EPUB downloads) are licensed for
          personal, non-commercial reading by the account holder. Unauthorized redistribution is
          prohibited.
        </p>
        <h2>2. Pricing &amp; Currencies</h2>
        <p>
          Books are offered in Sri Lankan Rupees (LKR) and US Dollars (USD). Entitlements are
          granted exclusively upon server-verified payment confirmation from PayHere.
        </p>
        <h2>3. Refunds &amp; Access Policy</h2>
        <p>
          Approved refunds are processed by Yuverse Finance Administrators and follow the
          configured entitlement revocation policy.
        </p>
      </div>
    </div>
  );
}
