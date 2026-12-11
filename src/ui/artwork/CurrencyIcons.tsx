import React, { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BookOpen, Calendar, Flame, Gamepad2, Sparkles, Users, Wallet, Zap } from 'lucide-react';
import { useEcosystem } from '../../storage/ecosystemStore';
import { sound } from '../../audio/ui-sfx/sound';
import { WALLET_IMPACT_EVENT } from '../rewards/CoinRewardAnimator';
import { ProfileAvatarBadge } from '../../utils/profileAvatar';
import {
  FRIENDS_SECTION_IDS,
  PROFILE_ALL_SECTION_IDS,
  RedCornerDot,
  WALLET_SECTION_IDS,
  useUnseenSections,
} from '../../utils/unseenNotifier';

/** Crisp rapid count-up digital number counter + golden highlight trigger on reward */
const AnimatedRollingNumber: React.FC<{ value: number; onIncrease?: () => void }> = ({
  value,
  onIncrease,
}) => {
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    const startVal = prevRef.current;
    prevRef.current = value;
    if (value === startVal) return;

    if (value < startVal) {
      setDisplay(value);
      return;
    }

    if (onIncrease) onIncrease();
    const diff = value - startVal;
    const duration = Math.min(720, Math.max(320, diff * 7));
    const startedAt = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(startVal + diff * eased));
      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setDisplay(value);
      }
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [value, onIncrease]);

  return <span>{display}</span>;
};

/** Bespoke Platinum-Silver Coin SVG with octagonal Islamic geometric star border */
export const SilverCoinSvg: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const outerId = `silver-outer-${uid}`;
  const innerId = `silver-inner-${uid}`;
  return (
    <svg viewBox="0 0 36 36" width="20" height="20" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={outerId} x1="4" y1="4" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F8FAFC" />
          <stop offset="45%" stopColor="#CBD5E1" />
          <stop offset="100%" stopColor="#64748B" />
        </linearGradient>
        <linearGradient id={innerId} x1="8" y1="8" x2="28" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E2E8F0" />
          <stop offset="55%" stopColor="#94A3B8" />
          <stop offset="100%" stopColor="#475569" />
        </linearGradient>
      </defs>
      <circle cx="18" cy="18" r="16" fill={`url(#${outerId})`} stroke="#475569" strokeWidth="1.5" />
      <circle cx="18" cy="18" r="12.5" fill={`url(#${innerId})`} stroke="#F8FAFC" strokeWidth="1.2" />
      <path
        d="M18 8.5L20.4 13.4L25.5 11.5L23.6 16.6L28.5 19L23.6 21.4L25.5 26.5L20.4 24.6L18 29.5L15.6 24.6L10.5 26.5L12.4 21.4L7.5 19L12.4 16.6L10.5 11.5L15.6 13.4Z"
        fill="#F8FAFC"
        opacity="0.9"
      />
      <circle cx="18" cy="18" r="3.4" fill="#64748B" stroke="#F8FAFC" strokeWidth="1" />
      <path d="M10 10C12.5 8 15 7.2 18 7.2" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" opacity="0.85" />
    </svg>
  );
};

/** Bespoke 24K Gold Coin SVG with embossed rim & center geometric emblem */
export const GoldCoinSvg: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const outerId = `gold-outer-${uid}`;
  const innerId = `gold-inner-${uid}`;
  return (
    <svg viewBox="0 0 36 36" width="20" height="20" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={outerId} x1="3" y1="3" x2="33" y2="33" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="45%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#92400E" />
        </linearGradient>
        <linearGradient id={innerId} x1="8" y1="8" x2="28" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="55%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#78350F" />
        </linearGradient>
      </defs>
      <circle cx="18" cy="18" r="16" fill={`url(#${outerId})`} stroke="#78350F" strokeWidth="1.5" />
      <circle cx="18" cy="18" r="12.5" fill={`url(#${innerId})`} stroke="#FEF9C3" strokeWidth="1.3" strokeDasharray="2.5 1.5" />
      <polygon
        points="18,8.5 21,14.5 27.5,14.5 22.5,18.8 24.5,25.5 18,21.5 11.5,25.5 13.5,18.8 8.5,14.5 15,14.5"
        fill="#FEF9C3"
        stroke="#92400E"
        strokeWidth="0.9"
      />
      <path d="M10 10C12.5 7.8 15.2 7 18.4 7" stroke="#FFFFFF" strokeWidth="1.7" strokeLinecap="round" opacity="0.85" />
    </svg>
  );
};

