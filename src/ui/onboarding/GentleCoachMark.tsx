import React, { useCallback, useEffect, useId, useLayoutEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  canShowWelcomeGiftHint,
  markCoachMarkSeen,
  markTutorialCompletedNow,
  recordWelcomeGiftHintShown,
  shouldShowCoachMark,
  subscribeOnboardingHints,
  type CoachMarkKey,
} from '../../storage/prefs/onboardingHints';
import { useRegisterModal } from '../../utils/modalStack';
import { Z_CLASS } from '../../utils/zIndexScale';
import { sound } from '../../audio/ui-sfx/sound';
import type { CoachTargetId } from '../../types/appContracts';

export interface GentleCoachMarkProps {
  hintKey: CoachMarkKey;
  messageMl: string;
  targetId?: CoachTargetId;
  active?: boolean;
  stepNumber?: number;
  totalSteps?: number;
  onStepComplete?: () => void;
  onSkipAll?: () => void;
  /** Legacy unused alignment prop kept for backward compatibility */
  align?: 'left' | 'right' | 'center';
  /** Legacy unused label prop kept for backward compatibility */
  targetLabelMl?: string;
  className?: string;
}

interface MeasuredRect {
  top: number;
  left: number;
  width: number;
  height: number;
  right: number;
  bottom: number;
}

const HINT_TO_TARGET_ID: Partial<Record<CoachMarkKey, CoachTargetId>> = {
  menu_drawer: 'menu-drawer',
  bell: 'bell',
  settings_gear: 'settings-gear',
  game_quickbar: 'game-quickbar',
  game_toggle: 'game-quickbar',
  play_game_cta: 'play-game-cta',
  community_tab: 'community-tab',
  home_wall: 'community-tab',
  profile_tab: 'profile-tab',
};

/**
 * Pure Geometric Directional Pointer Arrow SVG (ZERO hand/finger graphics!).
 * Points cleanly toward the real on-screen switch inside the cutout hole.
 */
export const GeometricPointerArrowSvg: React.FC<{
  direction?: 'up' | 'down' | 'left' | 'right';
  className?: string;
}> = ({ direction = 'up', className = 'w-9 h-9' }) => {
  const uid = useId().replace(/:/g, '');
  const gradId = `geoArrowGrad_${uid}`;
  const rotation =
    direction === 'down'
      ? 'rotate-180'
      : direction === 'left'
        ? '-rotate-90'
        : direction === 'right'
          ? 'rotate-90'
          : '';

  return (
    <svg
      viewBox="0 0 48 48"
      className={`${className} ${rotation}`}
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="24" y1="4" x2="24" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="55%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#10B981" />
        </linearGradient>
      </defs>
      {/* Clean Geometric Chevron + Diamond Tail */}
      <path
        d="M24 6L37 22H29.5V34L24 41L18.5 34V22H11L24 6Z"
        fill={`url(#${gradId})`}
        stroke="#0F172A"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <polygon points="24,13 28,20 20,20" fill="#FFFBEB" opacity="0.85" />
    </svg>
  );
};

function clampCutoutRect(rect: DOMRect, vw: number, vh: number, pad = 6): MeasuredRect {
  const top = Math.max(2, Math.round(rect.top - pad));
  const left = Math.max(2, Math.round(rect.left - pad));
  const right = Math.min(vw - 2, Math.round(rect.right + pad));
  const bottom = Math.min(vh - 2, Math.round(rect.bottom + pad));
  return {
    top,
    left,
    right,
    bottom,
    width: Math.max(24, right - left),
    height: Math.max(24, bottom - top),
  };
}

/**
 * Real-Target Cutout-Hole Blur Spotlight Coach Mark:
 * - Measures the ACTUAL DOM switch via `getBoundingClientRect` + `ResizeObserver`.
 * - Blurs and dims ONLY the 4 regions surrounding the real switch, leaving a true
 *   razor-sharp unblurred Cutout Hole right over the live UI switch!
 * - Zero synthetic center pills and zero hand/finger graphics — uses ONLY a pure
 *   Geometric Pointer Arrow + Target Ripple Ring + crisp white Malayalam copy.
 * - NEVER auto-dismisses; closes strictly on user tap.
 */
