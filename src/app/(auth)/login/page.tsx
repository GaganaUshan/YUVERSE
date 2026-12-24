import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { LoginForm } from "./LoginForm";
import styles from "../auth.module.css";

export const metadata: Metadata = {
  title: "Sign In",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string; reset?: string }>;
}) {
  const params = await searchParams;
  const notice =
    params.reset === "success"
      ? "Your password has been updated. Please sign in with your new credentials."
      : undefined;

  return (
    <Card variant="translucent" padding="lg">
      <div className={styles.cardHeader}>
        <p className={styles.eyebrow}>✦ Welcome Back ✦</p>
        <h1 className={styles.heading}>Sign In</h1>
        <p className={styles.subheading}>
          Access your personal library, bookmarks, and author studio.
        </p>
      </div>

      <GoogleSignInButton redirectTo={params.redirect} label="Continue with Google" />

      <LoginForm redirectTo={params.redirect} notice={notice} />

      <p className={styles.switchPrompt}>
        New to Yuverse?{" "}
        <Link href="/register" className={styles.linkGold}>
          Create a Reader Account
        </Link>
      </p>
    </Card>
  );
}
