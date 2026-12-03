import React from 'react';

export type RankTierNumber = 1 | 2 | 3 | 4 | 5 | 6;

export interface RankTierInfo {
  tier: RankTierNumber;
  titleMl: string;
  titleEn: string;
  minXp: number;
  minLessons: number;
  ringBorderClass: string;
  ringGlowClass: string;
  barGradientClass: string;
  badgeClass: string;
  accentHex: string;
  secondaryHex: string;
}

/**
 * Natural, Peaceful Malayalam Rank Progression using '⭐ താരം' titles (ZERO 'നക്ഷത്രം', ZERO war terms).
 */
export const RANK_TIERS: RankTierInfo[] = [
  {
    tier: 1,
    titleMl: 'അന്വേഷി',
    titleEn: 'Seeker',
    minXp: 0,
    minLessons: 0,
    ringBorderClass: 'ring-2 ring-emerald-400',
    ringGlowClass: 'shadow-[0_0_12px_rgba(16,185,129,0.55)]',
    barGradientClass: 'from-emerald-500 to-teal-500',
    badgeClass: 'bg-emerald-50 text-emerald-900 border-emerald-300',
    accentHex: '#10B981',
    secondaryHex: '#6EE7B7',
  },
  {
    tier: 2,
    titleMl: 'പഠിതാവ്',
    titleEn: 'Learner',
    minXp: 120,
    minLessons: 6,
    ringBorderClass: 'ring-2 ring-sky-400',
    ringGlowClass: 'shadow-[0_0_14px_rgba(56,189,248,0.65)]',
    barGradientClass: 'from-sky-500 to-cyan-500',
    badgeClass: 'bg-sky-50 text-sky-900 border-sky-300',
    accentHex: '#0EA5E9',
    secondaryHex: '#7DD3FC',
  },
  {
    tier: 3,
    titleMl: 'സേവകൻ',
    titleEn: 'Khadim',
    minXp: 280,
    minLessons: 15,
    ringBorderClass: 'ring-2 ring-amber-400',
    ringGlowClass: 'shadow-[0_0_15px_rgba(245,158,11,0.7)]',
    barGradientClass: 'from-amber-400 to-orange-500',
    badgeClass: 'bg-amber-50 text-amber-950 border-amber-300',
    accentHex: '#F59E0B',
    secondaryHex: '#FDE68A',
  },
  {
    tier: 4,
    titleMl: '⭐ പഠന താരം',
    titleEn: 'Study Star',
    minXp: 520,
    minLessons: 28,
    ringBorderClass: 'ring-2 ring-violet-400',
    ringGlowClass: 'shadow-[0_0_16px_rgba(139,92,246,0.75)]',
    barGradientClass: 'from-violet-500 to-indigo-600',
    badgeClass: 'bg-violet-50 text-violet-950 border-violet-300',
    accentHex: '#8B5CF6',
    secondaryHex: '#DDD6FE',
  },
  {
    tier: 5,
    titleMl: '⭐ വിജ്ഞാന താരം',
    titleEn: 'Knowledge Star',
    minXp: 850,
    minLessons: 44,
    ringBorderClass: 'ring-2 ring-rose-400',
    ringGlowClass: 'shadow-[0_0_18px_rgba(244,63,94,0.78)]',
    barGradientClass: 'from-rose-500 to-amber-500',
    badgeClass: 'bg-rose-50 text-rose-950 border-rose-300',
    accentHex: '#F43F5E',
    secondaryHex: '#FDE047',
  },
  {
    tier: 6,
    titleMl: '👑 മഹാ താരം',
    titleEn: 'Grand Star',
    minXp: 1200,
    minLessons: 62,
    ringBorderClass: 'ring-[3px] ring-amber-300',
    ringGlowClass: 'shadow-[0_0_22px_rgba(251,191,36,0.92)]',
    barGradientClass: 'from-amber-400 via-yellow-300 to-emerald-500',
    badgeClass: 'bg-gradient-to-r from-amber-100 to-emerald-100 text-emerald-950 border-amber-400',
    accentHex: '#FBBF24',
    secondaryHex: '#34D399',
  },
];

// ==================== 4-TIER LEADERBOARD QUALIFICATION GATES ====================

export type LeaderboardTierId = 'district' | 'state' | 'india' | 'global';

