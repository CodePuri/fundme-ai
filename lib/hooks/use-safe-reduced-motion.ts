import { useReducedMotion } from "framer-motion";
import { useMounted } from "./use-mounted";

/**
 * Safely resolves OS reduced-motion preference post-mount without hydration mismatches.
 * Returns `false` on the server and initial client render, then `Boolean(mounted && prefersReduced)`
 * strictly for disabling continuous infinite loops post-mount.
 * Root motion reduction is handled via `<MotionConfig reducedMotion="user">`.
 */
export function useSafeReducedMotion(): boolean {
  const mounted = useMounted();
  const prefersReduced = useReducedMotion();
  return Boolean(mounted && prefersReduced);
}