/** Bespoke Faceted Blue-White Crystal Diamond SVG with specular gleam */
export const DiamondGemSvg: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const topId = `diamond-top-${uid}`;
  const bodyId = `diamond-body-${uid}`;
  return (
    <svg viewBox="0 0 36 36" width="20" height="20" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={topId} x1="6" y1="6" x2="30" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F0F9FF" />
          <stop offset="50%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>
        <linearGradient id={bodyId} x1="18" y1="13" x2="18" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7DD3FC" />
          <stop offset="55%" stopColor="#0EA5E9" />
          <stop offset="100%" stopColor="#0369A1" />
        </linearGradient>
      </defs>
      <polygon points="10,6 26,6 33,14 18,32 3,14" fill={`url(#${bodyId})`} stroke="#075985" strokeWidth="1.4" strokeLinejoin="round" />
      <polygon points="10,6 26,6 33,14 3,14" fill={`url(#${topId})`} stroke="#075985" strokeWidth="1.1" strokeLinejoin="round" />
      <polygon points="10,6 18,14 26,6" fill="#E0F2FE" opacity="0.9" />
      <polygon points="12,14 24,14 18,32" fill="#BAE6FD" opacity="0.55" />
      <path d="M12 14L18 32M24 14L18 32M10 6L12 14M26 6L24 14" stroke="#E0F2FE" strokeWidth="0.9" opacity="0.8" />
      <path d="M8 9.5L9.5 6.5L11 9.5L14 11L11 12.5L9.5 15.5L8 12.5L5 11Z" fill="#FFFFFF" opacity="0.95" />
    </svg>
  );
};

/** Mastery Crown Star SVG (Gold filled vs muted slate) */
export const CrownStarSvg: React.FC<{ filled?: boolean; className?: string }> = ({
  filled = true,
  className = 'w-4 h-4',
}) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M12 2.5L14.9 8.4L21.4 9.3L16.7 13.9L17.8 20.4L12 17.3L6.2 20.4L7.3 13.9L2.6 9.3L9.1 8.4L12 2.5Z"
      fill={filled ? '#F59E0B' : '#E2E8F0'}
      stroke={filled ? '#92400E' : '#94A3B8'}
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
  </svg>
);

/**
 * Compact Top Header Inline Gold & Diamond Wallet Button (`data-wallet-target="wallet"`):
 * Always displays inline Gold and Diamond balances side by side next to the Notification Bell,
 * preserving the coin-fly target and impact glow animation.
 */
export const TopWalletButton: React.FC<{
  xp: number;
  onOpenWallet: () => void;
}> = ({ xp, onOpenWallet }) => {
  const { state, getClaimableXpMilestones } = useEcosystem();
  const { hasAnyUnseen } = useUnseenSections();
  const [impactGlow, setImpactGlow] = useState(false);

  const claimableXp = getClaimableXpMilestones(xp);
  const showDot = hasAnyUnseen(WALLET_SECTION_IDS) || claimableXp.length > 0;

  useEffect(() => {
    let clearTimer: number | null = null;
    const onImpact = () => {
      setImpactGlow(true);
      if (clearTimer !== null) window.clearTimeout(clearTimer);
      clearTimer = window.setTimeout(() => {
        setImpactGlow(false);
        clearTimer = null;
      }, 900);
    };
    window.addEventListener(WALLET_IMPACT_EVENT, onImpact);
    return () => {
      window.removeEventListener(WALLET_IMPACT_EVENT, onImpact);
      if (clearTimer !== null) window.clearTimeout(clearTimer);
    };
  }, []);

  return (
    <button
      type="button"
      data-wallet-target="wallet"
      onClick={() => {
        sound.unlockAudio();
        sound.playClick();
        onOpenWallet();
      }}
      aria-label={`എന്റെ Wallet തുറക്കാം — സ്വർണ്ണം ${state.wallet.gold}, വജ്രം ${state.wallet.diamond}, വെള്ളി ${state.wallet.silver}, ${xp} XP`}
      title={`സ്വർണ്ണം: ${state.wallet.gold} · വജ്രം: ${state.wallet.diamond} · വെള്ളി: ${state.wallet.silver} · ${xp} XP`}
      className={`relative isolate inline-flex items-center gap-1.5 sm:gap-2 min-h-[38px] px-2.5 sm:px-3 py-1 rounded-xl border text-xs font-black tabular-nums whitespace-nowrap shrink-0 transition-colors duration-200 active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
        impactGlow
          ? 'bg-amber-300 border-amber-600 text-slate-950 ring-2 ring-amber-400/75 shadow-[0_0_18px_rgba(245,158,11,0.8)]'
          : 'bg-amber-50 hover:bg-amber-100 border-amber-300 text-amber-950'
      }`}
    >
      <span className="inline-flex items-center gap-1 text-amber-950">
        <GoldCoinSvg className="w-4 h-4 shrink-0" />
        <AnimatedRollingNumber value={state.wallet.gold} />
      </span>
      <span className="w-px h-3.5 bg-amber-300 shrink-0" aria-hidden="true" />
      <span className="inline-flex items-center gap-1 text-sky-900">
        <DiamondGemSvg className="w-4 h-4 shrink-0" />
        <AnimatedRollingNumber value={state.wallet.diamond} />
      </span>
      {showDot && (
        <span
          aria-hidden="true"
          className="ml-0.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-amber-50 shrink-0"
        />
      )}
    </button>
  );
};

