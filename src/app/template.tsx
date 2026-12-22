import type { ReactNode } from "react";

/**
 * Next.js App Router template: runs a calm, modern-futuristic entrance
 * animation on every route transition without jarring motion.
 */
export default function Template({ children }: { children: ReactNode }) {
  return <div className="page-transition">{children}</div>;
}
