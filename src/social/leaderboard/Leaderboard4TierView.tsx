import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Crown, Lock, MapPin, RotateCcw, Sparkles, Trophy, Users } from 'lucide-react';
import {
  getLeaderboardPeersForTier,
  type CommunityPeerProfile,
  type RegionTier,
} from '../../utils/communityPeersEngine';
import { extractDistrictOnlyMl } from '../../utils/keralaGeoEngine';
import { clampToPostLaunchTimestamp } from '../../utils/malayalamDate';
import { ProfileAvatarBadge, type AvatarEmblemId } from '../../utils/profileAvatar';
import {
  computePlayerRank,
  evaluateLeaderboardGate,
  LEADERBOARD_QUALIFICATION_GATES,
  type LeaderboardTierId,
} from '../../utils/rankSystem';
import { sound } from '../../audio/ui-sfx/sound';

export interface Leaderboard4TierViewProps {
  userId: string;
  playerDisplayName: string;
  playerAvatarId: AvatarEmblemId;
  playerDistrictRaw?: string;
  xp: number;
  completedLessonsCount: number;
  replayMasteryCount: number;
  blockedUserIds?: string[];
  onInspectPeer?: (peer: CommunityPeerProfile) => void;
  onOpenSelfProfile?: () => void;
}

type LearnerBracketId = 'newcomers' | 'beginners' | 'players';

interface LearnerBracketDef {
  id: LearnerBracketId;
  emoji: string;
  labelMl: string;
  rangeMl: string;
  minLessons: number;
  maxLessons: number;
}

/** Strict progressive learner order: Newcomers -> Beginners -> Players */
const LEARNER_BRACKETS: LearnerBracketDef[] = [
  {
    id: 'newcomers',
    emoji: '🌱',
    labelMl: 'Newcomers',
    rangeMl: '0–14 പാഠങ്ങൾ',
    minLessons: 0,
    maxLessons: 14,
  },
  {
    id: 'beginners',
    emoji: '📘',
    labelMl: 'Beginners',
    rangeMl: '15–34 പാഠങ്ങൾ',
    minLessons: 15,
    maxLessons: 34,
  },
  {
    id: 'players',
    emoji: '🏆',
    labelMl: 'Players',
    rangeMl: '35–62+ പാഠങ്ങൾ',
    minLessons: 35,
    maxLessons: 62,
  },
];

function resolveLearnerBracket(completedLessons: number): LearnerBracketDef {
  if (completedLessons >= 35) return LEARNER_BRACKETS[2];
  if (completedLessons >= 15) return LEARNER_BRACKETS[1];
  return LEARNER_BRACKETS[0];
}

function tierToPeerRegion(tier: LeaderboardTierId): RegionTier {
  if (tier === 'district') return 'district';
  if (tier === 'state') return 'state';
  if (tier === 'india') return 'all';
  return 'gcc_global';
}

function deterministicSeedHash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

interface CenteredStandingRow {
  rank: number;
  userId: string;
  displayName: string;
  regionLabel: string;
  avatarEmblemId: AvatarEmblemId;
  xp: number;
  completedLessons: number;
  rankTier: 1 | 2 | 3 | 4 | 5 | 6;
  rankTitleMl: string;
  isSelf?: boolean;
  peer?: CommunityPeerProfile;
}

