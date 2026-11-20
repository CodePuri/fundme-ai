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

export const EMIL_SPRINGS = {
  // Quick punchy micro-interactions (buttons, checkboxes, toggles) < 200ms
  tactileTap: {
    type: "spring",
    stiffness: 450,
    damping: 28,
    mass: 0.8,
  } as Transition,

  // Fluid pill indicator sliding (tabs, segmented controls)
  pillSnap: {
    type: "spring",
    stiffness: 380,
    damping: 30,
    mass: 0.9,
  } as Transition,

  // Radial gauge and metric meters
  gaugeSpring: {
    type: "spring",
    stiffness: 140,
    damping: 18,
    mass: 1.2,
  } as Transition,

  // Smooth drawer, modal, and lightbox presentations
  drawerSlide: {
    type: "spring",
    stiffness: 260,
    damping: 26,
    mass: 1,
  } as Transition,

  // Soft organic floating or particle flutter
  particleFlutter: {
    type: "spring",
    stiffness: 180,
    damping: 14,
    mass: 0.6,
  } as Transition,
};

export const springPresets = {
  snappy: { type: "spring", stiffness: 400, damping: 25 },
  gentle: { type: "spring", stiffness: 200, damping: 20 },
  bouncy: { type: "spring", stiffness: 300, damping: 15 },
  slow: { type: "spring", stiffness: 100, damping: 20 },
};

export interface SavingsMetrics {
  submissions: number;
  hoursSaved: number;
  capitalSavedInr: number;
  capitalSavedUsd: number;
  vcBoomDeltaInr: number;
}

/**
 * Calculates real-world founder savings compared to manual copy-paste and agency scouts.
 * Standard benchmark: 5.5 hours per portal (custom essay answers, partner research, deck reformats).
 * Founder opportunity cost: ₹2,500/hr ($30/hr).
 */
export function calculateSavings(submissionCount: number, hourlyRateInr = 2500): SavingsMetrics {
  const clamped = Math.max(1, Math.min(30, submissionCount));
  const hoursSaved = Math.round(clamped * 5.2);
  const manualLaborCostInr = hoursSaved * hourlyRateInr;
  const fundMeCostInr = 3000;
  const capitalSavedInr = Math.max(0, manualLaborCostInr - fundMeCostInr);
  const capitalSavedUsd = Math.round(capitalSavedInr / 86);
  // VC Boom standard price: $297 (~₹25,500)
  const vcBoomDeltaInr = Math.max(0, 25500 - fundMeCostInr);

  return {
    submissions: clamped,
    hoursSaved,
    capitalSavedInr,
    capitalSavedUsd,
    vcBoomDeltaInr,
  };
}

/**
 * Lightweight, zero-dependency celebration particle burst for milestone achievements.
 */
export function triggerConfettiBurst(originX?: number, originY?: number): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  const count = 32;
  const colors = ["#F59E0B", "#D97706", "#10B981", "#3B82F6", "#EC4899", "#FFFFFF"];
  const x = originX ?? window.innerWidth / 2;
  const y = originY ?? window.innerHeight / 2;

  const container = document.createElement("div");
  container.style.position = "fixed";
  container.style.left = "0";
  container.style.top = "0";
  container.style.width = "100%";
  container.style.height = "100%";
  container.style.pointerEvents = "none";
  container.style.zIndex = "9999";
  document.body.appendChild(container);

  for (let i = 0; i < count; i++) {
    const particle = document.createElement("div");
    const color = colors[Math.floor(Math.random() * colors.length)];
    const size = Math.floor(Math.random() * 8) + 4;
    const angle = Math.random() * Math.PI * 2;
    const velocity = Math.random() * 260 + 120;
    const targetX = Math.cos(angle) * velocity;
    const targetY = Math.sin(angle) * velocity + 150; // gravity
    const rotation = Math.random() * 720 - 360;

    particle.style.position = "absolute";
    particle.style.left = `${x}px`;
    particle.style.top = `${y}px`;
    particle.style.width = `${size}px`;
    particle.style.height = `${size * (Math.random() > 0.5 ? 1 : 2)}px`;
    particle.style.backgroundColor = color;
    particle.style.borderRadius = Math.random() > 0.5 ? "2px" : "50%";
    particle.style.opacity = "1";
    particle.style.transition = "transform 0.85s cubic-bezier(0.12, 0.8, 0.32, 1), opacity 0.85s ease-out";
    container.appendChild(particle);

    requestAnimationFrame(() => {
      particle.style.transform = `translate(${targetX}px, ${targetY}px) rotate(${rotation}deg)`;
      particle.style.opacity = "0";
    });
  }

  setTimeout(() => {
    container.remove();
  }, 1000);
}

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
