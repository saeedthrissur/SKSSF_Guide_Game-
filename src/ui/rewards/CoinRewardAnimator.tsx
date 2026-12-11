import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Wallet } from 'lucide-react';
import { DiamondGemSvg, GoldCoinSvg, SilverCoinSvg } from '../artwork/CurrencyIcons';
import { useEcosystem } from '../../storage/ecosystemStore';
import { sound } from '../../audio/ui-sfx/sound';
import { safeStorageGet } from '../../storage/nuclear-cache-reset/storageGuard';
import { Z_CLASS } from '../../utils/zIndexScale';

export interface CoinRewardBurstDetail {
  silver?: number;
  gold?: number;
  diamond?: number;
  xp?: number;
  label?: string;
  sourceX?: number;
  sourceY?: number;
}

const COIN_REWARD_EVENT = 'skssf:coin-reward';
const GAMEPLAY_REWARD_FLUSH_EVENT = 'skssf:gameplay-reward-flush';
const GAMEPLAY_REWARD_CLEAR_EVENT = 'skssf:gameplay-reward-clear';
const HAPTICS_STORAGE_KEY = 'skssf_haptics_enabled_v1';
export const WALLET_IMPACT_EVENT = 'skssf:wallet-impact';
export const REWARD_OVERLAY_STATE_EVENT = 'skssf:reward-overlay-state';

let lastCoinBurstAt = 0;
let rewardOverlayCurrentlyOpen = false;
const activeGameplayShells = new Set<string>();

/**
 * Registers or releases an active gameplay session so mid-game XP/Coin gains NEVER pop up
 * a blocking "Add to Wallet" modal while playing. Instead, tiny unobtrusive micro-text appears
 * at the top corner and all earned XP/coins combine into ONE final Wallet card when the game ends.
 */
export function setGameplayRewardDeferral(
  shellId: string,
  active: boolean,
  flushOnRelease = false
): void {
  if (active) {
    activeGameplayShells.add(shellId);
    return;
  }
  const existed = activeGameplayShells.delete(shellId);
  if (typeof window === 'undefined') return;
  if (activeGameplayShells.size === 0) {
    if (flushOnRelease) {
      window.dispatchEvent(new CustomEvent(GAMEPLAY_REWARD_FLUSH_EVENT));
    } else if (existed) {
      window.dispatchEvent(new CustomEvent(GAMEPLAY_REWARD_CLEAR_EVENT));
    }
  }
}

export function getLastCoinBurstAt(): number {
  return lastCoinBurstAt;
}

export function isRewardOverlayOpen(): boolean {
  return rewardOverlayCurrentlyOpen;
}

