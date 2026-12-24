import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { RegisterForm } from "./RegisterForm";
import styles from "../auth.module.css";

export const metadata: Metadata = {
  title: "Create Account",
};

export default function RegisterPage() {
  return (
    <Card variant="translucent" padding="lg">
      <div className={styles.cardHeader}>
        <p className={styles.eyebrow}>✦ Join the Literary Circle ✦</p>
        <h1 className={styles.heading}>Create Account</h1>
        <p className={styles.subheading}>
          Purchase editions in LKR or USD, sync reading progress, and collect bookmarks.
        </p>
      </div>

      <GoogleSignInButton label="Sign Up with Google" />

      <RegisterForm />

      <p className={styles.switchPrompt}>
        Already have an account?{" "}
        <Link href="/login" className={styles.linkGold}>
          Sign In
        </Link>
      </p>
    </Card>
  );
}
