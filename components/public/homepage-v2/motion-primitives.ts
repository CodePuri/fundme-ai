import type { Transition, Variants } from "framer-motion";

export const EASINGS = {
  briskOut: [0.16, 1, 0.3, 1] as const,
  smoothSettle: [0.22, 1, 0.36, 1] as const,
};

export const SPRINGS = {
  snappy: { type: "spring", stiffness: 320, damping: 28, mass: 0.6 } as const,
  gentle: { type: "spring", stiffness: 220, damping: 32, mass: 0.8 } as const,
  bouncy: { type: "spring", stiffness: 400, damping: 15, mass: 0.5 } as const,
  micro: { type: "spring", stiffness: 500, damping: 30, mass: 0.4 } as const,
};

export type SpringPreset = keyof typeof SPRINGS;

/**
 * Returns a Framer Motion spring config or instant transition if reduced motion is requested.
 * Safe for SSR hydration - never strips initial/animate props.
 */
export function getSafeSpring(name: SpringPreset, reduceMotion: boolean | null): Transition {
  if (reduceMotion) {
    return { duration: 0 };
  }
  return SPRINGS[name];
}

/**
 * Returns safe transition with given easing curve or duration 0 for reduced motion.
 */
export function getSafeEase(
  ease: keyof typeof EASINGS = "briskOut",
  duration = 0.5,
  reduceMotion: boolean | null = false
): Transition {
  if (reduceMotion) {
    return { duration: 0 };
  }
  return { duration, ease: EASINGS[ease] };
}

/**
 * Composite-only fadeInUp variants using transform (y) and opacity.
 */
export function getFadeInUpVariants(reduceMotion: boolean | null): Variants {
  return {
    hidden: {
      opacity: 0,
      y: reduceMotion ? 0 : 20,
    },
    visible: {
      opacity: 1,
      y: 0,
      transition: reduceMotion
        ? { duration: 0 }
        : {
            duration: 0.45,
            ease: EASINGS.briskOut,
          },
    },
  };
}

/**
 * Stagger container variants.
 */
export function getStaggerContainer(staggerDelay = 0.08, reduceMotion: boolean | null = false): Variants {
  return {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: reduceMotion ? 0 : staggerDelay,
        delayChildren: reduceMotion ? 0 : 0.05,
      },
    },
  };
}

/**
 * 3D tactile card tilt helper based on mouse coordinates relative to element.
 */
export function calculateTilt(
  event: React.MouseEvent<HTMLElement>,
  element: HTMLElement,
  maxRotation = 6
): { rotateX: number; rotateY: number } {
  const rect = element.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;
  const centerX = rect.width / 2;
  const centerY = rect.height / 2;

  const rotateX = -((y - centerY) / centerY) * maxRotation;
  const rotateY = ((x - centerX) / centerX) * maxRotation;

  return {
    rotateX: Math.max(-maxRotation, Math.min(maxRotation, rotateX)),
    rotateY: Math.max(-maxRotation, Math.min(maxRotation, rotateY)),
  };
}