function prefersReducedMotionNow(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

/** Safely triggers celebratory haptics on supported mobile browsers, respecting user Settings */
export function triggerRewardHaptic(pattern: number | number[] = [35, 25, 65]): void {
  try {
    const hapticsPref = safeStorageGet(HAPTICS_STORAGE_KEY);
    if (hapticsPref === '0') return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Haptics not available or blocked by browser policy
  }
}

/**
 * Emits a grand reward celebration (center-stage interactive fanfare card + sunburst rays +
 * geometric confetti burst). Stays visible so the player clearly sees what they earned and their
 * updated wallet totals; on tap, slow graceful glowing coins/gems/XP soar into the top Wallet!
 */
export function emitCoinRewardBurst(detail: CoinRewardBurstDetail): void {
  if (typeof window === 'undefined') return;
  const s = Math.max(0, Math.round(detail.silver ?? 0));
  const g = Math.max(0, Math.round(detail.gold ?? 0));
  const d = Math.max(0, Math.round(detail.diamond ?? 0));
  const xp = Math.max(0, Math.round(detail.xp ?? 0));
  if (s === 0 && g === 0 && d === 0 && xp === 0) return;

  // Track currency burst timestamp only when currency changed so XP-only bursts never suppress coins
  if (s > 0 || g > 0 || d > 0) {
    lastCoinBurstAt = Date.now();
  }

  window.dispatchEvent(
    new CustomEvent<CoinRewardBurstDetail>(COIN_REWARD_EVENT, {
      detail: {
        silver: s,
        gold: g,
        diamond: d,
        xp,
        label: detail.label,
        sourceX: detail.sourceX,
        sourceY: detail.sourceY,
      },
    })
  );
}

/** Dedicated helper to celebrate every XP gain with full animation + fanfare sound */
export function emitXpRewardBurst(amount: number, label?: string): void {
  if (amount <= 0) return;
  emitCoinRewardBurst({ xp: amount, label });
}

type RewardKind = 'silver' | 'gold' | 'diamond' | 'xp';

interface FlyingParticle {
  id: string;
  kind: RewardKind;
  startX: number;
  startY: number;
  midX: number;
  midY: number;
  endX: number;
  endY: number;
  delay: number;
  duration: number;
}

interface ConfettiSpark {
  id: string;
  dx: number;
  dy: number;
  rotate: number;
  color: string;
  size: number;
  shape: 'diamond' | 'ribbon' | 'star';
  delay: number;
}

interface CenterRewardBanner {
  id: string;
  silver: number;
  gold: number;
  diamond: number;
  xp: number;
  headline: string;
  confetti: ConfettiSpark[];
  sourceX?: number;
  sourceY?: number;
}

/** Pure-geometric golden XP star-bolt medallion SVG (zero human/animal figures) */
export const XpStarMedallionSvg: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => {
  const uid = useId();
  const outerId = `${uid}-xp-outer`;
  const boltId = `${uid}-xp-bolt`;
  return (
    <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={outerId} x1="3" y1="3" x2="33" y2="33" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A7F3D0" />
          <stop offset="48%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#047857" />
        </linearGradient>
        <linearGradient id={boltId} x1="12" y1="7" x2="24" y2="29" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>
      <polygon
        points="18,2 22.8,8.8 31,7.5 28.5,15.5 34.5,21.2 26.8,24.6 26.2,33 18,29.5 9.8,33 9.2,24.6 1.5,21.2 7.5,15.5 5,7.5 13.2,8.8"
        fill={`url(#${outerId})`}
        stroke="#064E3B"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <polygon
        points="20,7.5 11.5,19.2 17.5,19.2 15.8,28.8 24.8,16.5 18.8,16.5"
        fill={`url(#${boltId})`}
        stroke="#78350F"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
    </svg>
  );
};

function getTopWalletTargetCoords(kind: RewardKind): { x: number; y: number } {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return { x: 240, y: 28 };
  }
  // Prefer the consolidated top Wallet button so all coins visibly fly into the Wallet!
  const walletEl =
    document.querySelector('[data-wallet-target="wallet"]') ||
    document.querySelector(`[data-wallet-target="${kind}"]`);
  if (walletEl) {
    const rect = walletEl.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      return {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      };
    }
  }
  return { x: Math.max(120, window.innerWidth - 135), y: 28 };
}

const CONFETTI_COLORS = ['#FACC15', '#34D399', '#38BDF8', '#F59E0B', '#FFFFFF', '#A7F3D0'];

function buildConfettiSparks(batchId: string, count: number): ConfettiSpark[] {
  const shapes: ConfettiSpark['shape'][] = ['diamond', 'ribbon', 'star'];
  return Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
    const radius = 95 + Math.random() * 125;
    return {
      id: `${batchId}_cf_${i}`,
      dx: Math.cos(angle) * radius,
      dy: Math.sin(angle) * radius - 18,
      rotate: (Math.random() - 0.5) * 520,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      size: 8 + Math.round(Math.random() * 7),
      shape: shapes[i % shapes.length],
      delay: Math.random() * 0.18,
    };
  });
}

function getCelebrationHeadline(silver: number, gold: number, diamond: number, xp: number): string {
  if (diamond > 0) return '💎 ഗംഭീര വജ്ര സമ്മാനം നേടി!';
  if (gold > 0 && silver > 0) return '🎉 ഗംഭീര നാണയ സമ്മാനം!';
  if (gold > 0) return '🪙 സ്വർണ്ണ നാണയം നേടി!';
  if (silver > 0 && xp > 0) return '🎉 സൂപ്പർ സമ്മാനം നേടി!';
  if (silver > 0) return '🪙 വെള്ളി നാണയം നേടി!';
  return '⚡ എക്സ്.പി നേടി!';
}

