/**
 * Centralized Z-Index Layer Hierarchy for SKSSF Guide Game.
 * Guarantees deterministic stacking order across sticky headers, bottom nav,
 * slide-out side drawer, primary & nested modals, backdrop-blur coach spotlights,
 * coin flight animations, and top-level toast notifications.
 */

export const Z_INDEX = {
  BASE: 0,
  CONTENT_ELEVATED: 10,
  STICKY_HEADER: 30,
  BOTTOM_NAV: 40,
  FLOATING_ACTION: 45,
  DRAWER_BACKDROP: 60,
  DRAWER_PANEL: 65,
  MODAL_BACKDROP: 80,
  MODAL_PANEL: 85,
  NESTED_MODAL_BACKDROP: 100,
  NESTED_MODAL_PANEL: 105,
  COACH_SPOTLIGHT: 120,
  COIN_CELEBRATION: 140,
  COIN_PARTICLES: 145,
  TOAST: 160,
} as const;

export type ZIndexLayer = keyof typeof Z_INDEX;

/**
 * Static Tailwind arbitrary z-index classes (declared literally so Tailwind v4
 * scanner preserves every single token in the production stylesheet).
 */
export const Z_CLASS = {
  BASE: 'z-0',
  CONTENT_ELEVATED: 'z-10',
  STICKY_HEADER: 'z-[30]',
  BOTTOM_NAV: 'z-[40]',
  FLOATING_ACTION: 'z-[45]',
  DRAWER_BACKDROP: 'z-[60]',
  DRAWER_PANEL: 'z-[65]',
  MODAL_BACKDROP: 'z-[80]',
  MODAL_PANEL: 'z-[85]',
  NESTED_MODAL_BACKDROP: 'z-[100]',
  NESTED_MODAL_PANEL: 'z-[105]',
  COACH_SPOTLIGHT: 'z-[120]',
  COIN_CELEBRATION: 'z-[140]',
  COIN_PARTICLES: 'z-[145]',
  TOAST: 'z-[160]',
} as const;
