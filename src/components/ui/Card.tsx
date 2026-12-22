import type { ReactNode } from "react";
import styles from "./Card.module.css";

interface CardProps {
  children: ReactNode;
  variant?: "surface" | "translucent" | "outlined";
  padding?: "sm" | "md" | "lg";
  className?: string;
}

export function Card({
  children,
  variant = "surface",
  padding = "md",
  className = "",
}: CardProps) {
  return (
    <div className={`${styles.card} ${styles[variant]} ${styles[`pad-${padding}`]} ${className}`}>
      {children}
    </div>
  );
}