export const GentleCoachMark: React.FC<GentleCoachMarkProps> = ({
  hintKey,
  messageMl,
  targetId,
  active = true,
  stepNumber,
  totalSteps,
  onStepComplete,
  onSkipAll,
}) => {
  const [visible, setVisible] = useState(false);
  const [resetTick, setResetTick] = useState(0);
  const [rect, setRect] = useState<MeasuredRect | null>(null);
  const [viewport, setViewport] = useState<{ w: number; h: number }>(() =>
    typeof window !== 'undefined'
      ? { w: window.innerWidth, h: window.innerHeight }
      : { w: 390, h: 844 }
  );

  const resolvedTargetId = targetId || HINT_TO_TARGET_ID[hintKey];

  useEffect(() => {
    return subscribeOnboardingHints((st) => {
      setResetTick(st.resetVersion);
    });
  }, []);

  useEffect(() => {
    if (!active) {
      setVisible(false);
      return;
    }
    setVisible(shouldShowCoachMark(hintKey));
  }, [active, hintKey, resetTick]);

  const measureTarget = useCallback(() => {
    if (typeof window === 'undefined' || !resolvedTargetId) {
      setRect(null);
      return;
    }
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    setViewport({ w: vw, h: vh });

    const el = document.querySelector<HTMLElement>(`[data-tour-target="${resolvedTargetId}"]`);
    if (!el) {
      setRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) {
      setRect(null);
      return;
    }
    setRect(clampCutoutRect(r, vw, vh, 6));
  }, [resolvedTargetId]);

  useLayoutEffect(() => {
    if (!visible) return;
    const el = resolvedTargetId
      ? document.querySelector<HTMLElement>(`[data-tour-target="${resolvedTargetId}"]`)
      : null;

    // Smoothly scroll off-screen targets (like the Play Game area at bottom) into view before spotlighting!
    if (el) {
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      if (r.top < 68 || r.bottom > vh - 76) {
        try {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } catch {
          el.scrollIntoView();
        }
      }
    }

    measureTarget();

    const rafId = window.requestAnimationFrame(measureTarget);
    const settleTimer1 = window.setTimeout(measureTarget, 180);
    const settleTimer2 = window.setTimeout(measureTarget, 440);
    const settleTimer3 = window.setTimeout(measureTarget, 720);

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => measureTarget());
      if (el) ro.observe(el);
      if (document.body) ro.observe(document.body);
    }

    window.addEventListener('resize', measureTarget);
    window.addEventListener('scroll', measureTarget, { passive: true, capture: true });

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(settleTimer1);
      window.clearTimeout(settleTimer2);
      window.clearTimeout(settleTimer3);
      ro?.disconnect();
      window.removeEventListener('resize', measureTarget);
      window.removeEventListener('scroll', measureTarget, true);
    };
  }, [visible, resolvedTargetId, measureTarget]);

  const isRendered = visible && rect !== null;

  const handleNext = useCallback(() => {
    sound.unlockAudio();
    sound.playClick();
    setVisible(false);
    markCoachMarkSeen(hintKey);
    onStepComplete?.();
  }, [hintKey, onStepComplete]);

  const handleSkip = useCallback(() => {
    sound.unlockAudio();
    sound.playClick();
    setVisible(false);
    markCoachMarkSeen(hintKey);
    if (onSkipAll) {
      onSkipAll();
    } else {
      onStepComplete?.();
    }
  }, [hintKey, onSkipAll, onStepComplete]);

  useRegisterModal('coach-spotlight', isRendered, handleSkip);

  if (!isRendered || !rect) return null;

  const targetCenterX = rect.left + rect.width / 2;
  const targetCenterY = rect.top + rect.height / 2;
  const placeBelow = targetCenterY < viewport.h * 0.52;

  const calloutWidth = Math.min(320, viewport.w - 32);
  const calloutLeft = Math.max(
    16,
    Math.min(viewport.w - calloutWidth - 16, targetCenterX - calloutWidth / 2)
  );
  const arrowOffsetX = Math.max(
    20,
    Math.min(calloutWidth - 20, targetCenterX - calloutLeft)
  );
  const clampedTop = Math.max(12, Math.min(viewport.h - 210, rect.bottom + 12));
  const clampedBottom = Math.max(12, Math.min(viewport.h - 210, viewport.h - rect.top + 12));

  const isLastStep =
    typeof stepNumber === 'number' && typeof totalSteps === 'number' && stepNumber >= totalSteps;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="ആപ്പ് വഴികാട്ടി"
      className={`fixed inset-0 ${Z_CLASS.COACH_SPOTLIGHT}`}
    >
      {/* 4-Panel True Blur Cutout Backdrop: Real target switch remains 100% sharp & unblurred */}
      <div
        aria-hidden="true"
        className="fixed left-0 right-0 top-0 bg-slate-950/78 backdrop-blur-md"
        style={{ height: `${rect.top}px` }}
      />
      <div
        aria-hidden="true"
        className="fixed left-0 right-0 bottom-0 bg-slate-950/78 backdrop-blur-md"
        style={{ top: `${rect.bottom}px` }}
      />
      <div
        aria-hidden="true"
        className="fixed left-0 bg-slate-950/78 backdrop-blur-md"
        style={{
          top: `${rect.top}px`,
          height: `${rect.height}px`,
          width: `${rect.left}px`,
        }}
      />
      <div
        aria-hidden="true"
        className="fixed right-0 bg-slate-950/78 backdrop-blur-md"
        style={{
          top: `${rect.top}px`,
          height: `${rect.height}px`,
          left: `${rect.right}px`,
        }}
      />

      {/* Live Unblurred Cutout Window Border + Target Ripple Ring around REAL Switch */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed rounded-2xl ring-3 ring-amber-400 shadow-[0_0_28px_rgba(251,191,36,0.65)]"
        style={{
          top: `${rect.top}px`,
          left: `${rect.left}px`,
          width: `${rect.width}px`,
          height: `${rect.height}px`,
        }}
      >
        <motion.span
          initial={{ opacity: 0.85, scale: 1 }}
          animate={{ opacity: [0.85, 0], scale: [1, 1.24] }}
          transition={{ duration: 1.45, repeat: Infinity, ease: 'easeOut' }}
          className="absolute -inset-1.5 rounded-2xl border-2 border-amber-300"
        />
        <motion.span
          initial={{ opacity: 0.65, scale: 1 }}
          animate={{ opacity: [0.65, 0], scale: [1, 1.38] }}
          transition={{ duration: 1.45, delay: 0.35, repeat: Infinity, ease: 'easeOut' }}
          className="absolute -inset-2 rounded-2xl border border-emerald-300/80"
        />
      </div>

      {/* Floating Pure-Geometric Pointer Arrow + Crisp White Malayalam Copy (Zero Card Box) */}
      <div
        className="fixed flex flex-col gap-3"
        style={{
          left: `${calloutLeft}px`,
          width: `${calloutWidth}px`,
          ...(placeBelow
            ? { top: `${clampedTop}px` }
            : { bottom: `${clampedBottom}px` }),
        }}
      >
        {placeBelow && (
          <div
            className="relative h-9"
            style={{ paddingLeft: `${Math.max(0, arrowOffsetX - 18)}px` }}
          >
            <motion.div
              animate={{ y: [0, -6, 0] }}
              transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
              className="inline-block"
            >
              <GeometricPointerArrowSvg direction="up" className="w-9 h-9 drop-shadow-[0_4px_12px_rgba(251,191,36,0.6)]" />
            </motion.div>
          </div>
        )}

        <div className="space-y-3 text-center">
          {typeof stepNumber === 'number' && typeof totalSteps === 'number' && (
            <p className="text-[11px] font-black text-amber-300 tabular-nums tracking-wide">
              വഴികാട്ടി · {stepNumber} / {totalSteps}
            </p>
          )}
          <p className="text-sm sm:text-base font-black text-white leading-relaxed drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]">
            {messageMl}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleNext}
              className="min-h-[44px] px-5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs sm:text-sm font-black shadow-xl cursor-pointer active:scale-95 transition-transform"
            >
              {isLastStep ? 'മനസ്സിലായി · തുടങ്ങാം ✓' : 'മനസ്സിലായി · അടുത്തത് →'}
            </button>
            <button
              type="button"
              onClick={handleSkip}
              className="min-h-[44px] px-3.5 rounded-2xl text-white/90 hover:text-white text-xs font-extrabold underline underline-offset-4 cursor-pointer"
            >
              ഒഴിവാക്കാം
            </button>
          </div>
        </div>

        {!placeBelow && (
          <div
            className="relative h-9"
            style={{ paddingLeft: `${Math.max(0, arrowOffsetX - 18)}px` }}
          >
            <motion.div
              animate={{ y: [0, 6, 0] }}
              transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
              className="inline-block"
            >
              <GeometricPointerArrowSvg direction="down" className="w-9 h-9 drop-shadow-[0_4px_12px_rgba(251,191,36,0.6)]" />
            </motion.div>
          </div>
        )}
      </div>
    </div>
  );
};