export interface LeaderboardQualificationGate {
  id: LeaderboardTierId;
  emoji: string;
  labelMl: string;
  fullTitleMl: string;
  requiredLessons: number;
  requiredReplays: number;
  requirementTextMl: string;
}

export const LEADERBOARD_QUALIFICATION_GATES: LeaderboardQualificationGate[] = [
  {
    id: 'district',
    emoji: '📍',
    labelMl: 'ജില്ല',
    fullTitleMl: 'ജില്ലാ തലം',
    requiredLessons: 15,
    requiredReplays: 0,
    requirementTextMl: '15 പാഠങ്ങൾ പൂർത്തിയാക്കണം',
  },
  {
    id: 'state',
    emoji: '🌴',
    labelMl: 'കേരളം',
    fullTitleMl: 'സംസ്ഥാന തലം (കേരളം)',
    requiredLessons: 35,
    requiredReplays: 0,
    requirementTextMl: '35 പാഠങ്ങൾ പൂർത്തിയാക്കണം',
  },
  {
    id: 'india',
    emoji: '🇮🇳',
    labelMl: 'ഇന്ത്യ',
    fullTitleMl: 'ദേശീയ തലം (ഇന്ത്യ)',
    requiredLessons: 62,
    requiredReplays: 0,
    requirementTextMl: 'എല്ലാ 62 പാഠങ്ങളും പൂർത്തിയാക്കണം',
  },
  {
    id: 'global',
    emoji: '🌍',
    labelMl: 'ലോകം',
    fullTitleMl: 'ആഗോള തലം (ലോകം)',
    requiredLessons: 62,
    requiredReplays: 25,
    requirementTextMl: '62 പാഠങ്ങളും 25 പുനഃപരിശീലന വിജയങ്ങളും നേടണം',
  },
];

export function evaluateLeaderboardGate(
  tierId: LeaderboardTierId,
  completedLessons: number,
  replayMasteryCount: number
): {
  unlocked: boolean;
  lessonsRemaining: number;
  replaysRemaining: number;
  progressPct: number;
  lockMessageMl: string;
  gate: LeaderboardQualificationGate;
} {
  const gate =
    LEADERBOARD_QUALIFICATION_GATES.find((g) => g.id === tierId) ||
    LEADERBOARD_QUALIFICATION_GATES[0];
  const safeLessons = Math.max(0, Math.min(62, Math.floor(completedLessons)));
  const safeReplays = Math.max(0, Math.floor(replayMasteryCount));
  const lessonsRemaining = Math.max(0, gate.requiredLessons - safeLessons);
  const replaysRemaining = Math.max(0, gate.requiredReplays - safeReplays);
  const unlocked = lessonsRemaining === 0 && replaysRemaining === 0;

  const totalSteps = gate.requiredLessons + gate.requiredReplays;
  const doneSteps = Math.min(gate.requiredLessons, safeLessons) + Math.min(gate.requiredReplays, safeReplays);
  const progressPct = totalSteps > 0 ? Math.min(100, Math.round((doneSteps / totalSteps) * 100)) : 100;

  let lockMessageMl = '';
  if (!unlocked) {
    if (tierId === 'district') {
      lockMessageMl = `🔒 ജില്ലാ തലത്തിലേക്ക് കടക്കാൻ ${lessonsRemaining} പാഠങ്ങൾ കൂടി പൂർത്തിയാക്കൂ!`;
    } else if (tierId === 'state') {
      lockMessageMl = `🔒 സംസ്ഥാന തലത്തിലേക്ക് (കേരളം) കടക്കാൻ ${lessonsRemaining} പാഠങ്ങൾ കൂടി പൂർത്തിയാക്കൂ!`;
    } else if (tierId === 'india') {
      lockMessageMl = `🔒 ദേശീയ തലത്തിലേക്ക് കടക്കാൻ ${lessonsRemaining} പാഠങ്ങൾ കൂടി പൂർത്തിയാക്കൂ!`;
    } else {
      if (lessonsRemaining > 0) {
        lockMessageMl = `🔒 ആഗോള തലത്തിലേക്ക് കടക്കാൻ ${lessonsRemaining} പാഠങ്ങളും ${replaysRemaining} പുനഃപരിശീലന വിജയങ്ങളും കൂടി നേടൂ!`;
      } else {
        lockMessageMl = `🔒 ആഗോള തലത്തിലേക്ക് കടക്കാൻ ${replaysRemaining} പുനഃപരിശീലന വിജയങ്ങൾ കൂടി നേടൂ (🔄 വീണ്ടും കളിക്കുക)!`;
      }
    }
  }

  return {
    unlocked,
    lessonsRemaining,
    replaysRemaining,
    progressPct,
    lockMessageMl,
    gate,
  };
}

