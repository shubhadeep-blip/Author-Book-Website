import type { ReactNode } from "react";
import { MotionConfig } from "motion/react";

/** --ease-out from index.css, for Motion. */
export const EASE_OUT = [0.22, 1, 0.36, 1] as const;

/** Motion springs by default. Here things settle and nothing bounces, and reduced motion is respected. */
export default function Providers({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user" transition={{ duration: 0.6, ease: EASE_OUT }}>{children}</MotionConfig>;
}
