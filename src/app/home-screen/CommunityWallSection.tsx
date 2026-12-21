import React, { Suspense, lazy } from 'react';
import { Gamepad2 } from 'lucide-react';
import { AppErrorBoundary } from '../../components/AppErrorBoundary';
import { NextMilestonePullBanner } from '../../components/NextMilestonePullBanner';
import { StageLoadingFallback, type BottomNavTabId } from '../navigation';
import { ALL_LESSONS } from '../../utils/lessonTracker';
import { sound } from '../../audio/ui-sfx/sound';
import { sanitizeAvatarEmblemId } from '../../utils/profileAvatar';
import type { RankTierNumber } from '../../utils/rankSystem';
import type { CommunityPeerProfile } from '../../utils/communityPeersEngine';
import type { UnitProfile } from '../../utils/gameStorage';

const IlmCommunityWallTab = lazy(() =>
  import('../../social/ilm-wall/IlmWallTab').then((m) => ({
    default: m.IlmCommunityWallTab,
  }))
);

export interface CommunityWallSectionProps {
  userId: string;
  displayName: string;
  regionLabel: string;
  avatarEmblemId?: string;
  rankTier: RankTierNumber;
  rankTitleMl: string;
  xp: number;
  canonicalCompletedCount: number;
  streakDays: number;
  replayMasteryCount: number;
  goldBalance: number;
  silverBalance: number;
  diamondsBalance: number;
  badgesCount: number;
  hasPlayerNameSet: boolean;
  hasPlayerPlaceSet: boolean;
  nextSequentialLesson: {
    number: number;
    id: string;
    title: string;
    emoji: string;
  };
  focusedWallPostId: string | null;
  onClearFocusPostId: () => void;
  onUpdateProfile: (patch: Partial<UnitProfile>) => void;
  onToast: (msg: string) => void;
  onInspectPeer: (peer: CommunityPeerProfile) => void;
  onOpenChatWithPeer: (peer: CommunityPeerProfile) => void;
  onJumpToNextLesson: (lessonId: string) => void;
  onOpenMarket: () => void;
  onOpenRanksProfile: () => void;
  onFallbackToGameTab: () => void;
  activeBottomTab: BottomNavTabId;
}

export const CommunityWallSection: React.FC<CommunityWallSectionProps> = ({
  userId,
  displayName,
  regionLabel,
  avatarEmblemId,
  rankTier,
  rankTitleMl,
  xp,
  canonicalCompletedCount,
  streakDays,
  replayMasteryCount,
  goldBalance,
  silverBalance,
  diamondsBalance,
  badgesCount,
  hasPlayerNameSet,
  hasPlayerPlaceSet,
  nextSequentialLesson,
  focusedWallPostId,
  onClearFocusPostId,
  onUpdateProfile,
  onToast,
  onInspectPeer,
  onOpenChatWithPeer,
  onJumpToNextLesson,
  onOpenMarket,
  onOpenRanksProfile,
  onFallbackToGameTab,
  activeBottomTab,
}) => {
  return (
    <div className="space-y-2.5 sm:space-y-3">
      {/* Compact Resume Learning & Daily Streak Strip */}
      <div className="rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-950 via-emerald-900 to-teal-900 text-white p-2.5 sm:p-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 flex-1 space-y-0.5">
          <p className="text-[11px] font-bold text-amber-300 tabular-nums truncate">
            {rankTitleMl} · {canonicalCompletedCount}/{ALL_LESSONS.length} പാഠങ്ങൾ · {streakDays} ദിന സ്ട്രീക്ക്
          </p>
          <p className="text-xs sm:text-base font-black truncate">
            അടുത്ത പാഠം: #{nextSequentialLesson.number} — {nextSequentialLesson.title}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            sound.unlockAudio();
            sound.playClick();
            onJumpToNextLesson(nextSequentialLesson.id);
          }}
          className="min-h-[40px] px-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <Gamepad2 className="w-4 h-4 shrink-0" />
          <span>പഠനം തുടരാം</span>
        </button>
      </div>

      {/* Active Next-Milestone Pull Banner directly above the fold on Home */}
      <NextMilestonePullBanner
        completedLessons={canonicalCompletedCount}
        replayMasteryCount={replayMasteryCount}
        gold={goldBalance}
        silver={silverBalance}
        xp={xp}
        variant="compact"
        onActionClick={(kind) => {
          sound.unlockAudio();
          sound.playClick();
          if (kind === 'coin_diamond') {
            onOpenMarket();
          } else if (kind === 'leaderboard_tier' || kind === 'level_xp') {
            onOpenRanksProfile();
          } else {
            onJumpToNextLesson(nextSequentialLesson.id);
          }
        }}
      />

      {/* Primary Home Photo-Free Social Wall */}
      <AppErrorBoundary resetKey={`feed_${activeBottomTab}`} onReset={onFallbackToGameTab}>
        <Suspense fallback={<StageLoadingFallback />}>
          <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 sm:p-5 shadow-2xs">
            <IlmCommunityWallTab
              userId={userId}
              displayName={displayName}
              regionLabel={regionLabel}
              avatarId={sanitizeAvatarEmblemId(avatarEmblemId)}
              rankTier={rankTier}
              rankTitleMl={rankTitleMl}
              xp={xp}
              completedLessonsCount={canonicalCompletedCount}
              badgesCount={badgesCount}
              goldBalance={goldBalance}
              diamondsBalance={diamondsBalance}
              hasPlayerNameSet={hasPlayerNameSet}
              hasPlayerPlaceSet={hasPlayerPlaceSet}
              onUpdateProfile={onUpdateProfile}
              onStatusMessage={(m) => onToast(m.text)}
              onInspectPeer={onInspectPeer}
              onOpenChatWithPeer={onOpenChatWithPeer}
              focusPostId={focusedWallPostId}
              onClearFocusPostId={onClearFocusPostId}
            />
          </div>
        </Suspense>
      </AppErrorBoundary>
    </div>
  );
};