// ==================== DYNAMIC 'NEXT-MILESTONE PULL' ENGINE ====================

export interface NextMilestonePullItem {
  kind: 'lesson_ticket' | 'leaderboard_tier' | 'coin_diamond' | 'level_xp';
  textMl: string;
  progressPct: number;
  accentClass: string;
}

export function computeNextMilestonePulls(input: {
  completedLessons: number;
  replayMasteryCount: number;
  gold: number;
  silver: number;
  xp: number;
}): NextMilestonePullItem[] {
  const safeLessons = Math.max(0, Math.min(62, Math.floor(input.completedLessons)));
  const safeReplays = Math.max(0, Math.floor(input.replayMasteryCount));
  const safeGold = Math.max(0, Math.floor(input.gold));
  const safeXp = Math.max(0, Math.floor(input.xp));

  const pulls: NextMilestonePullItem[] = [];

  // 1. Lesson-to-Ticket Pull (🎟️ ഭാഗ്യ ടിക്കറ്റ് every 3 lessons; 🎫 രാജകീയ ടിക്കറ്റ് at 10, 20, 30, 40, 50, 62)
  const royalMilestones = [10, 20, 30, 40, 50, 62];
  const nextRoyal = royalMilestones.find((m) => m > safeLessons);
  const toNextLucky = 3 - (safeLessons % 3);
  if (nextRoyal && nextRoyal - safeLessons <= 2) {
    const gap = nextRoyal - safeLessons;
    pulls.push({
      kind: 'lesson_ticket',
      textMl: `📚 ${gap} പാഠം കൂടി പൂർത്തിയാക്കിയാൽ 🎫 രാജകീയ ടിക്കറ്റ് ലഭിക്കും!`,
      progressPct: Math.min(98, Math.round(((10 - gap) / 10) * 100)),
      accentClass: 'from-amber-500 to-orange-500',
    });
  } else if (safeLessons < 62) {
    pulls.push({
      kind: 'lesson_ticket',
      textMl: `📚 ${toNextLucky} പാഠങ്ങൾ കൂടി പൂർത്തിയാക്കിയാൽ 🎟️ ഭാഗ്യ ടിക്കറ്റ് ലഭിക്കും!`,
      progressPct: Math.round(((3 - toNextLucky) / 3) * 100),
      accentClass: 'from-emerald-500 to-teal-500',
    });
  } else {
    const toNextReplayTicket = 3 - (safeReplays % 3);
    pulls.push({
      kind: 'lesson_ticket',
      textMl: `🔄 ${toNextReplayTicket} പുനഃപരിശീലന വിജയം കൂടി നേടിയാൽ 🎟️ ഭാഗ്യ ടിക്കറ്റ് ലഭിക്കും!`,
      progressPct: Math.round(((3 - toNextReplayTicket) / 3) * 100),
      accentClass: 'from-emerald-500 to-teal-500',
    });
  }

  // 2. Next Leaderboard Qualification Tier Pull
  const nextLockedGate = LEADERBOARD_QUALIFICATION_GATES.map((g) =>
    evaluateLeaderboardGate(g.id, safeLessons, safeReplays)
  ).find((res) => !res.unlocked);

  if (nextLockedGate) {
    const g = nextLockedGate.gate;
    const textMl =
      g.id === 'global' && nextLockedGate.lessonsRemaining === 0
        ? `🌍 ${nextLockedGate.replaysRemaining} പുനഃപരിശീലന വിജയങ്ങൾ കൂടി നേടിയാൽ ആഗോള തലത്തിലേക്ക് (ലോകം) യോഗ്യത നേടാം!`
        : `${g.emoji} ${nextLockedGate.lessonsRemaining} പാഠങ്ങൾ കൂടി കഴിഞ്ഞാൽ ${g.fullTitleMl} യോഗ്യത നേടാം!`;
    pulls.push({
      kind: 'leaderboard_tier',
      textMl,
      progressPct: nextLockedGate.progressPct,
      accentClass: 'from-sky-500 to-indigo-500',
    });
  }

  // 3. Coin-to-Diamond Pull (Strict 10:1 Parity -> 100 സ്വർണ്ണം = 1 വജ്രം)
  const goldMod = safeGold % 100;
  const goldGap = goldMod === 0 ? 100 : 100 - goldMod;
  pulls.push({
    kind: 'coin_diamond',
    textMl: `🪙 ${goldGap} സ്വർണ്ണ നാണയങ്ങൾ കൂടി നേടിയാൽ 💎 1 വജ്രം കരസ്ഥമാക്കാം!`,
    progressPct: goldMod === 0 && safeGold > 0 ? 100 : goldMod,
    accentClass: 'from-amber-400 to-yellow-500',
  });

  // 4. Points-to-Next-Level Pull (⭐ താരം progression)
  const rank = computePlayerRank(safeXp, safeLessons);
  if (rank.next) {
    pulls.push({
      kind: 'level_xp',
      textMl: `⚡ ${Math.max(1, rank.xpToNext)} പോയിന്റ് കൂടി നേടിയാൽ ലെവൽ ${rank.next.tier} (${rank.next.titleMl}) പദവിയിലേക്ക് ഉയരാം!`,
      progressPct: rank.progressPct,
      accentClass: rank.current.barGradientClass,
    });
  }

  return pulls;
}

