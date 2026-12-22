import { BrandLogo } from "@/components/ui/BrandLogo";
import { Button } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        padding: "2rem",
        gap: "1.25rem",
      }}
    >
      <BrandLogo size="md" />
      <p style={{ color: "var(--accent-gold)", letterSpacing: "0.2em", fontSize: "0.8rem" }}>
        ✦ 404 — UNCHARTED CHAPTER ✦
      </p>
      <h1 style={{ fontSize: "clamp(2rem, 5vw, 3.5rem)" }}>This Page Does Not Exist</h1>
      <p style={{ color: "var(--text-secondary)", maxWidth: "460px" }}>
        The volume or chronicle you are looking for may have moved or has not yet been published.
      </p>
      <Button href="/" variant="primary">
        Return to Yuverse
      </Button>
    </main>
  );
}