/**
 * Interactive 2-Phase Grand Reward Celebration Overlay:
 * - Phase 1: Stays visible center-stage with sunburst rays, confetti, fanfare sound,
 *   exact earned counts, and current total Wallet balances until the user taps to collect.
 * - Phase 2: On tap, launches slow, crystal-clear glowing coins/gems/XP medallions arcing
 *   smoothly up into the top Wallet button with staggered metallic clinks & wallet bounce!
 */
export const CoinFlyGlobalOverlay: React.FC<{ currentXp?: number }> = ({ currentXp = 0 }) => {
  const { state: ecoState } = useEcosystem();
  const [particles, setParticles] = useState<FlyingParticle[]>([]);
  const [banner, setBanner] = useState<CenterRewardBanner | null>(null);
  const [miniChip, setMiniChip] = useState<{ id: string; text: string } | null>(null);
  const bannerRef = useRef<CenterRewardBanner | null>(null);
  bannerRef.current = banner;

  const deferredRef = useRef<{
    silver: number;
    gold: number;
    diamond: number;
    xp: number;
  }>({
    silver: 0,
    gold: 0,
    diamond: 0,
    xp: 0,
  });
  const miniChipTimerRef = useRef<number | null>(null);
  const flushDeferredTimerRef = useRef<number | null>(null);

  const pendingRef = useRef<{
    silver: number;
    gold: number;
    diamond: number;
    xp: number;
    sourceX?: number;
    sourceY?: number;
    timer: number | null;
  }>({
    silver: 0,
    gold: 0,
    diamond: 0,
    xp: 0,
    timer: null,
  });

  const activeTimersRef = useRef<Set<number>>(new Set());

  const scheduleTrackedTimeout = useCallback((fn: () => void, ms: number) => {
    if (typeof window === 'undefined') return;
    const id = window.setTimeout(() => {
      activeTimersRef.current.delete(id);
      fn();
    }, ms);
    activeTimersRef.current.add(id);
  }, []);

  useEffect(() => {
    return () => {
      activeTimersRef.current.forEach((id) => window.clearTimeout(id));
      activeTimersRef.current.clear();
    };
  }, []);

  const emitOverlayOpenState = useCallback((open: boolean) => {
    rewardOverlayCurrentlyOpen = open;
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent(REWARD_OVERLAY_STATE_EVENT, { detail: { open } })
      );
    }
  }, []);

  const handleCollectIntoWallet = useCallback(() => {
    const active = bannerRef.current;
    if (!active || typeof window === 'undefined') return;

    sound.unlockAudio();
    sound.playPop();

    setBanner(null);
    emitOverlayOpenState(false);

    if (prefersReducedMotionNow()) {
      sound.playCoinClink(0);
      window.dispatchEvent(new CustomEvent(WALLET_IMPACT_EVENT));
      triggerRewardHaptic([20, 25, 40]);
      return;
    }

    const originX =
      typeof active.sourceX === 'number' && Number.isFinite(active.sourceX)
        ? Math.min(window.innerWidth - 36, Math.max(36, active.sourceX))
        : window.innerWidth / 2;
    const originY =
      typeof active.sourceY === 'number' && Number.isFinite(active.sourceY)
        ? Math.min(window.innerHeight - 36, Math.max(36, active.sourceY))
        : Math.min(window.innerHeight * 0.44, 340);
    const batchId = `${active.id}_fly`;
    const next: FlyingParticle[] = [];

    const pushKind = (kind: RewardKind, amount: number) => {
      if (amount <= 0) return;
      const target = getTopWalletTargetCoords(kind);
      // Generous, slow, unmistakably visible coin stream even for +1 coin!
      const count = Math.min(8, Math.max(4, Math.ceil(amount / 18) + 3));
      for (let i = 0; i < count; i++) {
        const spreadX = (Math.random() - 0.5) * 115;
        const spreadY = (Math.random() - 0.5) * 58;
        const sx = originX + spreadX;
        const sy = originY + spreadY;
        const curvePull = (i % 2 === 0 ? -1 : 1) * (45 + Math.random() * 55);
        next.push({
          id: `${batchId}_${kind}_${i}`,
          kind,
          startX: sx,
          startY: sy,
          midX: (sx + target.x) / 2 + curvePull,
          midY: Math.min(sy, target.y) + (sy - target.y) * 0.28 - 40,
          endX: target.x,
          endY: target.y,
          delay: 0.06 + i * 0.11,
          // Deliberate, slow, smooth trajectory (1.28s–1.56s) so player tracks every coin to the Wallet!
          duration: 1.28 + Math.random() * 0.28,
        });
      }
    };

    pushKind('silver', active.silver);
    pushKind('gold', active.gold);
    pushKind('diamond', active.diamond);
    pushKind('xp', active.xp);

    if (next.length > 0) {
      setParticles((prev) => [...prev.slice(-28), ...next]);

      // Staggered metallic coin-landing clink cascade + top Wallet catch bounce as coins arrive!
      [0, 1, 2, 3].forEach((step) => {
        scheduleTrackedTimeout(() => {
          sound.playCoinClink(step);
          window.dispatchEvent(new CustomEvent(WALLET_IMPACT_EVENT));
        }, 1150 + step * 145);
      });

      scheduleTrackedTimeout(() => {
        triggerRewardHaptic([20, 25, 40]);
      }, 1220);

      scheduleTrackedTimeout(() => {
        const ids = new Set(next.map((item) => item.id));
        setParticles((prev) => prev.filter((item) => !ids.has(item.id)));
      }, 2700);
    }
  }, [emitOverlayOpenState, scheduleTrackedTimeout]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && bannerRef.current) {
        handleCollectIntoWallet();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleCollectIntoWallet]);

  useEffect(() => {
    const showMicroGainChip = (silver: number, gold: number, diamond: number, xp: number) => {
      const parts: string[] = [];
      if (xp > 0) parts.push(`+${xp} XP`);
      if (silver > 0) parts.push(`+${silver} 🪙`);
      if (gold > 0) parts.push(`+${gold} 🟡`);
      if (diamond > 0) parts.push(`+${diamond} 💎`);
      if (parts.length === 0) return;

      if (miniChipTimerRef.current !== null) {
        window.clearTimeout(miniChipTimerRef.current);
      }
      setMiniChip({
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        text: parts.join(' · '),
      });
      miniChipTimerRef.current = window.setTimeout(() => {
        miniChipTimerRef.current = null;
        setMiniChip(null);
      }, 1450);
    };

    const openCelebrationCard = (
      silver: number,
      gold: number,
      diamond: number,
      xp: number,
      sourceX?: number,
      sourceY?: number
    ) => {
      if (silver === 0 && gold === 0 && diamond === 0 && xp === 0) return;
      if (typeof window === 'undefined') return;

      const batchId = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

      // Merge smoothly into currently open banner if user hasn't collected yet!
      const cur = bannerRef.current;
      const mergedSilver = (cur?.silver ?? 0) + silver;
      const mergedGold = (cur?.gold ?? 0) + gold;
      const mergedDiamond = (cur?.diamond ?? 0) + diamond;
      const mergedXp = (cur?.xp ?? 0) + xp;

      const tier: 'normal' | 'big' | 'jackpot' =
        mergedDiamond > 0 || mergedGold >= 10 || mergedXp >= 45
          ? 'jackpot'
          : mergedGold > 0 || mergedSilver >= 10 || mergedXp >= 20
          ? 'big'
          : 'normal';

      sound.unlockAudio();
      sound.playRewardCelebration(tier);
      triggerRewardHaptic(tier === 'jackpot' ? [45, 30, 80, 30, 50] : [35, 25, 65]);

      const reduced = prefersReducedMotionNow();
      setBanner({
        id: cur ? cur.id : batchId,
        silver: mergedSilver,
        gold: mergedGold,
        diamond: mergedDiamond,
        xp: mergedXp,
        headline: getCelebrationHeadline(mergedSilver, mergedGold, mergedDiamond, mergedXp),
        confetti: reduced ? [] : buildConfettiSparks(batchId, tier === 'jackpot' ? 28 : 22),
        sourceX: sourceX ?? cur?.sourceX,
        sourceY: sourceY ?? cur?.sourceY,
      });
      emitOverlayOpenState(true);
    };

    const flushBatch = () => {
      const p = pendingRef.current;
      p.timer = null;
      const silver = p.silver;
      const gold = p.gold;
      const diamond = p.diamond;
      const xp = p.xp;
      const sourceX = p.sourceX;
      const sourceY = p.sourceY;

      p.silver = 0;
      p.gold = 0;
      p.diamond = 0;
      p.xp = 0;
      p.sourceX = undefined;
      p.sourceY = undefined;

      if (silver === 0 && gold === 0 && diamond === 0 && xp === 0) return;
      if (typeof window === 'undefined') return;

      // During active gameplay: NEVER block the screen with a popup!
      // Accumulate silently & display only an ultra-tiny non-blocking micro-text chip at top!
      if (activeGameplayShells.size > 0) {
        deferredRef.current.silver += silver;
        deferredRef.current.gold += gold;
        deferredRef.current.diamond += diamond;
        deferredRef.current.xp += xp;
        showMicroGainChip(silver, gold, diamond, xp);
        return;
      }

      // Outside active gameplay (or on completion): combine any deferred mid-game totals into ONE card!
      const totalSilver = silver + deferredRef.current.silver;
      const totalGold = gold + deferredRef.current.gold;
      const totalDiamond = diamond + deferredRef.current.diamond;
      const totalXp = xp + deferredRef.current.xp;
      deferredRef.current = { silver: 0, gold: 0, diamond: 0, xp: 0 };
      setMiniChip(null);

      openCelebrationCard(totalSilver, totalGold, totalDiamond, totalXp, sourceX, sourceY);
    };

    const handleBurst = (ev: Event) => {
      const customEv = ev as CustomEvent<CoinRewardBurstDetail>;
      const detail = customEv.detail;
      if (!detail || typeof window === 'undefined') return;

      const p = pendingRef.current;
      p.silver += Math.max(0, Math.round(detail.silver ?? 0));
      p.gold += Math.max(0, Math.round(detail.gold ?? 0));
      p.diamond += Math.max(0, Math.round(detail.diamond ?? 0));
      p.xp += Math.max(0, Math.round(detail.xp ?? 0));
      if (typeof detail.sourceX === 'number' && Number.isFinite(detail.sourceX)) {
        p.sourceX = detail.sourceX;
      }
      if (typeof detail.sourceY === 'number' && Number.isFinite(detail.sourceY)) {
        p.sourceY = detail.sourceY;
      }

      if (p.timer === null) {
        p.timer = window.setTimeout(flushBatch, 180);
      }
    };

    const handleGameplayFlush = () => {
      if (flushDeferredTimerRef.current !== null) {
        window.clearTimeout(flushDeferredTimerRef.current);
      }
      // Small merge window so end-of-game bonus XP/coins combine cleanly with mid-game earnings!
      flushDeferredTimerRef.current = window.setTimeout(() => {
        flushDeferredTimerRef.current = null;
        if (activeGameplayShells.size > 0) return;
        const p = pendingRef.current;
        const d = deferredRef.current;
        const totalSilver = p.silver + d.silver;
        const totalGold = p.gold + d.gold;
        const totalDiamond = p.diamond + d.diamond;
        const totalXp = p.xp + d.xp;
        if (p.timer !== null) {
          window.clearTimeout(p.timer);
          p.timer = null;
        }
        p.silver = 0;
        p.gold = 0;
        p.diamond = 0;
        p.xp = 0;
        deferredRef.current = { silver: 0, gold: 0, diamond: 0, xp: 0 };
        setMiniChip(null);
        openCelebrationCard(totalSilver, totalGold, totalDiamond, totalXp);
      }, 320);
    };

    const handleGameplayClear = () => {
      deferredRef.current = { silver: 0, gold: 0, diamond: 0, xp: 0 };
      setMiniChip(null);
      if (flushDeferredTimerRef.current !== null) {
        window.clearTimeout(flushDeferredTimerRef.current);
        flushDeferredTimerRef.current = null;
      }
    };

    window.addEventListener(COIN_REWARD_EVENT, handleBurst);
    window.addEventListener(GAMEPLAY_REWARD_FLUSH_EVENT, handleGameplayFlush);
    window.addEventListener(GAMEPLAY_REWARD_CLEAR_EVENT, handleGameplayClear);
    return () => {
      window.removeEventListener(COIN_REWARD_EVENT, handleBurst);
      window.removeEventListener(GAMEPLAY_REWARD_FLUSH_EVENT, handleGameplayFlush);
      window.removeEventListener(GAMEPLAY_REWARD_CLEAR_EVENT, handleGameplayClear);
      if (pendingRef.current.timer !== null) {
        window.clearTimeout(pendingRef.current.timer);
      }
      if (miniChipTimerRef.current !== null) {
        window.clearTimeout(miniChipTimerRef.current);
      }
      if (flushDeferredTimerRef.current !== null) {
        window.clearTimeout(flushDeferredTimerRef.current);
      }
      emitOverlayOpenState(false);
    };
  }, [emitOverlayOpenState]);

  return (
    <>
      {/* MID-GAME ULTRA-TINY NON-BLOCKING MICRO-CHIP (NEVER BLOCKS GAMEPLAY OR TOUCH!) */}
      <AnimatePresence>
        {miniChip && !banner && (
          <motion.div
            key={miniChip.id}
            initial={{ opacity: 0, y: -6, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.92 }}
            transition={{ duration: 0.18 }}
            aria-live="polite"
            className={`pointer-events-none fixed top-1.5 right-[104px] sm:right-[134px] ${Z_CLASS.COIN_PARTICLES} select-none`}
          >
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-950/80 border border-emerald-400/50 text-[10px] font-black text-emerald-300 tabular-nums shadow-sm">
              {miniChip.text}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* PHASE 1: INTERACTIVE GRAND CELEBRATION MODAL — SHOWN ONLY AFTER GAME COMPLETION / OUTSIDE GAMEPLAY */}
      <AnimatePresence>
        {banner && (
          <motion.div
            key={banner.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.25 } }}
            onClick={handleCollectIntoWallet}
            role="dialog"
            aria-modal="true"
            aria-label="സമ്മാനം ലഭിച്ചു"
            className={`fixed inset-0 ${Z_CLASS.COIN_CELEBRATION} bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-4 cursor-pointer select-none`}
          >
            <div className="relative flex items-center justify-center">
              {/* Slow Rotating Golden Sunburst Light Rays */}
              <motion.div
                initial={{ scale: 0.35, opacity: 0, rotate: 0 }}
                animate={{ scale: [0.4, 1.3, 1.18], opacity: [0, 0.9, 0.72], rotate: 360 }}
                transition={{
                  scale: { duration: 0.9, ease: 'easeOut' },
                  opacity: { duration: 0.7, ease: 'easeOut' },
                  rotate: { duration: 14, repeat: Infinity, ease: 'linear' },
                }}
                className="pointer-events-none absolute w-80 h-80 sm:w-96 sm:h-96 rounded-full blur-[1px]"
                style={{
                  background:
                    'repeating-conic-gradient(from 0deg, rgba(251,191,36,0.5) 0deg 14deg, transparent 14deg 30deg)',
                  maskImage: 'radial-gradient(circle, black 25%, transparent 72%)',
                  WebkitMaskImage: 'radial-gradient(circle, black 25%, transparent 72%)',
                }}
              />

              {/* Geometric Confetti & Glitter Burst Sparks */}
              {banner.confetti.map((cf) => (
                <motion.span
                  key={cf.id}
                  initial={{ x: 0, y: 0, scale: 0.25, opacity: 1, rotate: 0 }}
                  animate={{
                    x: cf.dx,
                    y: cf.dy,
                    scale: [0.45, 1.25, 0.85],
                    opacity: [1, 1, 0],
                    rotate: cf.rotate,
                  }}
                  transition={{ duration: 1.55, delay: cf.delay, ease: [0.16, 1, 0.3, 1] }}
                  style={{
                    width: cf.size,
                    height: cf.shape === 'ribbon' ? cf.size * 0.45 : cf.size,
                    backgroundColor: cf.color,
                    borderRadius: cf.shape === 'ribbon' ? '2px' : cf.shape === 'star' ? '9999px' : '2px',
                    transform: cf.shape === 'diamond' ? 'rotate(45deg)' : undefined,
                  }}
                  className="pointer-events-none absolute shadow-[0_0_8px_rgba(255,255,255,0.85)]"
                />
              ))}

              {/* Main Bold 3D Medallion Reward Card */}
              <motion.div
                initial={{ scale: 0.45, y: 36, opacity: 0 }}
                animate={{ scale: [0.45, 1.08, 1], y: [36, -6, 0], opacity: 1 }}
                exit={{ scale: 0.72, y: -42, opacity: 0 }}
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                className="relative rounded-3xl border-2 border-amber-300 bg-gradient-to-b from-emerald-950 via-emerald-900 to-slate-950 px-5 py-5 sm:px-7 sm:py-6 shadow-[0_20px_60px_rgba(2,6,23,0.82),0_0_42px_rgba(251,191,36,0.65)] ring-4 ring-amber-400/45 text-center w-[min(360px,92vw)] space-y-4"
              >
                <p className="text-sm sm:text-base font-black tracking-wide text-amber-300 drop-shadow-sm">
                  {banner.headline}
                </p>

                {/* Newly Earned Amounts */}
                <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
                  {banner.silver > 0 && (
                    <motion.div
                      initial={{ scale: 0.5, rotate: -18 }}
                      animate={{ scale: [0.5, 1.18, 1], rotate: [-12, 6, 0] }}
                      transition={{ duration: 0.6 }}
                      className="flex items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-slate-800/90 border border-slate-200/75 shadow-inner"
                    >
                      <SilverCoinSvg className="w-10 h-10 drop-shadow-[0_0_12px_rgba(226,232,240,0.95)]" />
                      <div className="text-left leading-none">
                        <span className="block text-2xl font-black text-white tabular-nums">
                          +{banner.silver}
                        </span>
                        <span className="block text-[10px] font-extrabold text-slate-200 mt-0.5">
                          വെള്ളി
                        </span>
                      </div>
                    </motion.div>
                  )}

                  {banner.gold > 0 && (
                    <motion.div
                      initial={{ scale: 0.5, rotate: 18 }}
                      animate={{ scale: [0.5, 1.22, 1], rotate: [14, -6, 0] }}
                      transition={{ duration: 0.62, delay: 0.06 }}
                      className="flex items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-amber-500/25 border border-amber-300 shadow-inner"
                    >
                      <GoldCoinSvg className="w-10 h-10 drop-shadow-[0_0_16px_rgba(251,191,36,1)]" />
                      <div className="text-left leading-none">
                        <span className="block text-2xl font-black text-amber-200 tabular-nums">
                          +{banner.gold}
                        </span>
                        <span className="block text-[10px] font-extrabold text-amber-300 mt-0.5">
                          സ്വർണ്ണം
                        </span>
                      </div>
                    </motion.div>
                  )}

                  {banner.diamond > 0 && (
                    <motion.div
                      initial={{ scale: 0.5, rotate: -16 }}
                      animate={{ scale: [0.5, 1.25, 1], rotate: [-12, 8, 0] }}
                      transition={{ duration: 0.65, delay: 0.1 }}
                      className="flex items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-sky-500/25 border border-sky-300 shadow-inner"
                    >
                      <DiamondGemSvg className="w-10 h-10 drop-shadow-[0_0_16px_rgba(56,189,248,1)]" />
                      <div className="text-left leading-none">
                        <span className="block text-2xl font-black text-sky-200 tabular-nums">
                          +{banner.diamond}
                        </span>
                        <span className="block text-[10px] font-extrabold text-sky-300 mt-0.5">
                          വജ്രം
                        </span>
                      </div>
                    </motion.div>
                  )}

                  {banner.xp > 0 && (
                    <motion.div
                      initial={{ scale: 0.5, rotate: 14 }}
                      animate={{ scale: [0.5, 1.18, 1], rotate: [10, -5, 0] }}
                      transition={{ duration: 0.6, delay: 0.08 }}
                      className="flex items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-emerald-800/85 border border-emerald-300/75 shadow-inner"
                    >
                      <XpStarMedallionSvg className="w-10 h-10 drop-shadow-[0_0_12px_rgba(52,211,153,0.9)]" />
                      <div className="text-left leading-none">
                        <span className="block text-2xl font-black text-white tabular-nums">
                          +{banner.xp}
                        </span>
                        <span className="block text-[10px] font-extrabold text-emerald-200 mt-0.5">
                          XP
                        </span>
                      </div>
                    </motion.div>
                  )}
                </div>

                {/* Live Updated Wallet Totals Strip — Clearly shows total owned balance! */}
                <div className="rounded-2xl bg-black/35 border border-white/15 px-3 py-2 space-y-1.5">
                  <p className="text-[10px] font-extrabold text-emerald-200/90">
                    ഇപ്പോൾ Wallet-ൽ ആകെ ഉള്ളത്
                  </p>
                  <div className="grid grid-cols-4 gap-1.5 text-[11px] font-black tabular-nums">
                    <div className="flex flex-col items-center gap-0.5 text-slate-200">
                      <SilverCoinSvg className="w-4 h-4" />
                      <span>{ecoState.wallet.silver}</span>
                    </div>
                    <div className="flex flex-col items-center gap-0.5 text-amber-300">
                      <GoldCoinSvg className="w-4 h-4" />
                      <span>{ecoState.wallet.gold}</span>
                    </div>
                    <div className="flex flex-col items-center gap-0.5 text-sky-300">
                      <DiamondGemSvg className="w-4 h-4" />
                      <span>{ecoState.wallet.diamond}</span>
                    </div>
                    <div className="flex flex-col items-center gap-0.5 text-emerald-300">
                      <XpStarMedallionSvg className="w-4 h-4" />
                      <span>{currentXp}</span>
                    </div>
                  </div>
                </div>

                {/* Tactile Collect Button */}
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleCollectIntoWallet();
                  }}
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-2xl bg-gradient-to-b from-amber-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 text-slate-950 font-black text-sm shadow-lg border border-amber-200 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Wallet className="w-4 h-4 shrink-0" />
                  <span>വാലറ്റിലേക്ക് എടുക്കാം</span>
                </motion.button>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* PHASE 2: SLOW, GRACEFUL GLOWING FLYING COINS / GEMS / XP SOARING INTO TOP WALLET */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 ${Z_CLASS.COIN_PARTICLES} overflow-hidden select-none`}
      >
        <AnimatePresence>
          {particles.map((p) => (
            <motion.div
              key={p.id}
              initial={{
                x: p.startX - 20,
                y: p.startY - 20,
                scale: 0.85,
                opacity: 0,
                rotate: 0,
              }}
              animate={{
                x: [p.startX - 20, p.midX - 20, p.endX - 20],
                y: [p.startY - 20, p.midY - 20, p.endY - 20],
                scale: [0.9, 1.38, 0.72],
                opacity: [0, 1, 1, 0.9, 0],
                rotate: [0, 180, 360],
              }}
              exit={{ opacity: 0, scale: 0.25 }}
              transition={{
                duration: p.duration,
                delay: p.delay,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="absolute top-0 left-0 drop-shadow-[0_0_16px_rgba(251,191,36,0.98)]"
            >
              {p.kind === 'silver' ? (
                <SilverCoinSvg className="w-10 h-10" />
              ) : p.kind === 'gold' ? (
                <GoldCoinSvg className="w-10 h-10" />
              ) : p.kind === 'diamond' ? (
                <DiamondGemSvg className="w-10 h-10" />
              ) : (
                <XpStarMedallionSvg className="w-10 h-10" />
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </>
  );
};
