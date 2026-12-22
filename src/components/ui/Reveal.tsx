import type { ReactNode } from "react";
import styles from "./Reveal.module.css";

interface RevealProps {
  children: ReactNode;
  delayMs?: number;
  className?: string;
}

/**
 * Pure-CSS serene entrance glide — never traps content at opacity: 0.
 */
export function Reveal({ children, delayMs = 0, className = "" }: RevealProps) {
  return (
    <div
      className={`${styles.reveal} ${className}`}
      style={delayMs > 0 ? { animationDelay: `${delayMs}ms` } : undefined}
    >
      {children}
    </div>
  );
}