/**
 * Compact Top Header Pure Geometric Emblem Button.
 * Shows the learner's chosen geometric emblem + border-mounted RedCornerDot.
 */
export const HeaderProfileAvatarButton: React.FC<{
  profileName: string;
  avatarEmblemId?: string;
  rankTier?: 1 | 2 | 3 | 4 | 5 | 6;
  onOpenProfile: () => void;
}> = ({ profileName, avatarEmblemId, rankTier = 1, onOpenProfile }) => {
  const { state } = useEcosystem();
  const { hasAnyUnseen } = useUnseenSections();
  const displayName = (profileName || state.identity.displayName || 'പഠിതാവ്').trim();
  const showProfileDot = hasAnyUnseen(PROFILE_ALL_SECTION_IDS);

  return (
    <button
      type="button"
      onClick={() => {
        sound.unlockAudio();
        sound.playClick();
        onOpenProfile();
      }}
      aria-label={`എന്റെ Profile (${displayName})`}
      title="എന്റെ Profile · റാങ്ക് റിംഗ്, ചിഹ്നം & സ്വകാര്യത"
      className="relative inline-flex items-center justify-center rounded-full shrink-0 transition-transform active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
    >
      <ProfileAvatarBadge
        avatarEmblemId={avatarEmblemId}
        displayName={displayName}
        rankTier={rankTier}
        size="md"
        className="hover:scale-105 transition-transform"
      />
      <RedCornerDot show={showProfileDot} />
    </button>
  );
};

interface ProfileTopStripProps {
  xp: number;
  streakDays: number;
  completedCount: number;
  totalLessons: number;
  profileName: string;
  unitName: string;
  avatarEmblemId?: string;
  onOpenProfile: () => void;
  onOpenFriends: () => void;
  onOpenSeasonal: () => void;
  learningMode?: 'game' | 'study';
  onChangeLearningMode?: (mode: 'game' | 'study') => void;
}

/**
 * Clean Top Profile Card + Friends Button + Game/Study Switcher Strip
 * Consolidates Geometric Emblem, Display Name, Place/Unit, Streak, XP & Progress into one scannable card!
 */