interface WalkthroughStepDef {
  key: CoachMarkKey;
  targetId: CoachTargetId;
  messageMl: string;
}

const APP_TOUR_STEPS: readonly WalkthroughStepDef[] = [
  {
    key: 'bell',
    targetId: 'bell',
    messageMl:
      'ഇവിടെയാണ് നോട്ടിഫിക്കേഷനുകൾ — ഫ്രണ്ട് റിക്വസ്റ്റുകളും സ്വാഗത സമ്മാനങ്ങളും പുതിയ അറിയിപ്പുകളും ഇവിടെ കാണാം.',
  },
  {
    key: 'settings_gear',
    targetId: 'settings-gear',
    messageMl:
      'ഇവിടെയാണ് Settings — ഗെയിം 2D/3D വേർഷൻ, ഫീച്ചർ ON/OFF, ഗെയിം സേവ് & തിരിച്ചെടുക്കൽ എന്നിവയെല്ലാം ഇതിനുള്ളിൽ ക്രമീകരിക്കാം.',
  },
  {
    key: 'play_game_cta',
    targetId: 'play-game-cta',
    messageMl:
      'ഇവിടെ തൊട്ടാണ് ഗെയിം / പാഠം തുടങ്ങേണ്ടത്! സ്ക്രീനിന്റെ താഴെ ഭാഗത്തുള്ള ഈ ബട്ടണിൽ ക്ലിക്ക് ചെയ്ത് നേരെ കളി ആരംഭിക്കാം.',
  },
  {
    key: 'menu_drawer',
    targetId: 'menu-drawer',
    messageMl:
      'ഇവിടെ തൊട്ടാൽ സൈഡ് മെനു തുറക്കാം — സർട്ടിഫിക്കറ്റ്, ബാഡ്ജ്, ബാക്കപ്പ് എന്നിവയെല്ലാം ഇതിനുള്ളിലുണ്ട്.',
  },
  {
    key: 'community_tab',
    targetId: 'community-tab',
    messageMl:
      'കമ്മ്യൂണിറ്റി ടാബിൽ കൂട്ടുകാരുടെ നേട്ടങ്ങളും സർട്ടിഫിക്കറ്റുകളും കാണാനും ആശംസ നൽകാനും കഴിയും.',
  },
  {
    key: 'profile_tab',
    targetId: 'profile-tab',
    messageMl:
      'നിങ്ങളുടെ Profile, Leaderboard പുരോഗതി, Badges & Certificates എന്നിവയെല്ലാം ഇവിടെ കാണാം.',
  },
];

