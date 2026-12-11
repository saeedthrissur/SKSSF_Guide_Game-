import React, { useMemo, useState } from 'react';
import { ArrowLeft, ChevronRight, Users, X } from 'lucide-react';
import {
  buildDeterministicPeerFromSummary,
  type CommunityPeerProfile,
} from '../../utils/communityPeersEngine';
import { generatePostReactors, WALL_REACTION_EMOJIS, type IlmWallPost, type PostReactorEntry, type WallReactionEmoji } from '../ilm-wall/ilmWallStore';
import { formatSingleFeedTimestamp } from '../../utils/malayalamDate';
import { useRegisterModal } from '../../utils/modalStack';
import { ProfileAvatarBadge, type AvatarEmblemId } from '../../utils/profileAvatar';
import { type RankTierNumber } from '../../utils/rankSystem';
import { sound } from '../../audio/ui-sfx/sound';
import { Z_CLASS } from '../../utils/zIndexScale';

export interface EngagementBreakdownModalProps {
  post: IlmWallPost | null;
  onClose: () => void;
  selfProfile?: {
    userId: string;
    displayName: string;
    regionLabel: string;
    avatarId: AvatarEmblemId;
    rankTier: RankTierNumber;
    rankTitleMl: string;
  };
  onInspectPeer?: (peer: CommunityPeerProfile) => void;
}

type ReactionFilterTab = 'all' | WallReactionEmoji;

/**
 * "ആരൊക്കെ ഇട്ടു" Engagement Breakdown Modal
 * - Displays every reaction grouped cleanly by emoji (👍 🌟 🤲 👏 ✨).
 * - Preserves feed privacy by omitting learner district on breakdown rows
 *   (district remains visible inside full Profile view when tapped).
 * - Integrates with centralized ModalHistoryStackProvider (Android Back + Escape + Scroll Lock).
 */