// ==================== RANK COMPUTATION ====================

export interface ComputedPlayerRank {
  current: RankTierInfo;
  next: RankTierInfo | null;
  progressPct: number;
  xpToNext: number;
  lessonsToNext: number;
  fullLabelMl: string;
}

export function getRankTierByNumber(tier: number): RankTierInfo {
  const clamped = Math.max(1, Math.min(6, Math.round(tier))) as RankTierNumber;
  return RANK_TIERS[clamped - 1] ?? RANK_TIERS[0];
}

export function computePlayerRank(xp: number, completedLessons: number): ComputedPlayerRank {
  const safeXp = Math.max(0, Math.round(xp));
  const safeLessons = Math.max(0, Math.round(completedLessons));

  let activeIdx = 0;
  for (let i = RANK_TIERS.length - 1; i >= 0; i--) {
    const t = RANK_TIERS[i];
    if (safeXp >= t.minXp || safeLessons >= t.minLessons) {
      activeIdx = i;
      break;
    }
  }

  const current = RANK_TIERS[activeIdx];
  const next = activeIdx < RANK_TIERS.length - 1 ? RANK_TIERS[activeIdx + 1] : null;

  if (!next) {
    return {
      current,
      next: null,
      progressPct: 100,
      xpToNext: 0,
      lessonsToNext: 0,
      fullLabelMl: `ലെവൽ ${current.tier} · ${current.titleMl}`,
    };
  }

  const xpSpan = Math.max(1, next.minXp - current.minXp);
  const xpProgress = Math.max(0, Math.min(1, (safeXp - current.minXp) / xpSpan));
  const lessonSpan = Math.max(1, next.minLessons - current.minLessons);
  const lessonProgress = Math.max(0, Math.min(1, (safeLessons - current.minLessons) / lessonSpan));
  const progressPct = Math.min(99, Math.max(4, Math.round(Math.max(xpProgress, lessonProgress) * 100)));

  return {
    current,
    next,
    progressPct,
    xpToNext: Math.max(0, next.minXp - safeXp),
    lessonsToNext: Math.max(0, next.minLessons - safeLessons),
    fullLabelMl: `ലെവൽ ${current.tier} · ${current.titleMl}`,
  };
}

/**
 * Pure peaceful geometric Islamic-heritage Rank Crest SVG (zero shields, weapons, or human figures).
 */