export const ProfileTopStrip: React.FC<ProfileTopStripProps> = ({
  xp,
  streakDays,
  completedCount,
  totalLessons,
  profileName,
  unitName,
  avatarEmblemId,
  onOpenProfile,
  onOpenFriends,
  onOpenSeasonal,
  learningMode,
  onChangeLearningMode,
}) => {
  const { state, boostInfo, activeSeasonal } = useEcosystem();
  const { hasAnyUnseen } = useUnseenSections();

  const hasCustomName = Boolean((profileName || state.identity.displayName || '').trim());
  const displayName = (profileName || state.identity.displayName || 'പഠിതാവ്').trim();

  const showProfileDot = hasAnyUnseen(PROFILE_ALL_SECTION_IDS);
  const showFriendsDot = hasAnyUnseen(FRIENDS_SECTION_IDS);

  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      {/* TOP PROFILE CARD — Tapping opens Unified Profile (Emblem, Display Name, 32-char QR, Progress & Collections) */}
      <button
        type="button"
        onClick={() => {
          sound.unlockAudio();
          sound.playClick();
          onOpenProfile();
        }}
        className="relative flex-1 min-w-[220px] rounded-2xl border border-emerald-200 bg-white hover:border-emerald-400 hover:bg-emerald-50/40 px-3 py-2 shadow-2xs flex items-center gap-2.5 text-left transition-all active:scale-[0.99] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
      >
        {/* Pure-Geometric Emerald-Gold Emblem */}
        <span className="relative shrink-0">
          <ProfileAvatarBadge
            avatarEmblemId={avatarEmblemId}
            displayName={displayName}
            size="md"
          />
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-xs sm:text-sm font-black text-slate-900 truncate">
              {displayName}
            </span>
            {!hasCustomName && (
              <span className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-900 text-[10px] font-extrabold shrink-0">
                പേര് ചേർക്കാം
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] font-bold text-slate-600 tabular-nums mt-0.5">
            {unitName.trim() && (
              <>
                <span className="truncate max-w-[120px] text-slate-700">{unitName.trim()}</span>
                <span aria-hidden="true" className="text-slate-300">·</span>
              </>
            )}
            <span className="inline-flex items-center gap-0.5 text-orange-700 font-extrabold">
              <Flame className="w-3 h-3 text-orange-500 shrink-0" />
              {streakDays}
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="text-emerald-800 font-extrabold">{xp} XP</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>
              {completedCount}/{totalLessons}
            </span>
          </div>
        </div>

        <RedCornerDot show={showProfileDot} />
      </button>

      {/* RIGHT ACTIONS NEXT TO PROFILE: Friends + Game/Study Switcher + Live Real-Date Seasonal Banner */}
      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={() => {
            sound.unlockAudio();
            sound.playClick();
            onOpenFriends();
          }}
          className="relative inline-flex items-center gap-1.5 min-h-[42px] px-3 py-2 rounded-2xl border border-emerald-200 bg-white hover:bg-emerald-50 hover:border-emerald-400 text-emerald-950 text-xs font-black whitespace-nowrap shrink-0 shadow-2xs transition-all active:scale-95 cursor-pointer"
        >
          <Users className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>സുഹൃത്തുക്കൾ</span>
          <RedCornerDot show={showFriendsDot} />
        </button>

        {learningMode && onChangeLearningMode && (
          <div
            role="group"
            aria-label="പഠന രീതി തിരഞ്ഞെടുക്കുക"
            className="inline-flex items-center rounded-2xl bg-slate-100 border border-slate-200 p-0.5 min-h-[42px]"
          >
            <button
              type="button"
              onClick={() => {
                sound.unlockAudio();
                sound.playClick();
                onChangeLearningMode('game');
              }}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-black whitespace-nowrap transition-all cursor-pointer ${
                learningMode === 'game'
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'text-slate-700 hover:text-emerald-900'
              }`}
            >
              <Gamepad2 className="w-3.5 h-3.5 shrink-0" />
              <span>ഗെയിം</span>
            </button>
            <button
              type="button"
              onClick={() => {
                sound.unlockAudio();
                sound.playClick();
                onChangeLearningMode('study');
              }}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-black whitespace-nowrap transition-all cursor-pointer ${
                learningMode === 'study'
                  ? 'bg-amber-400 text-slate-950 shadow-xs'
                  : 'text-slate-700 hover:text-emerald-900'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span>പാഠം</span>
            </button>
          </div>
        )}

        {boostInfo.is2xActive && (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-emerald-900 text-amber-300 text-[10px] font-black whitespace-nowrap">
            <Zap className="w-3 h-3 shrink-0" />
            <span>2x</span>
          </span>
        )}

        {/* REAL-DATE-ONLY LIVE SEASONAL EVENT BUTTON: Appears ONLY when today matches a real seasonal date! */}
        {activeSeasonal.isLiveWindow && (
          <button
            type="button"
            onClick={() => {
              sound.unlockAudio();
              sound.playPop();
              onOpenSeasonal();
            }}
            className="relative inline-flex items-center gap-1.5 min-h-[42px] px-3 py-2 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 border border-amber-600/40 text-xs font-black whitespace-nowrap shrink-0 shadow-xs cursor-pointer"
          >
            <Calendar className="w-3.5 h-3.5 shrink-0" />
            <span>{activeSeasonal.event.shortTitleMl ?? activeSeasonal.event.nameMl}</span>
            <RedCornerDot show={true} />
          </button>
        )}
      </div>
    </div>
  );
};

/** Subtle, spoiler-free hidden treasure star (3 hidden quietly across the app, +2 Diamonds each) */
export const HiddenTreasureStar: React.FC<{
  starId: string;
  hintLabel?: string;
  onClaimed?: (msg: string) => void;
}> = ({ starId, onClaimed }) => {
  const { state, claimHiddenStar } = useEcosystem();
  const alreadyFound = state.progression.foundHiddenStars.includes(starId);
  if (alreadyFound) return null;

  return (
    <button
      type="button"
      onClick={() => {
        sound.unlockAudio();
        sound.playUnlock();
        const res = claimHiddenStar(starId);
        if (onClaimed) onClaimed(res.message);
      }}
      aria-label="നിഗൂഢ തിളക്കം"
      className="inline-flex items-center justify-center w-7 h-7 rounded-full border border-amber-300/60 bg-amber-50/70 hover:bg-amber-100 text-amber-500 hover:text-amber-600 opacity-75 hover:opacity-100 transition-all active:scale-90 cursor-pointer"
    >
      <Sparkles className="w-3.5 h-3.5" />
    </button>
  );
};