export const EngagementBreakdownModal: React.FC<EngagementBreakdownModalProps> = ({
  post,
  onClose,
  selfProfile,
  onInspectPeer,
}) => {
  const isOpen = Boolean(post);
  useRegisterModal('engagement-breakdown', isOpen, onClose);

  const [activeFilter, setActiveFilter] = useState<ReactionFilterTab>('all');

  const allReactors = useMemo<PostReactorEntry[]>(() => {
    if (!post) return [];
    return generatePostReactors(post, selfProfile);
  }, [post, selfProfile]);

  const emojiCounts = useMemo(() => {
    const counts: Record<WallReactionEmoji, number> = {
      '👍': 0,
      '🌟': 0,
      '🤲': 0,
      '👏': 0,
      '✨': 0,
    };
    if (!post) return counts;
    for (const emoji of WALL_REACTION_EMOJIS) {
      counts[emoji] = post.reactions[emoji] || 0;
    }
    return counts;
  }, [post]);

  const totalReactions = useMemo(
    () => WALL_REACTION_EMOJIS.reduce((sum, e) => sum + (emojiCounts[e] || 0), 0),
    [emojiCounts]
  );

  const activeEmojis = useMemo(
    () => WALL_REACTION_EMOJIS.filter((e) => (emojiCounts[e] || 0) > 0),
    [emojiCounts]
  );

  const filteredReactors = useMemo(() => {
    if (activeFilter === 'all') return allReactors;
    return allReactors.filter((r) => r.emoji === activeFilter);
  }, [activeFilter, allReactors]);

  if (!post) return null;

  const handleClose = () => {
    sound.playClick();
    setActiveFilter('all');
    onClose();
  };

  const handleInspectReactor = (entry: PostReactorEntry) => {
    if (!onInspectPeer) return;
    sound.playClick();
    setActiveFilter('all');
    onClose();
    onInspectPeer(
      buildDeterministicPeerFromSummary({
        userId: entry.userId,
        displayName: entry.displayName,
        regionLabel: entry.regionLabel,
        avatarEmblemId: entry.avatarEmblemId,
      })
    );
  };

  return (
    <div
      className={`fixed inset-0 ${Z_CLASS.MODAL_BACKDROP} bg-slate-950/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4`}
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-label="ആരൊക്കെ പ്രതികരിച്ചു"
    >
      <div
        className={`relative ${Z_CLASS.MODAL_PANEL} w-full sm:max-w-lg max-h-[84dvh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile Sheet Grab Handle */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 bg-emerald-950">
          <span className="w-10 h-1.5 rounded-full bg-white/25" aria-hidden="true" />
        </div>

        {/* Modal Top Bar */}
        <div className="bg-emerald-950 text-white px-4 py-3 flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={handleClose}
            className="min-h-[44px] px-3 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>തിരികെ</span>
          </button>

          <div className="min-w-0 text-center flex-1">
            <h3 className="text-sm font-black truncate">ആരൊക്കെ ഇട്ടു</h3>
            <p className="text-[11px] font-bold text-emerald-200 tabular-nums">
              ആകെ {totalReactions} പ്രതികരണങ്ങൾ
            </p>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="അടയ്ക്കുക"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-white/10 hover:bg-white/20 inline-flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Post Context Strip */}
        <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <p className="text-xs font-black text-slate-900 dark:text-slate-100 truncate">
            {post.authorName}
          </p>
          <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 line-clamp-1 mt-0.5">
            {post.headlineMl}
          </p>
        </div>

        {/* Interactive Reaction Filter Tabs */}
        <div
          className="px-3 py-2 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 flex items-center gap-1.5 overflow-x-auto shrink-0"
          role="tablist"
          aria-label="പ്രതികരണ വിഭാഗങ്ങൾ"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeFilter === 'all'}
            onClick={() => {
              sound.playClick();
              setActiveFilter('all');
            }}
            className={`min-h-[40px] px-3 rounded-xl text-xs font-black inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
              activeFilter === 'all'
                ? 'bg-emerald-700 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-slate-700'
            }`}
          >
            <span>എല്ലാം</span>
            <span className="tabular-nums opacity-90">{totalReactions}</span>
          </button>

          {activeEmojis.map((emoji) => {
            const active = activeFilter === emoji;
            return (
              <button
                key={emoji}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  sound.playClick();
                  setActiveFilter(emoji);
                }}
                className={`min-h-[40px] px-3 rounded-xl text-xs font-black inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-emerald-700 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-slate-700'
                }`}
              >
                <span className="text-sm leading-none">{emoji}</span>
                <span className="tabular-nums">{emojiCounts[emoji]}</span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Reactors List */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
          {filteredReactors.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <Users className="w-7 h-7 text-slate-400 mx-auto" />
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                ഈ വിഭാഗത്തിൽ ഇതുവരെ പ്രതികരണങ്ങളില്ല.
              </p>
            </div>
          ) : (
            filteredReactors.map((entry) => {
              const clickable = Boolean(onInspectPeer);
              return (
                <button
                  key={`${entry.userId}_${entry.emoji}`}
                  type="button"
                  disabled={!clickable}
                  onClick={() => handleInspectReactor(entry)}
                  className={`w-full min-h-[58px] px-4 py-2.5 flex items-center justify-between gap-3 text-left transition-colors ${
                    clickable
                      ? 'hover:bg-emerald-50/70 dark:hover:bg-slate-800/80 cursor-pointer'
                      : 'cursor-default'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="relative shrink-0">
                      <ProfileAvatarBadge
                        avatarEmblemId={entry.avatarEmblemId}
                        displayName={entry.displayName}
                        rankTier={entry.rankTier}
                        size="sm"
                      />
                      <span
                        className="absolute -right-1 -bottom-1 w-5 h-5 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-[11px] leading-none shadow-2xs"
                        aria-hidden="true"
                      >
                        {entry.emoji}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-slate-100 truncate">
                        {entry.displayName}
                      </p>
                      <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                        <span>
                          {entry.rankTitleMl.startsWith('⭐')
                            ? entry.rankTitleMl
                            : `⭐ ${entry.rankTitleMl}`}
                        </span>
                        <span aria-hidden="true"> · </span>
                        <span>{formatSingleFeedTimestamp(entry.reactedAt)}</span>
                      </p>
                    </div>
                  </div>

                  {clickable && (
                    <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