export const RankCrestSvg: React.FC<{
  tier: RankTierNumber;
  className?: string;
}> = ({ tier, className = 'w-6 h-6' }) => {
  const info = getRankTierByNumber(tier);
  return (
    <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
      <polygon
        points="18,2.5 29,7 33.5,18 29,29 18,33.5 7,29 2.5,18 7,7"
        fill={info.accentHex}
        fillOpacity="0.22"
        stroke={info.accentHex}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <rect
        x="11"
        y="11"
        width="14"
        height="14"
        rx="2"
        transform="rotate(45 18 18)"
        fill={info.secondaryHex}
        fillOpacity="0.24"
        stroke={info.secondaryHex}
        strokeWidth="1.5"
      />
      {tier === 1 && <circle cx="18" cy="18" r="4.2" fill={info.secondaryHex} />}
      {tier === 2 && (
        <path
          d="M11.5 14.5C14 13.5 16.5 14 18 15.6C19.5 14 22 13.5 24.5 14.5V22.5C22 21.5 19.5 22 18 23.4C16.5 22 14 21.5 11.5 22.5V14.5Z"
          fill={info.secondaryHex}
        />
      )}
      {tier === 3 && (
        <path
          d="M18 10L23.5 16L18 26L12.5 16L18 10Z"
          fill={info.accentHex}
          stroke={info.secondaryHex}
          strokeWidth="1.5"
        />
      )}
      {tier === 4 && (
        <polygon
          points="18,9.5 20.5,15 26.5,15.5 22,19.4 23.3,25.4 18,22.2 12.7,25.4 14,19.4 9.5,15.5 15.5,15"
          fill={info.secondaryHex}
        />
      )}
      {tier === 5 && (
        <g>
          <path
            d="M10.5 22.5L12.5 13L18 17.5L23.5 13L25.5 22.5H10.5Z"
            fill={info.secondaryHex}
            stroke={info.accentHex}
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <circle cx="18" cy="11.2" r="2.1" fill="#FDE047" />
        </g>
      )}
      {tier === 6 && (
        <g>
          <path
            d="M9.5 23L11.5 12.5L15.5 16.5L18 10L20.5 16.5L24.5 12.5L26.5 23H9.5Z"
            fill="#FDE047"
            stroke="#065F46"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <rect x="11" y="24" width="14" height="2.4" rx="1.2" fill="#34D399" />
        </g>
      )}
    </svg>
  );
};

/**
 * Pure Malayalam 6-Tier Rank Progress Bar with Next-Level Pull copy.
 */
export const RankProgressBar: React.FC<{
  xp: number;
  completedLessons: number;
  compact?: boolean;
  onOpenProfile?: () => void;
}> = ({ xp, completedLessons, compact = false, onOpenProfile }) => {
  const rank = computePlayerRank(xp, completedLessons);
  const Wrapper = onOpenProfile ? 'button' : 'div';

  return (
    <Wrapper
      {...(onOpenProfile
        ? {
            type: 'button' as const,
            onClick: onOpenProfile,
            'aria-label': `നിങ്ങളുടെ പദവി: ${rank.fullLabelMl}`,
          }
        : {})}
      className={`w-full text-left rounded-2xl border border-slate-200 bg-white shadow-2xs transition-colors ${
        onOpenProfile ? 'hover:border-emerald-300 cursor-pointer' : ''
      } ${compact ? 'px-3 py-2' : 'p-3.5'}`}
    >
      <div className="flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={`w-8 h-8 rounded-xl bg-slate-900 flex items-center justify-center shrink-0 ${rank.current.ringBorderClass} ${rank.current.ringGlowClass}`}
          >
            <RankCrestSvg tier={rank.current.tier} className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs font-black text-slate-900">
              <span className="truncate">{rank.current.titleMl}</span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span className="text-[11px] font-extrabold text-emerald-700 tabular-nums">
                ലെവൽ {rank.current.tier}/6
              </span>
            </div>
            <p className="text-[11px] font-semibold text-slate-600 tabular-nums truncate">
              {rank.next
                ? `⚡ ${rank.xpToNext} പോയിന്റ് കൂടി നേടിയാൽ ലെവൽ ${rank.next.tier} (${rank.next.titleMl}) പദവിയിലേക്ക് ഉയരാം!`
                : 'പരമോന്നത പദവി നേടി — 👑 മഹാ താരം!'}
            </p>
          </div>
        </div>
        <span className="text-xs font-black text-emerald-800 tabular-nums shrink-0">
          {rank.progressPct}%
        </span>
      </div>

      <div className="mt-2 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
        <div
          className={`h-full rounded-full bg-gradient-to-r ${rank.current.barGradientClass} transition-all duration-500`}
          style={{ width: `${rank.progressPct}%` }}
        />
      </div>
    </Wrapper>
  );
};