/**
 * Orchestrates the 5-target real-element Cutout Spotlight Walkthrough strictly one-by-one.
 * Only activates when `enabled` is true (e.g., Welcome Gift Box done and no modal/drawer open).
 */
export const AppSpotlightWalkthrough: React.FC<{ enabled: boolean }> = ({ enabled }) => {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    return subscribeOnboardingHints(() => {
      setTick((t) => t + 1);
    });
  }, []);

  const remainingSteps = enabled
    ? APP_TOUR_STEPS.filter((step) => {
        if (!shouldShowCoachMark(step.key)) return false;
        if (typeof document === 'undefined') return false;
        return Boolean(document.querySelector(`[data-tour-target="${step.targetId}"]`));
      })
    : [];

  useEffect(() => {
    if (enabled && remainingSteps.length === 0) {
      markTutorialCompletedNow();
    }
  }, [enabled, remainingSteps.length]);

  if (!enabled || remainingSteps.length === 0) return null;

  const currentStep = remainingSteps[0];
  const currentIndex = APP_TOUR_STEPS.findIndex((s) => s.key === currentStep.key);

  const handleSkipAll = () => {
    APP_TOUR_STEPS.forEach((step) => markCoachMarkSeen(step.key));
    markTutorialCompletedNow();
    setTick((t) => t + 1);
  };

  return (
    <GentleCoachMark
      key={`${currentStep.key}_${tick}`}
      hintKey={currentStep.key}
      targetId={currentStep.targetId}
      messageMl={currentStep.messageMl}
      active={enabled}
      stepNumber={currentIndex + 1}
      totalSteps={APP_TOUR_STEPS.length}
      onStepComplete={() => setTick((t) => t + 1)}
      onSkipAll={handleSkipAll}
    />
  );
};

