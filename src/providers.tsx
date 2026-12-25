import type { ReactNode } from "react";
import { MotionConfig } from "motion/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

/** --ease-out and --ease-move from index.css, for Motion. */
export const EASE_OUT = [0.22, 1, 0.36, 1] as const;
export const EASE_MOVE = [0.65, 0, 0.35, 1] as const;

const queries = new QueryClient({
  defaultOptions: { queries: { staleTime: 5 * 60_000, refetchOnWindowFocus: false } },
});

/** Motion springs by default. Here things settle and nothing bounces, and reduced motion is respected. */
export default function Providers({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queries}>
      <MotionConfig reducedMotion="user" transition={{ duration: 0.6, ease: EASE_OUT }}>{children}</MotionConfig>
    </QueryClientProvider>
  );
}