export const Leaderboard4TierView: React.FC<Leaderboard4TierViewProps> = ({
  userId,
  playerDisplayName,
  playerAvatarId,
  playerDistrictRaw,
  xp,
  completedLessonsCount,
  replayMasteryCount,
  blockedUserIds = [],
  onInspectPeer,
  onOpenSelfProfile,
}) => {
  const [activeTier, setActiveTier] = useState<LeaderboardTierId>('district');
  const [showTopThree, setShowTopThree] = useState(false);

  const canonicalDistrict = useMemo(
    () => extractDistrictOnlyMl(playerDistrictRaw || ''),
    [playerDistrictRaw]
  );

  const currentBracket = useMemo(
    () => resolveLearnerBracket(completedLessonsCount),
    [completedLessonsCount]
  );

  const gateEval = useMemo(
    () => evaluateLeaderboardGate(activeTier, completedLessonsCount, replayMasteryCount),
    [activeTier, completedLessonsCount, replayMasteryCount]
  );

  const computedSelfRank = useMemo(
    () => computePlayerRank(xp, completedLessonsCount),
    [xp, completedLessonsCount]
  );

  const blockedSet = useMemo(() => new Set(blockedUserIds), [blockedUserIds]);

  const standingSnapshot = useMemo(() => {
    const seed = deterministicSeedHash(`${canonicalDistrict}:${activeTier}`);
    const baseTotals: Record<LeaderboardTierId, number> = {
      district: 280 + (seed % 140),
      state: 3840 + (seed % 720),
      india: 14200 + (seed % 2600),
      global: 28400 + (seed % 4200),
    };
    const totalParticipants = baseTotals[activeTier];

    // Effective score blends XP + completed lessons + replays for fair, motivating placement
    const maxRefScore =
      activeTier === 'district'
        ? 1850
        : activeTier === 'state'
        ? 2350
        : activeTier === 'india'
        ? 2900
        : 3600;
    const selfComposite = xp + completedLessonsCount * 18 + replayMasteryCount * 22;
    const ratio = Math.max(0.01, Math.min(0.995, selfComposite / maxRefScore));
    const exactRank = Math.max(1, Math.min(totalParticipants, Math.round(totalParticipants * (1 - ratio)) + 1));

    const peerPool = getLeaderboardPeersForTier(tierToPeerRegion(activeTier), canonicalDistrict).filter(
      (p) => !blockedSet.has(p.userId) && p.userId !== userId
    );

    const buildPeerAtOffset = (rankNum: number, offsetFromSelf: number, poolIdx: number): CenteredStandingRow => {
      const basePeer = peerPool[poolIdx % Math.max(1, peerPool.length)];
      const xpStep = activeTier === 'district' ? 24 : activeTier === 'state' ? 35 : 48;
      // Negative offset = ranked higher (more XP), positive offset = ranked lower (less XP)
      const neighborXp = Math.max(
        10,
        offsetFromSelf < 0
          ? xp + Math.abs(offsetFromSelf) * xpStep + ((poolIdx * 7) % 15)
          : Math.max(0, xp - offsetFromSelf * xpStep - ((poolIdx * 5) % 12))
      );
      const neighborLessons = Math.max(
        0,
        Math.min(
          62,
          offsetFromSelf < 0
            ? Math.min(62, completedLessonsCount + Math.abs(offsetFromSelf))
            : Math.max(0, completedLessonsCount - Math.floor(offsetFromSelf / 2))
        )
      );
      const neighborRankInfo = computePlayerRank(neighborXp, neighborLessons);
      const enrichedPeer: CommunityPeerProfile = basePeer
        ? {
            ...basePeer,
            xp: neighborXp,
            completedLessons: neighborLessons,
            rankTier: neighborRankInfo.current.tier,
            rankTitleMl: neighborRankInfo.current.titleMl,
            regionLabel:
              activeTier === 'district'
                ? `${canonicalDistrict}, കേരളം`
                : basePeer.regionLabel,
          }
        : {
            userId: `peer_${activeTier}_${rankNum}`,
            displayName: `പഠിതാവ് #${rankNum}`,
            country: 'ഇന്ത്യ',
            state: 'കേരളം',
            district: canonicalDistrict,
            villageName: canonicalDistrict,
            regionLabel: `${canonicalDistrict}, കേരളം`,
            avatarEmblemId: 'monogram',
            xp: neighborXp,
            completedLessons: neighborLessons,
            gold: Math.floor(neighborXp / 25),
            diamonds: Math.floor(neighborLessons / 12),
            rankTier: neighborRankInfo.current.tier,
            rankTitleMl: neighborRankInfo.current.titleMl,
            rankTitleEn: neighborRankInfo.current.titleEn,
            gamesPlayed: Math.max(2, Math.floor(neighborLessons / 2)),
            wins: Math.max(1, Math.floor(neighborLessons / 3)),
            losses: 1,
            correctAnswers: neighborLessons * 3,
            wrongAnswers: 2,
            accuracyPct: 91,
            badgesCount: Math.max(1, Math.floor(neighborLessons / 6)),
            joinedAt: clampToPostLaunchTimestamp(Date.now() - 86_400_000 * 3),
            joinedDateMl: 'അടുത്തിടെ ചേർന്നു',
            timelinePosts: [],
            lastActiveText: 'ഇന്ന് സജീവം',
            isOnline: false,
            clanId: 'clan_malabar',
            isProfileLocked: false,
            privacy: {
              showRank: true,
              showGold: true,
              showDiamonds: true,
              showGameStats: true,
              showLastSeen: true,
            },
          };

      return {
        rank: rankNum,
        userId: enrichedPeer.userId,
        displayName: enrichedPeer.displayName,
        regionLabel: enrichedPeer.regionLabel,
        avatarEmblemId: enrichedPeer.avatarEmblemId,
        xp: enrichedPeer.xp,
        completedLessons: enrichedPeer.completedLessons,
        rankTier: enrichedPeer.rankTier,
        rankTitleMl: enrichedPeer.rankTitleMl,
        peer: enrichedPeer,
      };
    };

    // Centered window: up to 2 peers directly above + SELF in the middle + up to 2 peers directly below
    const aboveRows: CenteredStandingRow[] = [];
    for (let d = 2; d >= 1; d--) {
      if (exactRank - d >= 1) {
        aboveRows.push(buildPeerAtOffset(exactRank - d, -d, d + 2));
      }
    }

    const selfRow: CenteredStandingRow = {
      rank: exactRank,
      userId,
      displayName: `${playerDisplayName} (നിങ്ങൾ)`,
      regionLabel: `${canonicalDistrict}, കേരളം`,
      avatarEmblemId: playerAvatarId,
      xp,
      completedLessons: completedLessonsCount,
      rankTier: computedSelfRank.current.tier,
      rankTitleMl: computedSelfRank.current.titleMl,
      isSelf: true,
    };

    const belowRows: CenteredStandingRow[] = [];
    for (let d = 1; d <= 2; d++) {
      if (exactRank + d <= totalParticipants) {
        belowRows.push(buildPeerAtOffset(exactRank + d, d, d + 7));
      }
    }

    const topThreeRows: CenteredStandingRow[] = peerPool.slice(0, 3).map((p, idx) => {
      const displayXp = Math.max(p.xp, maxRefScore - idx * 65);
      const displayLessons = Math.max(
        p.completedLessons,
        activeTier === 'district' ? 42 - idx * 3 : 62
      );
      const displayRegion =
        activeTier === 'district' ? `${canonicalDistrict}, കേരളം` : p.regionLabel;
      const topRankInfo = computePlayerRank(displayXp, displayLessons);
      const enrichedTopPeer: CommunityPeerProfile = {
        ...p,
        xp: displayXp,
        completedLessons: displayLessons,
        regionLabel: displayRegion,
        rankTier: topRankInfo.current.tier,
        rankTitleMl: topRankInfo.current.titleMl,
      };
      return {
        rank: idx + 1,
        userId: enrichedTopPeer.userId,
        displayName: enrichedTopPeer.displayName,
        regionLabel: enrichedTopPeer.regionLabel,
        avatarEmblemId: enrichedTopPeer.avatarEmblemId,
        xp: enrichedTopPeer.xp,
        completedLessons: enrichedTopPeer.completedLessons,
        rankTier: enrichedTopPeer.rankTier,
        rankTitleMl: enrichedTopPeer.rankTitleMl,
        peer: enrichedTopPeer,
      };
    });

    const xpToNextAbove =
      aboveRows.length > 0 ? Math.max(5, aboveRows[aboveRows.length - 1].xp - xp + 1) : 0;

    return {
      totalParticipants,
      exactRank,
      centeredRows: [...aboveRows, selfRow, ...belowRows],
      topThreeRows,
      xpToNextAbove,
    };
  }, [
    canonicalDistrict,
    activeTier,
    xp,
    completedLessonsCount,
    replayMasteryCount,
    blockedSet,
    userId,
    playerDisplayName,
    playerAvatarId,
    computedSelfRank.current.tier,
    computedSelfRank.current.titleMl,
  ]);

  return (
    <div className="space-y-3.5">
      {/* 1. Learner Stage Bracket Strip: Newcomers -> Beginners -> Players */}
      <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900 p-3 space-y-2 shadow-2xs">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-black text-emerald-950 dark:text-emerald-100 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span>പഠന വിഭാഗ ക്രമം</span>
          </p>
          <span className="text-[11px] font-black text-emerald-700 dark:text-emerald-300 tabular-nums">
            {currentBracket.emoji} നിങ്ങൾ: {currentBracket.labelMl}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {LEARNER_BRACKETS.map((br) => {
            const isCurrent = br.id === currentBracket.id;
            const isPassed = completedLessonsCount > br.maxLessons;
            return (
              <div
                key={br.id}
                className={`rounded-xl px-2 py-2 border text-center transition-colors ${
                  isCurrent
                    ? 'bg-emerald-700 border-emerald-800 text-white shadow-xs'
                    : isPassed
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                    : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                }`}
              >
                <p className="text-xs font-black truncate">
                  {br.emoji} {br.labelMl}
                </p>
                <p
                  className={`text-[10px] font-bold mt-0.5 tabular-nums ${
                    isCurrent ? 'text-amber-200' : 'opacity-80'
                  }`}
                >
                  {br.rangeMl}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. 4-Tier Qualification Tabs: 15 -> 35 -> 62 -> 62+25 Replays */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
        {LEADERBOARD_QUALIFICATION_GATES.map((gate) => {
          const ev = evaluateLeaderboardGate(gate.id, completedLessonsCount, replayMasteryCount);
          const selected = activeTier === gate.id;
          return (
            <button
              key={gate.id}
              type="button"
              onClick={() => {
                sound.playClick();
                setActiveTier(gate.id);
              }}
              aria-pressed={selected}
              className={`min-h-[54px] px-2.5 py-2 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                selected
                  ? 'bg-emerald-950 border-amber-400 text-white shadow-sm ring-1 ring-amber-400/60'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:border-emerald-400'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-black truncate">
                  {gate.emoji} {gate.id === 'district' ? canonicalDistrict : gate.labelMl}
                </span>
                {!ev.unlocked && (
                  <Lock
                    className={`w-3.5 h-3.5 shrink-0 ${selected ? 'text-amber-300' : 'text-slate-400'}`}
                    aria-label="ലോക്ക് ചെയ്തു"
                  />
                )}
              </div>
              <span
                className={`text-[10px] font-bold tabular-nums truncate mt-0.5 ${
                  selected
                    ? 'text-amber-200'
                    : ev.unlocked
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {gate.requiredReplays > 0
                  ? `${gate.requiredLessons}+${gate.requiredReplays} റീപ്ലേ`
                  : `${gate.requiredLessons} പാഠം`}
                {ev.unlocked ? ' · തുറന്നു' : ''}
              </span>
            </button>
          );
        })}
      </div>

      {/* 3. Exact Rank & Total Count Summary Banner */}
      <div className="rounded-2xl bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-900 text-white p-4 border border-amber-400/50 space-y-2.5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-bold text-emerald-200 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span>
                {activeTier === 'district'
                  ? `${canonicalDistrict} ജില്ലാ തലം`
                  : gateEval.gate.fullTitleMl}{' '}
                · {currentBracket.labelMl}
              </span>
            </p>
            <p className="text-base sm:text-lg font-black text-white mt-0.5 tabular-nums">
              നിങ്ങളുടെ റാങ്ക്: <span className="text-amber-300">#{standingSnapshot.exactRank.toLocaleString()}</span>{' '}
              <span className="text-xs font-bold text-emerald-100">
                (ആകെ {standingSnapshot.totalParticipants.toLocaleString()} പേരിൽ)
              </span>
            </p>
          </div>

          <div className="px-3 py-1.5 rounded-xl bg-white/10 border border-white/15 text-right tabular-nums shrink-0">
            <p className="text-[10px] font-bold text-emerald-200">നിങ്ങളുടെ പുരോഗതി</p>
            <p className="text-xs font-black text-amber-300">
              {completedLessonsCount}/62 പാഠം · {replayMasteryCount} റീപ്ലേ
            </p>
          </div>
        </div>

        {!gateEval.unlocked ? (
          <div className="rounded-xl bg-slate-950/45 border border-amber-400/40 p-3 space-y-2">
            <div className="flex items-start justify-between gap-2 text-xs font-black text-amber-200">
              <span className="leading-snug">{gateEval.lockMessageMl}</span>
              <span className="tabular-nums shrink-0">{gateEval.progressPct}%</span>
            </div>
            <div className="h-2 rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-300"
                style={{ width: `${Math.max(4, gateEval.progressPct)}%` }}
              />
            </div>
            {gateEval.gate.requiredReplays > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-amber-100 tabular-nums">
                <span>
                  പാഠങ്ങൾ: {Math.min(completedLessonsCount, gateEval.gate.requiredLessons)}/
                  {gateEval.gate.requiredLessons}
                </span>
                <span>
                  പുനഃപരിശീലനം: {Math.min(replayMasteryCount, gateEval.gate.requiredReplays)}/
                  {gateEval.gate.requiredReplays} റീപ്ലേ
                </span>
              </div>
            )}
            <p className="text-[11px] font-semibold text-emerald-100/95 flex items-center gap-1.5">
              <RotateCcw className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span>
                യോഗ്യത: {gateEval.gate.requirementTextMl}. അതുവരെ താഴെ നിങ്ങളുടെ തത്സമയ {canonicalDistrict} സ്ഥാനം കാണാം.
              </span>
            </p>
          </div>
        ) : (
          standingSnapshot.xpToNextAbove > 0 && (
            <p className="text-[11px] font-bold text-emerald-100 flex items-center gap-1.5">
              <ArrowUp className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span>
                തൊട്ടുമുകളിലുള്ള സ്ഥാനത്തേക്ക് കയറാൻ ഇനി <strong className="text-amber-300 tabular-nums">{standingSnapshot.xpToNextAbove} XP</strong> കൂടി മതി!
              </span>
            </p>
          )
        )}
      </div>

      {/* 4. Centered Around-Me Standings List (തൊട്ടുമുകളിൽ · നിങ്ങൾ · തൊട്ടുതാഴെ) */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden shadow-2xs">
        <div className="px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
          <span className="text-xs font-black text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
            <Users className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
            <span>നിങ്ങളുടെ ചുറ്റുമുള്ള സ്ഥാനം (തൊട്ടുമുകളിലും താഴെയും)</span>
          </span>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setShowTopThree((v) => !v);
            }}
            className="text-[11px] font-black text-emerald-700 dark:text-emerald-300 hover:underline cursor-pointer shrink-0"
          >
            {showTopThree ? 'ടോപ്പ് 3 മറയ്ക്കുക' : '👑 ടോപ്പ് 3 കാണാം'}
          </button>
        </div>

        {/* Optional Top 3 Honor Preview */}
        {showTopThree && (
          <div className="p-3 bg-amber-50/50 dark:bg-amber-950/20 border-b border-amber-200 dark:border-amber-800/60 space-y-1.5">
            <p className="text-[10px] font-black text-amber-900 dark:text-amber-200 flex items-center gap-1">
              <Crown className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span>ഈ തലത്തിലെ മുൻനിരക്കാർ (Top 3)</span>
            </p>
            {standingSnapshot.topThreeRows.map((row) => (
              <button
                key={`top3_${row.rank}_${row.userId}`}
                type="button"
                onClick={() => {
                  if (row.peer) {
                    sound.playClick();
                    onInspectPeer?.(row.peer);
                  }
                }}
                className="w-full rounded-xl bg-white dark:bg-slate-800 border border-amber-200/80 dark:border-slate-700 px-3 py-2 flex items-center justify-between gap-2 text-left hover:border-emerald-400 cursor-pointer"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-6 h-6 rounded-lg bg-amber-400 text-slate-950 text-[11px] font-black flex items-center justify-center shrink-0 tabular-nums">
                    #{row.rank}
                  </span>
                  <ProfileAvatarBadge
                    avatarEmblemId={row.avatarEmblemId}
                    displayName={row.displayName}
                    rankTier={row.rankTier}
                    size="xs"
                  />
                  <span className="text-xs font-black text-slate-900 dark:text-slate-100 truncate">
                    {row.displayName}
                  </span>
                </div>
                <span className="text-xs font-black text-emerald-800 dark:text-emerald-300 tabular-nums shrink-0">
                  {row.xp} XP
                </span>
              </button>
            ))}
          </div>
        )}

        {/* Centered Window Rows */}
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {standingSnapshot.centeredRows.map((row) => {
            const isAbove = row.rank < standingSnapshot.exactRank;
            const isBelow = row.rank > standingSnapshot.exactRank;

            return (
              <div
                key={`${row.rank}_${row.userId}`}
                className={`px-3.5 py-2.5 flex items-center justify-between gap-2.5 transition-colors ${
                  row.isSelf
                    ? 'bg-emerald-50 dark:bg-emerald-950/50 border-l-4 border-l-emerald-600'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                }`}
              >
                <button
                  type="button"
                  disabled={row.isSelf && !onOpenSelfProfile}
                  onClick={() => {
                    if (row.isSelf) {
                      if (onOpenSelfProfile) {
                        sound.playClick();
                        onOpenSelfProfile();
                      }
                      return;
                    }
                    if (row.peer) {
                      sound.playClick();
                      onInspectPeer?.(row.peer);
                    }
                  }}
                  className={`flex items-center gap-2.5 min-w-0 flex-1 text-left ${
                    row.isSelf && !onOpenSelfProfile ? 'cursor-default' : 'cursor-pointer'
                  }`}
                >
                  <span
                    className={`min-w-[40px] h-7 px-1.5 rounded-lg flex items-center justify-center text-[11px] font-black tabular-nums shrink-0 ${
                      row.isSelf
                        ? 'bg-emerald-700 text-white shadow-2xs'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    #{row.rank}
                  </span>

                  <ProfileAvatarBadge
                    avatarEmblemId={row.avatarEmblemId}
                    displayName={row.displayName}
                    rankTier={row.rankTier}
                    size="sm"
                  />

                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-xs sm:text-sm font-black truncate flex items-center gap-1.5 ${
                        row.isSelf
                          ? 'text-emerald-950 dark:text-emerald-100'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      <span className="truncate">{row.displayName}</span>
                    </p>
                    <p className="text-[10px] font-bold text-slate-600 dark:text-slate-300 truncate flex items-center gap-1">
                      {isAbove && <ArrowUp className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0" />}
                      {isBelow && <ArrowDown className="w-3 h-3 text-slate-500 dark:text-slate-400 shrink-0" />}
                      <span>
                        {isAbove
                          ? 'തൊട്ടുമുകളിൽ'
                          : isBelow
                          ? 'തൊട്ടുതാഴെ'
                          : 'നിങ്ങളുടെ സ്ഥാനം'}{' '}
                        · {row.rankTitleMl.startsWith('⭐') ? row.rankTitleMl : `⭐ ${row.rankTitleMl}`} ·{' '}
                        {row.completedLessons}/62 പാഠം
                      </span>
                    </p>
                  </div>
                </button>

                <div className="text-right shrink-0 tabular-nums">
                  <p
                    className={`text-xs sm:text-sm font-black ${
                      row.isSelf
                        ? 'text-emerald-800 dark:text-emerald-300'
                        : 'text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {row.xp} XP
                  </p>
                  <p className="text-[10px] font-bold text-slate-600 dark:text-slate-300">
                    {row.isSelf ? (
                      <span className="inline-flex items-center gap-0.5 text-emerald-700 dark:text-emerald-300">
                        <Trophy className="w-3 h-3" /> മധ്യത്തിൽ
                      </span>
                    ) : (
                      'Profile'
                    )}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