/**
 * Pure Geometric Beacon Hint (ZERO hand/finger graphics!).
 * Shows a crisp geometric pointer arrow + expanding target ripple ring that pulses
 * strictly 2 times (~2.4s) and auto-stops, shown at most 2 times across the learner's lifetime.
 */
export const WelcomeGiftFingerHint: React.FC<{
  enabled: boolean;
}> = ({ enabled }) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!enabled) {
      setVisible(false);
      return;
    }
    if (!canShowWelcomeGiftHint()) return;
    recordWelcomeGiftHintShown();
    setVisible(true);

    // Strictly stop after 2 gentle pulses (~2.4s) so the UI stays calm
    const stopTimer = window.setTimeout(() => {
      setVisible(false);
    }, 2400);
    return () => window.clearTimeout(stopTimer);
  }, [enabled]);

  if (!visible) return null;

  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute -top-10 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center"
    >
      <motion.span
        initial={{ opacity: 0, y: -6 }}
        animate={{ opacity: [0, 1, 1, 0], y: [-4, 4, -4, 4] }}
        transition={{ duration: 1.15, repeat: 1, ease: 'easeInOut' }}
        className="relative inline-flex items-center justify-center"
      >
        <motion.span
          initial={{ scale: 0.75, opacity: 0.85 }}
          animate={{ scale: [0.75, 1.55], opacity: [0.85, 0] }}
          transition={{ duration: 1.15, repeat: 1, ease: 'easeOut' }}
          className="absolute w-9 h-9 rounded-full border-2 border-amber-300"
        />
        <GeometricPointerArrowSvg
          direction="down"
          className="w-8 h-8 drop-shadow-[0_4px_10px_rgba(251,191,36,0.75)]"
        />
      </motion.span>
    </span>
  );
};

export const WelcomeGiftBeaconHint = WelcomeGiftFingerHint;
