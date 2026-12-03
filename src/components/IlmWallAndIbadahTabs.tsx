import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  BarChart3,
  Check,
  Copy,
  Gift,
  HelpCircle,
  MessageCircle,
  Plus,
  RefreshCw,
  Repeat2,
  Send,
  Share2,
  SmilePlus,
  ThumbsUp,
  X,
} from 'lucide-react';
import {
  addWallPresetReply,
  computeAgeConsistentStats,
  generateAgeConsistentComments,
  generateInfiniteWallBatch,
  loadUserWallPosts,
  publishCommunityPollPost,
  publishGiftCelebrationToWall,
  publishPlayerWallPost,
  QUIZ_HELP_TOPICS,
  resharePostToMyWall,
  toggleWallReaction,
  voteOnWallPoll,
  WALL_PRESET_DUA_REPLIES,
  WALL_REACTION_EMOJIS,
  WALL_UPDATED_EVENT,
  type IlmWallPost,
  type IlmWallReply,
  type WallReactionEmoji,
} from '../utils/ilmAndIbadahStore';
import {
  buildDeterministicPeerFromSummary,
  type CommunityPeerProfile,
} from '../utils/communityPeersEngine';
import { type UnitProfile } from '../utils/gameStorage';
import { formatSingleFeedTimestamp } from '../utils/malayalamDate';
import { useRegisterModal } from '../utils/modalStack';
import { ProfileAvatarBadge, type AvatarEmblemId } from '../utils/profileAvatar';
import { type RankTierNumber } from '../utils/rankSystem';
import { copyTextToClipboard, getAppShareUrl, getWhatsAppShareHref } from '../utils/shareLink';
import { sound } from '../utils/sound';
import {
  DISTRICT_CHANNELS,
  getDistrictChannelInfo,
  loadSelectedDistrictChannelId,
  saveSelectedDistrictChannelId,
  type DistrictChannelId,
} from '../utils/studyCirclesStore';
import { Z_CLASS } from '../utils/zIndexScale';
import { EngagementBreakdownModal } from './EngagementBreakdownModal';
import { WhatsAppBrandSvg } from './WhatsAppBrandSvg';

const POLL_DRAFT_SESSION_KEY = 'skssf_draft_composer_v1';

/** Procedural Emerald & Gold Geometric SVG Achievement Card Banner (ZERO human photos) */
const GeometricAchievementBannerSvg: React.FC<{
  seed: string;
  headlineMl: string;
  metricBadge: string;
  kind: IlmWallPost['kind'];
  giftSenderName?: string;
  resharedFromName?: string;
}> = ({ seed, headlineMl, metricBadge, kind, giftSenderName, resharedFromName }) => {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const variant = (h >>> 0) % 3;
  const bgClass =
    kind === 'quiz_help'
      ? 'from-slate-900 via-emerald-950 to-teal-900 border-teal-400/50'
      : kind === 'poll'
      ? 'from-emerald-950 via-teal-900 to-slate-900 border-emerald-400/60'
      : kind === 'gift_celebration'
      ? 'from-amber-950 via-emerald-950 to-amber-900 border-amber-400/75'
      : kind === 'reshare'
      ? 'from-teal-950 via-slate-900 to-emerald-950 border-emerald-400/60'
      : variant === 0
      ? 'from-emerald-950 via-emerald-900 to-teal-950 border-amber-400/60'
      : variant === 1
      ? 'from-teal-950 via-emerald-900 to-slate-950 border-amber-300/60'
      : 'from-emerald-950 via-slate-900 to-emerald-900 border-amber-400/60';

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border bg-gradient-to-br ${bgClass} p-3.5 sm:p-4 text-white`}
    >
      {/* Pure Geometric Rub el Hizb + Octagon Background Pattern */}
      <svg
        viewBox="0 0 320 104"
        className="absolute inset-0 w-full h-full opacity-20 pointer-events-none"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <g stroke="#fbbf24" strokeWidth="1.2" fill="none">
          <rect x="242" y="14" width="52" height="52" rx="3" />
          <rect x="242" y="14" width="52" height="52" rx="3" transform="rotate(45 268 40)" />
          <circle cx="268" cy="40" r="16" strokeDasharray="3 3" />
          <polygon points="36,8 52,18 52,38 36,48 20,38 20,18" opacity="0.6" />
          <line x1="0" y1="88" x2="320" y2="88" strokeOpacity="0.45" />
        </g>
      </svg>

      {kind === 'gift_celebration' && (
        <div className="absolute right-3.5 top-3.5 w-11 h-11 rounded-2xl bg-amber-400/20 border border-amber-300/50 flex items-center justify-center animate-bounce">
          <Gift className="w-6 h-6 text-amber-300" />
        </div>
      )}

      <div className="relative z-10 space-y-1.5 pr-12">
        <span className="inline-block text-[10px] font-black tracking-wide text-amber-300">
          {metricBadge}
        </span>
        {resharedFromName && (
          <p className="text-[11px] font-bold text-emerald-200 flex items-center gap-1">
            <Repeat2 className="w-3.5 h-3.5 shrink-0" />
            <span>{resharedFromName} നേടിയ നേട്ടം</span>
          </p>
        )}
        {giftSenderName && (
          <p className="text-[11px] font-bold text-amber-200">
            സ്നേഹോപഹാരം നൽകിയത്: {giftSenderName}
          </p>
        )}
        <p className="text-xs sm:text-sm font-black leading-snug text-white">
          {headlineMl}
        </p>
      </div>
    </div>
  );
};

// ==================== PHOTO-FREE NEVER-ENDING FACEBOOK-STYLE ILM WALL ====================

export interface IlmWallTabProps {
  userId: string;
  displayName: string;
  regionLabel: string;
  avatarId: AvatarEmblemId;
  rankTier: RankTierNumber;
  rankTitleMl: string;
  xp: number;
  completedLessonsCount: number;
  badgesCount?: number;
  goldBalance?: number;
  diamondsBalance?: number;
  hasPlayerNameSet?: boolean;
  hasPlayerPlaceSet?: boolean;
  onUpdateProfile?: (patch: Partial<UnitProfile>) => void;
  onStatusMessage: (msg: { ok: boolean; text: string }) => void;
  onInspectPeer?: (peer: CommunityPeerProfile) => void;
}

export const IlmCommunityWallTab: React.FC<IlmWallTabProps> = ({
  userId,
  displayName,
  regionLabel,
  avatarId,
  rankTier,
  rankTitleMl,
  xp,
  completedLessonsCount,
  badgesCount = 0,
  goldBalance = 0,
  diamondsBalance = 0,
  hasPlayerNameSet = true,
  hasPlayerPlaceSet = true,
  onUpdateProfile,
  onStatusMessage,
  onInspectPeer,
}) => {
  const [selectedChannelId, setSelectedChannelId] = useState<DistrictChannelId>(() =>
    loadSelectedDistrictChannelId(regionLabel)
  );
  const [channelPickerOpen, setChannelPickerOpen] = useState(false);
  const selectedChannel = getDistrictChannelInfo(selectedChannelId);

  const [userPosts, setUserPosts] = useState<IlmWallPost[]>(() => loadUserWallPosts());
  const [feedSeedOffset, setFeedSeedOffset] = useState(0);
  const [feedPosts, setFeedPosts] = useState<IlmWallPost[]>(() =>
    generateInfiniteWallBatch(0, 9, 0, getDistrictChannelInfo(loadSelectedDistrictChannelId(regionLabel)).nameMl)
  );
  const [loadedPages, setLoadedPages] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);

  // Composer Modal (+ പോസ്റ്റ് ചെയ്യാം: milestones | quiz | poll)
  const [composerOpen, setComposerOpen] = useState(false);
  const [composerMode, setComposerMode] = useState<'main' | 'quiz' | 'poll'>('main');
  const [photoNoticeExpanded, setPhotoNoticeExpanded] = useState(false);

  // Interactive Poll Creator Draft (ephemeral in sessionStorage)
  const [pollQuestion, setPollQuestion] = useState<string>(() => {
    try {
      const saved = sessionStorage.getItem(POLL_DRAFT_SESSION_KEY);
      if (saved) return (JSON.parse(saved) as { q?: string }).q || '';
    } catch {
      // ignore
    }
    return '';
  });
  const [pollOptionsDraft, setPollOptionsDraft] = useState<string[]>(() => {
    try {
      const saved = sessionStorage.getItem(POLL_DRAFT_SESSION_KEY);
      if (saved) {
        const opts = (JSON.parse(saved) as { opts?: string[] }).opts;
        if (Array.isArray(opts) && opts.length >= 2) return opts.slice(0, 4);
      }
    } catch {
      // ignore
    }
    return ['', ''];
  });
  const [pollError, setPollError] = useState<string | null>(null);

  // Press-and-hold / accessible tap 5-Reaction Picker
  const [reactionPickerPostId, setReactionPickerPostId] = useState<string | null>(null);
  const longPressTimerRef = useRef<number | null>(null);

  // "ആരൊക്കെ ഇട്ടു" Engagement Breakdown Modal
  const [breakdownPost, setBreakdownPost] = useState<IlmWallPost | null>(null);

  // Facebook-Style Infinite Scroll Comments Drawer
  const [commentsPost, setCommentsPost] = useState<IlmWallPost | null>(null);
  const [commentsPage, setCommentsPage] = useState(0);
  const [commentsList, setCommentsList] = useState<IlmWallReply[]>([]);
  const [commentsTotal, setCommentsTotal] = useState(0);
  const [commentsHasMore, setCommentsHasMore] = useState(false);
  const [commentVersion, setCommentVersion] = useState(0);

  // Inline Name & Place prompt before commenting if incomplete
  const [pendingReplyText, setPendingReplyText] = useState<string | null>(null);
  const [inlineNameInput, setInlineNameInput] = useState('');
  const [inlinePlaceInput, setInlinePlaceInput] = useState('');

  // 2-Option Share Sheet
  const [sharePost, setSharePost] = useState<IlmWallPost | null>(null);
  const [copiedExternal, setCopiedExternal] = useState(false);

  useRegisterModal('feed-composer', composerOpen, () => {
    setComposerOpen(false);
    setComposerMode('main');
  });
  useRegisterModal('feed-comments', Boolean(commentsPost), () => setCommentsPost(null));
  useRegisterModal('feed-share', Boolean(sharePost), () => setSharePost(null));

  // Persist unsent poll draft strictly in sessionStorage
  useEffect(() => {
    try {
      if (pollQuestion.trim() || pollOptionsDraft.some((o) => o.trim())) {
        sessionStorage.setItem(
          POLL_DRAFT_SESSION_KEY,
          JSON.stringify({ q: pollQuestion, opts: pollOptionsDraft })
        );
      } else {
        sessionStorage.removeItem(POLL_DRAFT_SESSION_KEY);
      }
    } catch {
      // ignore
    }
  }, [pollQuestion, pollOptionsDraft]);

  // Infinite scroll sentinel ref
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  // Sync user posts whenever another screen (LessonCheckQuiz / NotificationsDrawer) publishes to the wall
  useEffect(() => {
    const onWallUpdated = () => {
      setUserPosts(loadUserWallPosts());
    };
    window.addEventListener(WALL_UPDATED_EVENT, onWallUpdated);
    return () => window.removeEventListener(WALL_UPDATED_EVENT, onWallUpdated);
  }, []);

  // Load more batches infinitely via IntersectionObserver
  const appendNextBatch = useCallback(() => {
    if (loadingMore) return;
    setLoadingMore(true);
    window.setTimeout(() => {
      setLoadedPages((prevPage) => {
        const nextBatch = generateInfiniteWallBatch(
          prevPage,
          9,
          feedSeedOffset,
          selectedChannel.nameMl
        );
        setFeedPosts((prev) => {
          const seen = new Set(prev.map((p) => p.id));
          const unique = nextBatch.filter((p) => !seen.has(p.id));
          return [...prev, ...unique];
        });
        return prevPage + 1;
      });
      setLoadingMore(false);
    }, 180);
  }, [feedSeedOffset, loadingMore, selectedChannel.nameMl]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          appendNextBatch();
        }
      },
      { rootMargin: '280px 0px' }
    );
    obs.observe(node);
    return () => obs.disconnect();
  }, [appendNextBatch]);

  const handleSwitchDistrictChannel = (id: DistrictChannelId) => {
    sound.unlockAudio();
    sound.playClick();
    const info = getDistrictChannelInfo(id);
    setSelectedChannelId(id);
    saveSelectedDistrictChannelId(id);
    setChannelPickerOpen(false);
    setLoadedPages(1);
    setFeedPosts(generateInfiniteWallBatch(0, 9, feedSeedOffset, info.nameMl));
    onStatusMessage({ ok: true, text: `${info.nameMl} ചാനലിലേക്ക് മാറി.` });
  };

  // Refresh feed with fresh batch while keeping user's own posts pinned on top
  const handleRefreshFeed = () => {
    sound.unlockAudio();
    sound.playClick();
    const nextSeed = feedSeedOffset + 1;
    setFeedSeedOffset(nextSeed);
    setLoadedPages(1);
    setUserPosts(loadUserWallPosts());
    setFeedPosts(generateInfiniteWallBatch(0, 9, nextSeed, selectedChannel.nameMl));
    onStatusMessage({ ok: true, text: 'പുതിയ പോസ്റ്റുകൾ ലോഡ് ചെയ്തു.' });
  };

  // Combined pinned user posts + never-ending community feed
  const allPosts = useMemo(() => {
    const userIds = new Set(userPosts.map((p) => p.id));
    return [...userPosts, ...feedPosts.filter((p) => !userIds.has(p.id))];
  }, [userPosts, feedPosts]);

  // Populate Comments Drawer when opened or paginated
  useEffect(() => {
    if (!commentsPost) return;
    const res = generateAgeConsistentComments(commentsPost, 0, (commentsPage + 1) * 12);
    setCommentsList(res.comments);
    setCommentsTotal(res.totalCount);
    setCommentsHasMore(res.hasMore);
  }, [commentsPost, commentsPage, commentVersion]);

  const applyLocalReactionState = (postId: string, emoji: WallReactionEmoji) => {
    sound.unlockAudio();
    sound.playClick();
    const overlay = toggleWallReaction(postId, emoji);
    const updateArr = (arr: IlmWallPost[]) =>
      arr.map((p) => {
        if (p.id !== postId) return p;
        const prevMine = p.myReactions;
        const nextMy = overlay.myReactions[postId] || [];
        const updatedReactions = { ...p.reactions };
        // Decrement any removed reaction and increment newly added reaction (strict single reaction, zero spam)
        prevMine.forEach((oldE) => {
          if (!nextMy.includes(oldE)) {
            updatedReactions[oldE] = Math.max(0, (updatedReactions[oldE] || 0) - 1);
          }
        });
        nextMy.forEach((newE) => {
          if (!prevMine.includes(newE)) {
            updatedReactions[newE] = (updatedReactions[newE] || 0) + 1;
          }
        });
        return {
          ...p,
          myReactions: nextMy,
          reactions: updatedReactions,
        };
      });
    setUserPosts((prev) => updateArr(prev));
    setFeedPosts((prev) => updateArr(prev));
    setReactionPickerPostId(null);
  };

  const handleLikeButtonTap = (post: IlmWallPost) => {
    // Single tap toggles 👍 Like cleanly
    applyLocalReactionState(post.id, '👍');
  };

  const handleLikePressStart = (postId: string) => {
    if (longPressTimerRef.current) window.clearTimeout(longPressTimerRef.current);
    longPressTimerRef.current = window.setTimeout(() => {
      sound.playPop();
      setReactionPickerPostId(postId);
    }, 340);
  };

  const handleLikePressEnd = () => {
    if (longPressTimerRef.current) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const openCommentsDrawer = (post: IlmWallPost) => {
    sound.unlockAudio();
    sound.playClick();
    setCommentsPost(post);
    setCommentsPage(0);
    setPendingReplyText(null);
    setInlineNameInput(hasPlayerNameSet ? displayName : '');
    setInlinePlaceInput(hasPlayerPlaceSet ? regionLabel : '');
  };

  const commitPresetReply = (replyText: string, overrideName?: string, overridePlace?: string) => {
    if (!commentsPost) return;
    sound.unlockAudio();
    sound.playPop();
    const finalName = (overrideName || displayName || 'പഠിതാവ്').trim();
    const finalPlace = (overridePlace || regionLabel || 'കേരളം').trim();
    const newReply = addWallPresetReply(
      commentsPost.id,
      finalName,
      avatarId,
      replyText,
      userId,
      finalPlace
    );
    setCommentsList((prev) => [newReply, ...prev]);
    setCommentsTotal((c) => c + 1);
    setCommentVersion((v) => v + 1);
    setPendingReplyText(null);
    onStatusMessage({ ok: true, text: 'നിങ്ങളുടെ ദുആ മറുപടി ചേർത്തു.' });
  };

  const handleTapPresetReply = (replyText: string) => {
    const needsProfileInfo = !hasPlayerNameSet || !hasPlayerPlaceSet;
    if (needsProfileInfo && onUpdateProfile) {
      sound.playClick();
      setPendingReplyText(replyText);
      return;
    }
    commitPresetReply(replyText);
  };

  const handleSaveInlineProfileAndReply = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = inlineNameInput.trim();
    const cleanPlace = inlinePlaceInput.trim();
    if (!cleanName || !cleanPlace) {
      sound.playError();
      return;
    }
    onUpdateProfile?.({ playerName: cleanName, district: cleanPlace });
    if (pendingReplyText) {
      commitPresetReply(pendingReplyText, cleanName, cleanPlace);
    }
  };

  // ==================== GATED MILESTONE COMPOSER (+ പോസ്റ്റ് ചെയ്യാം) ====================
  const earnedComposerOptions = useMemo(() => {
    const items: Array<{
      id: string;
      titleMl: string;
      subtitleMl: string;
      unlocked: boolean;
      lockReasonMl: string;
      publish: () => void;
    }> = [
      {
        id: 'intro_first',
        titleMl: 'ആദ്യ പരിചയപ്പെടുത്തൽ പോസ്റ്റ്',
        subtitleMl: 'ഞാൻ ഇതിൽ പുതിയതായി പഠനം തുടങ്ങി',
        unlocked: true,
        lockReasonMl: '',
        publish: () => {
          publishPlayerWallPost({
            kind: 'intro',
            userId,
            displayName,
            regionLabel,
            avatarId,
            rankTier,
            rankTitleMl,
            headlineMl: 'ഞാൻ ഇതിൽ പുതിയതായി പഠനം തുടങ്ങി',
            sublineMl: 'സമസ്തയുടെയും SKSSF-ന്റെയും വിജ്ഞാന യാത്രയിൽ എല്ലാവരുടെയും ദുആ പ്രതീക്ഷിക്കുന്നു.',
            metricBadge: 'പുതിയ പഠിതാവ്',
          });
        },
      },
      {
        id: 'earned_badge',
        titleMl: 'നേടിയ ബാഡ്ജ് പങ്കുവെക്കാം',
        subtitleMl:
          badgesCount > 0 || completedLessonsCount >= 5
            ? `${Math.max(1, badgesCount)} ഔദ്യോഗിക ബാഡ്ജ് · ${completedLessonsCount}/62 പാഠങ്ങൾ`
            : 'പാഠം 5 പൂർത്തിയാക്കി ആദ്യ ബാഡ്ജ് നേടുക',
        unlocked: badgesCount > 0 || completedLessonsCount >= 5,
        lockReasonMl: 'ആദ്യ ബാഡ്ജ് നേടിയ ശേഷം തുറക്കും',
        publish: () => {
          publishPlayerWallPost({
            kind: 'achievement',
            userId,
            displayName,
            regionLabel,
            avatarId,
            rankTier,
            rankTitleMl,
            headlineMl: `${Math.max(1, badgesCount)} ഔദ്യോഗിക ബാഡ്ജുകൾ സ്വന്തമാക്കി!`,
            sublineMl: `${rankTitleMl} റാങ്ക് · ${completedLessonsCount}/62 പാഠങ്ങൾ · ${xp} XP`,
            metricBadge: `${rankTitleMl} · ബാഡ്ജ്`,
          });
        },
      },
      {
        id: 'earned_cert',
        titleMl: 'ഫോട്ടോ-രഹിത സർട്ടിഫിക്കറ്റ് കാർഡ്',
        subtitleMl:
          completedLessonsCount >= 5
            ? `${completedLessonsCount} പാഠങ്ങളുടെ ഔദ്യോഗിക പഠന നേട്ടം`
            : 'പാഠം 5 പൂർത്തിയാക്കുമ്പോൾ തുറക്കും',
        unlocked: completedLessonsCount >= 5,
        lockReasonMl: 'പാഠം 5 പൂർത്തിയാക്കിയ ശേഷം തുറക്കും',
        publish: () => {
          publishPlayerWallPost({
            kind: 'achievement',
            userId,
            displayName,
            regionLabel,
            avatarId,
            rankTier,
            rankTitleMl,
            headlineMl: `${completedLessonsCount}/62 പാഠങ്ങൾ പൂർത്തിയാക്കി ഫോട്ടോ-രഹിത സർട്ടിഫിക്കറ്റ് നേടി!`,
            sublineMl: `${rankTitleMl} · ${xp} XP — അല്ലാഹു ഇൽമിൽ ബറകത്ത് നൽകട്ടെ.`,
            metricBadge: 'ഔദ്യോഗിക സർട്ടിഫിക്കറ്റ്',
          });
        },
      },
      {
        id: 'gold_diamond_milestone',
        titleMl: 'സ്വർണ്ണ / ഡയമണ്ട് നേട്ടം',
        subtitleMl:
          goldBalance >= 100 || diamondsBalance >= 1
            ? `${goldBalance} സ്വർണ്ണം · ${diamondsBalance} ഡയമണ്ട്`
            : '100 സ്വർണ്ണം അല്ലെങ്കിൽ 1 ഡയമണ്ട് നേടുക',
        unlocked: goldBalance >= 100 || diamondsBalance >= 1,
        lockReasonMl: '100 സ്വർണ്ണം / 1 ഡയമണ്ട് നേടിയ ശേഷം തുറക്കും',
        publish: () => {
          const milestoneText =
            diamondsBalance >= 1
              ? `${diamondsBalance} ഡയമണ്ടും ${goldBalance} സ്വർണ്ണവും നേടി!`
              : `${goldBalance} സ്വർണ്ണ നാണയങ്ങൾ ശേഖരിച്ചു!`;
          publishPlayerWallPost({
            kind: 'achievement',
            userId,
            displayName,
            regionLabel,
            avatarId,
            rankTier,
            rankTitleMl,
            headlineMl: milestoneText,
            sublineMl: `വൈജ്ഞാനിക ക്വിസുകളിലൂടെയും പഠനത്തിലൂടെയും നേടിയ വിജയം.`,
            metricBadge: diamondsBalance >= 1 ? `${diamondsBalance} ഡയമണ്ട്` : `${goldBalance} സ്വർണ്ണം`,
          });
        },
      },
      {
        id: 'gift_celebration',
        titleMl: 'സമ്മാന സന്തോഷ കാർഡ്',
        subtitleMl: 'ലഭിച്ചതോ നൽകിയതോ ആയ സ്നേഹോപഹാരം ആഘോഷിക്കാം',
        unlocked: completedLessonsCount >= 1 || goldBalance >= 20,
        lockReasonMl: 'ആദ്യ പാഠം പൂർത്തിയാക്കിയ ശേഷം തുറക്കും',
        publish: () => {
          publishGiftCelebrationToWall({
            userId,
            displayName,
            regionLabel,
            avatarId,
            rankTier,
            rankTitleMl,
            senderName: 'സൗഹൃദ കൂട്ടായ്മ',
            giftLabelMl: 'സ്നേഹോപഹാര നാണയങ്ങൾ',
          });
        },
      },
    ];
    return items;
  }, [
    avatarId,
    badgesCount,
    completedLessonsCount,
    diamondsBalance,
    displayName,
    goldBalance,
    rankTier,
    rankTitleMl,
    regionLabel,
    userId,
    xp,
  ]);

  const handlePublishQuizTopic = (topic: (typeof QUIZ_HELP_TOPICS)[number]) => {
    sound.unlockAudio();
    sound.playPop();
    publishPlayerWallPost({
      kind: 'quiz_help',
      userId,
      displayName,
      regionLabel,
      avatarId,
      rankTier,
      rankTitleMl,
      headlineMl: topic.questionHintMl,
      sublineMl: `${topic.titleMl} — ശരിയായ ഉത്തരം കമന്റിൽ പറയാമോ?`,
      metricBadge: 'ക്വിസ് സഹായം',
      quizOptions: topic.options,
    });
    setUserPosts(loadUserWallPosts());
    setComposerMode('main');
    setComposerOpen(false);
    onStatusMessage({ ok: true, text: 'ക്വിസ് ചോദ്യം കമ്മ്യൂണിറ്റി ഫീഡിൽ പങ്കുവെച്ചു.' });
  };

  const handlePublishPoll = (e: React.FormEvent) => {
    e.preventDefault();
    setPollError(null);
    sound.unlockAudio();
    const res = publishCommunityPollPost({
      userId,
      displayName,
      regionLabel,
      avatarId,
      rankTier,
      rankTitleMl,
      questionMl: pollQuestion,
      optionsMl: pollOptionsDraft,
    });
    if (!res.ok) {
      sound.playError();
      setPollError(res.errorMl || 'വോട്ടെടുപ്പ് പോസ്റ്റ് ചെയ്യാൻ കഴിഞ്ഞില്ല.');
      return;
    }
    sound.playUnlock();
    setPollQuestion('');
    setPollOptionsDraft(['', '']);
    try {
      sessionStorage.removeItem(POLL_DRAFT_SESSION_KEY);
    } catch {
      // ignore
    }
    setUserPosts(loadUserWallPosts());
    setComposerMode('main');
    setComposerOpen(false);
    onStatusMessage({ ok: true, text: '📊 പുതിയ വോട്ടെടുപ്പ് കമ്മ്യൂണിറ്റി ഫീഡിൽ പങ്കുവെച്ചു!' });
  };

  const handleVoteOnPoll = (postId: string, optionId: string) => {
    sound.unlockAudio();
    sound.playPop();
    voteOnWallPoll(postId, optionId);
    const updatePollList = (arr: IlmWallPost[]) =>
      arr.map((p) => {
        if (p.id !== postId || !p.pollOptions) return p;
        const prevVote = p.myPollVoteOptionId;
        if (prevVote === optionId) return p;
        return {
          ...p,
          myPollVoteOptionId: optionId,
          pollOptions: p.pollOptions.map((opt) => {
            if (opt.id === optionId) return { ...opt, votes: opt.votes + 1 };
            if (prevVote && opt.id === prevVote) return { ...opt, votes: Math.max(0, opt.votes - 1) };
            return opt;
          }),
        };
      });
    setUserPosts((prev) => updatePollList(prev));
    setFeedPosts((prev) => updatePollList(prev));
    onStatusMessage({ ok: true, text: 'നിങ്ങളുടെ വോട്ട് രേഖപ്പെടുത്തി!' });
  };

  const handleReshareToMyPage = (source: IlmWallPost) => {
    sound.unlockAudio();
    sound.playUnlock();
    resharePostToMyWall({
      userId,
      displayName,
      regionLabel,
      avatarId,
      rankTier,
      rankTitleMl,
      sourcePost: source,
    });
    setUserPosts(loadUserWallPosts());
    setSharePost(null);
    onStatusMessage({ ok: true, text: `${source.authorName} നേടിയ നേട്ടം എന്റെ പേജിലേക്ക് പങ്കുവെച്ചു.` });
  };

  const handleExternalShare = async (source: IlmWallPost) => {
    sound.unlockAudio();
    sound.playClick();
    const shareText = `SKSSF ഗൈഡ് ഗെയിം — ${source.authorName}: "${source.headlineMl}" (${source.metricBadge})`;
    const shareUrl = getAppShareUrl();
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'SKSSF ഗൈഡ് ഗെയിം',
          text: shareText,
          url: shareUrl,
        });
        setSharePost(null);
        return;
      } catch {
        // User cancelled or unsupported — fall through to copy
      }
    }
    const ok = await copyTextToClipboard(`${shareText}\n${shareUrl}`);
    if (ok) {
      setCopiedExternal(true);
      window.setTimeout(() => setCopiedExternal(false), 2000);
      onStatusMessage({ ok: true, text: 'ഷെയർ സന്ദേശം കോപ്പി ചെയ്തു.' });
    }
  };

  return (
    <div className="space-y-3.5">
      {/* 15 Regional District Channels Ribbon (ജില്ലാ മേഖല മാറ്റുക) */}
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-bold text-emerald-700">ജില്ലാ മേഖല</p>
            <p className="text-sm font-black text-emerald-950 truncate">{selectedChannel.nameMl}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setChannelPickerOpen((v) => !v);
            }}
            className="min-h-[38px] px-3 rounded-xl bg-white hover:bg-emerald-100 border border-emerald-300 text-emerald-950 text-xs font-black cursor-pointer shrink-0"
          >
            ജില്ലാ മേഖല മാറ്റുക
          </button>
        </div>

        {channelPickerOpen && (
          <div className="pt-2 border-t border-emerald-200/70 grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {DISTRICT_CHANNELS.map((ch) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => handleSwitchDistrictChannel(ch.id)}
                className={`min-h-[36px] px-2.5 rounded-xl text-xs font-bold text-left truncate cursor-pointer transition-colors ${
                  ch.id === selectedChannelId
                    ? 'bg-emerald-700 text-white font-black'
                    : 'bg-white hover:bg-emerald-100 text-slate-800 border border-slate-200'
                }`}
              >
                {ch.nameMl}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Top Feed Header Bar: + പോസ്റ്റ് ചെയ്യാം + 📊 വോട്ടെടുപ്പ് + പുതിയ പോസ്റ്റുകൾ */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-1 sm:flex-none">
          <button
            type="button"
            onClick={() => {
              sound.unlockAudio();
              sound.playClick();
              setComposerMode('main');
              setComposerOpen(true);
            }}
            className="flex-1 sm:flex-none min-h-[44px] px-4 py-2 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-black inline-flex items-center justify-center gap-1.5 shadow-xs cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>പോസ്റ്റ് ചെയ്യാം</span>
          </button>

          <button
            type="button"
            onClick={() => {
              sound.unlockAudio();
              sound.playClick();
              setPollError(null);
              setComposerMode('poll');
              setComposerOpen(true);
            }}
            className="min-h-[44px] px-3.5 py-2 rounded-2xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-950 text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <BarChart3 className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>വോട്ടെടുപ്പ്</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleRefreshFeed}
            className="min-h-[44px] px-3.5 py-2 rounded-2xl border border-slate-200 bg-slate-50 hover:bg-emerald-50 text-slate-800 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
            <span>പുതിയവ</span>
          </button>

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setPhotoNoticeExpanded((v) => !v);
            }}
            aria-label="ഫോട്ടോ-രഹിത സുരക്ഷാ വിവരം"
            className="min-h-[44px] w-11 rounded-2xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 inline-flex items-center justify-center cursor-pointer"
          >
            <BadgeCheck className="w-4 h-4 shrink-0" />
          </button>
        </div>
      </div>

      {photoNoticeExpanded && (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-[11px] font-semibold text-emerald-950 leading-relaxed">
          ഫോട്ടോ-രഹിത സുരക്ഷിത കമ്മ്യൂണിറ്റി ഫീഡ്: ഉപയോക്താക്കളുടെ സ്വകാര്യത സംരക്ഷിക്കുന്നതിനായി ഫീഡ് പോസ്റ്റുകളിൽ വ്യക്തിഗത ഫോട്ടോകളും ജില്ലാ വിവരങ്ങളും പ്രദർശിപ്പിക്കില്ല.
        </p>
      )}

      {/* ==================== NEVER-ENDING FACEBOOK-STYLE FEED CARDS ==================== */}
      <div className="space-y-3.5">
        {allPosts.map((post) => {
          const totalReactions = WALL_REACTION_EMOJIS.reduce(
            (sum, e) => sum + (post.reactions[e] || 0),
            0
          );
          const ageStats = computeAgeConsistentStats(post.id, post.createdAt, post.isUserPost);
          const totalComments =
            ageStats.commentCount +
            (post.replies?.length || 0);
          const myLiked = post.myReactions.length > 0;
          const myPrimaryEmoji = post.myReactions[0] || null;
          const topActiveEmojis = WALL_REACTION_EMOJIS.filter((e) => (post.reactions[e] || 0) > 0).slice(0, 3);
          const pickerOpen = reactionPickerPostId === post.id;

          return (
            <article
              key={post.id}
              className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 space-y-3 shadow-2xs relative"
            >
              {/* Author Row (Tap opens full-screen profile) */}
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    onInspectPeer?.(
                      buildDeterministicPeerFromSummary({
                        userId: post.authorUserId,
                        displayName: post.authorName,
                        regionLabel: post.authorRegion,
                        avatarEmblemId: post.authorAvatarId,
                      })
                    );
                  }}
                  className="flex-1 flex items-center gap-2.5 text-left cursor-pointer group min-w-0"
                >
                  <ProfileAvatarBadge
                    avatarEmblemId={post.authorAvatarId}
                    displayName={post.authorName}
                    rankTier={post.authorRankTier}
                    size="sm"
                  />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs sm:text-sm font-black text-slate-900 group-hover:text-emerald-700 truncate">
                        {post.authorName}
                      </p>
                      {/* Feed Privacy: District intentionally omitted on feed cards (shown only in Profile) */}
                      <p className="text-[11px] font-semibold text-slate-500 truncate">
                        <span>{post.authorRankTitleMl}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{formatSingleFeedTimestamp(post.createdAt)}</span>
                      </p>
                    </div>
                  </button>
                {post.isUserPost && (
                  <span className="text-[11px] font-black text-emerald-800 shrink-0">
                    എന്റെ പോസ്റ്റ്
                  </span>
                )}
              </div>

              {/* Photo-Free Geometric Achievement / Poll / Gift / Reshare Banner */}
              <GeometricAchievementBannerSvg
                seed={post.geometricSeed}
                headlineMl={post.headlineMl}
                metricBadge={post.metricBadge}
                kind={post.kind}
                giftSenderName={post.giftSenderName}
                resharedFromName={post.resharedFromName}
              />

              {/* Interactive Poll Options (📊 വോട്ടെടുപ്പ്) */}
              {post.kind === 'poll' && post.pollOptions && post.pollOptions.length >= 2 && (() => {
                const totalVotes = post.pollOptions.reduce((sum, o) => sum + o.votes, 0);
                const hasVoted = Boolean(post.myPollVoteOptionId);
                return (
                  <div className="space-y-2" role="group" aria-label="വോട്ടെടുപ്പ് ഓപ്ഷനുകൾ">
                    {post.pollOptions.map((opt) => {
                      const isMine = post.myPollVoteOptionId === opt.id;
                      const pct = totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={isMine}
                          onClick={() => handleVoteOnPoll(post.id, opt.id)}
                          className={`relative w-full min-h-[44px] overflow-hidden rounded-xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                            isMine
                              ? 'border-emerald-600 bg-emerald-50/70'
                              : 'border-slate-200 bg-slate-50 hover:border-emerald-300 hover:bg-emerald-50/40'
                          }`}
                        >
                          {hasVoted && (
                            <span
                              aria-hidden="true"
                              className={`absolute inset-y-0 left-0 transition-all duration-300 ${
                                isMine ? 'bg-emerald-500/20' : 'bg-slate-200/70'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          )}
                          <span className="relative z-10 flex items-center justify-between gap-2 text-xs font-bold text-slate-900">
                            <span className="flex items-center gap-2 min-w-0">
                              <span
                                className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                                  isMine
                                    ? 'border-emerald-700 bg-emerald-700 text-white'
                                    : 'border-slate-400 bg-white'
                                }`}
                              >
                                {isMine && <Check className="w-2.5 h-2.5" />}
                              </span>
                              <span className="leading-snug break-words">{opt.textMl}</span>
                            </span>
                            {hasVoted && (
                              <span className="text-[11px] font-black text-emerald-900 tabular-nums shrink-0">
                                {pct}% ({opt.votes})
                              </span>
                            )}
                          </span>
                        </button>
                      );
                    })}
                    <p className="text-[11px] font-semibold text-slate-500 tabular-nums">
                      ആകെ {totalVotes} വോട്ടുകൾ{hasVoted ? ' · നിങ്ങളുടെ വോട്ട് രേഖപ്പെടുത്തി' : ' · വോട്ട് ചെയ്യാൻ ഒരു ഓപ്ഷൻ തൊടുക'}
                    </p>
                  </div>
                );
              })()}

              {/* Optional 4 Quiz Options when kind === 'quiz_help' */}
              {post.kind === 'quiz_help' && post.quizOptions && post.quizOptions.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {post.quizOptions.slice(0, 4).map((opt, idx) => (
                    <button
                      key={`${post.id}_opt_${idx}`}
                      type="button"
                      onClick={() => openCommentsDrawer(post)}
                      className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300 px-3 py-2 text-left text-xs font-bold text-slate-800 flex items-center gap-2 cursor-pointer transition-colors"
                    >
                      <span className="w-5 h-5 rounded-lg bg-emerald-700 text-white text-[10px] font-black inline-flex items-center justify-center shrink-0">
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span className="min-w-0 flex-1 leading-snug">{opt}</span>
                    </button>
                  ))}
                </div>
              )}

              <p className="text-xs font-semibold text-slate-700 leading-relaxed">
                {post.sublineMl}
              </p>

              {/* Clickable "ആരൊക്കെ ഇട്ടു" Reaction Summary + Comments Count */}
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-600 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    sound.unlockAudio();
                    sound.playClick();
                    setBreakdownPost(post);
                  }}
                  aria-label={`${totalReactions} പ്രതികരണങ്ങൾ — ആരൊക്കെ ഇട്ടു എന്ന് കാണുക`}
                  className="min-h-[36px] -ml-1.5 px-1.5 rounded-lg hover:bg-emerald-50 hover:text-emerald-900 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  {topActiveEmojis.length > 0 && (
                    <span className="inline-flex items-center -space-x-0.5 text-xs">
                      {topActiveEmojis.map((em) => (
                        <span key={em}>{em}</span>
                      ))}
                    </span>
                  )}
                  <span className="tabular-nums underline-offset-2 hover:underline">
                    {totalReactions} പ്രതികരണങ്ങൾ
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => openCommentsDrawer(post)}
                  className="min-h-[36px] px-1.5 rounded-lg hover:bg-slate-100 hover:underline cursor-pointer tabular-nums"
                >
                  {totalComments} കമന്റുകൾ
                </button>
              </div>

              {/* Press-and-Hold / Accessible Tap 5-Reaction Floating Picker (ZERO Heart Emojis) */}
              {pickerOpen && (
                <div
                  role="menu"
                  aria-label="പ്രതികരണം തിരഞ്ഞെടുക്കുക"
                  className="absolute left-3 bottom-14 z-30 flex items-center gap-1 rounded-2xl border border-emerald-300 bg-white px-2.5 py-1.5 shadow-lg"
                >
                  {WALL_REACTION_EMOJIS.map((emoji) => {
                    const active = post.myReactions.includes(emoji);
                    return (
                      <button
                        key={emoji}
                        type="button"
                        role="menuitem"
                        onClick={() => applyLocalReactionState(post.id, emoji)}
                        className={`w-11 h-11 rounded-xl text-lg flex items-center justify-center cursor-pointer transition-transform hover:scale-125 ${
                          active ? 'bg-emerald-100 ring-2 ring-emerald-400' : 'hover:bg-amber-50'
                        }`}
                      >
                        {emoji}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => setReactionPickerPostId(null)}
                    aria-label="അടയ്ക്കുക"
                    className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 inline-flex items-center justify-center cursor-pointer ml-0.5"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Clean Footer: ലൈക്ക് (+ Accessible Reaction Trigger) | കമന്റ് | ഷെയർ */}
              <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-slate-100">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleLikeButtonTap(post)}
                    onMouseDown={() => handleLikePressStart(post.id)}
                    onMouseUp={handleLikePressEnd}
                    onMouseLeave={handleLikePressEnd}
                    onTouchStart={() => handleLikePressStart(post.id)}
                    onTouchEnd={handleLikePressEnd}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      setReactionPickerPostId(pickerOpen ? null : post.id);
                    }}
                    title="ലൈക്ക് ചെയ്യാൻ തൊടുക; 5 റിയാക്ഷനുകൾക്ക് അമർത്തിപ്പിടിക്കുക"
                    className={`flex-1 min-h-[44px] px-2 rounded-xl text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      myLiked
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {myPrimaryEmoji && myPrimaryEmoji !== '👍' ? (
                      <span className="text-sm leading-none">{myPrimaryEmoji}</span>
                    ) : (
                      <ThumbsUp className="w-4 h-4 shrink-0" />
                    )}
                    <span>ലൈക്ക്</span>
                  </button>
                  <button
                    type="button"
                    aria-haspopup="menu"
                    aria-expanded={pickerOpen}
                    aria-label="കൂടുതൽ പ്രതികരണങ്ങൾ"
                    onClick={() => {
                      sound.playClick();
                      setReactionPickerPostId(pickerOpen ? null : post.id);
                    }}
                    className="min-w-[36px] min-h-[44px] rounded-xl text-slate-500 hover:bg-slate-100 hover:text-emerald-800 inline-flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <SmilePlus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => openCommentsDrawer(post)}
                  className="min-h-[44px] px-2 rounded-xl text-xs font-black text-slate-700 hover:bg-slate-100 inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <span>കമന്റ്</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    sound.unlockAudio();
                    sound.playClick();
                    setSharePost(post);
                    setCopiedExternal(false);
                  }}
                  className="min-h-[44px] px-2 rounded-xl text-xs font-black text-slate-700 hover:bg-slate-100 inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Share2 className="w-4 h-4 shrink-0" />
                  <span>ഷെയർ</span>
                </button>
              </div>
            </article>
          );
        })}

        {/* Infinite Scroll Sentinel */}
        <div ref={sentinelRef} className="py-4 text-center">
          <button
            type="button"
            onClick={appendNextBatch}
            disabled={loadingMore}
            className="min-h-[40px] px-4 rounded-xl border border-slate-200 bg-slate-50 hover:bg-emerald-50 text-xs font-black text-slate-700 cursor-pointer disabled:opacity-60"
          >
            {loadingMore ? 'കൂടുതൽ പോസ്റ്റുകൾ ലോഡ് ചെയ്യുന്നു...' : 'കൂടുതൽ പോസ്റ്റുകൾ കാണുക'}
          </button>
        </div>
      </div>

      {/* ==================== + പോസ്റ്റ് ചെയ്യാം GATED COMPOSER & POLL MODAL ==================== */}
      {composerOpen && (
        <div
          className={`fixed inset-0 ${Z_CLASS.MODAL_BACKDROP} bg-slate-950/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4`}
          onClick={() => setComposerOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="പോസ്റ്റ് ചെയ്യാം"
        >
          <div
            className="w-full sm:max-w-lg max-h-[88dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white border-2 border-emerald-200 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 bg-emerald-950 text-white px-4 py-3.5 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  if (composerMode !== 'main') {
                    setComposerMode('main');
                  } else {
                    setComposerOpen(false);
                  }
                }}
                className="min-h-[40px] px-3 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-black inline-flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4 shrink-0" />
                <span>തിരികെ</span>
              </button>
              <h3 className="text-sm font-black truncate">
                {composerMode === 'quiz'
                  ? 'ക്വിസ് സംശയം ചോദിക്കാം'
                  : composerMode === 'poll'
                  ? '📊 വോട്ടെടുപ്പ് തുടങ്ങാം'
                  : 'കമ്മ്യൂണിറ്റി ഫീഡിൽ പോസ്റ്റ് ചെയ്യാം'}
              </h3>
              <span className="w-16" aria-hidden="true" />
            </div>

            <div className="p-4 space-y-3">
              {composerMode === 'main' ? (
                <>
                  <p className="text-xs font-semibold text-slate-600 leading-relaxed">
                    നിങ്ങൾ യഥാർത്ഥത്തിൽ നേടിയ ബാഡ്ജുകൾ, സർട്ടിഫിക്കറ്റുകൾ, നാണയ നേട്ടങ്ങൾ, അല്ലെങ്കിൽ വോട്ടെടുപ്പ് എന്നിവ ഇവിടെ പങ്കുവെക്കാം.
                  </p>

                  <div className="space-y-2">
                    {earnedComposerOptions.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={!opt.unlocked}
                        onClick={() => {
                          sound.unlockAudio();
                          sound.playUnlock();
                          opt.publish();
                          setUserPosts(loadUserWallPosts());
                          setComposerOpen(false);
                          onStatusMessage({ ok: true, text: 'നിങ്ങളുടെ പോസ്റ്റ് കമ്മ്യൂണിറ്റി ഫീഡിലും എന്റെ പേജിലും ചേർത്തു.' });
                        }}
                        className={`w-full rounded-2xl border p-3.5 text-left flex items-center justify-between gap-3 transition-colors ${
                          opt.unlocked
                            ? 'border-emerald-200 bg-white hover:bg-emerald-50 cursor-pointer'
                            : 'border-slate-200 bg-slate-50 opacity-60 cursor-not-allowed'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-black text-slate-900">{opt.titleMl}</p>
                          <p className="text-[11px] font-semibold text-slate-600 mt-0.5">
                            {opt.unlocked ? opt.subtitleMl : opt.lockReasonMl}
                          </p>
                        </div>
                        <span
                          className={`px-3 py-1.5 rounded-xl text-[11px] font-black shrink-0 ${
                            opt.unlocked
                              ? 'bg-emerald-700 text-white'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {opt.unlocked ? 'പോസ്റ്റ്' : 'ലോക്ക്'}
                        </span>
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setPollError(null);
                        setComposerMode('poll');
                      }}
                      className="w-full min-h-[44px] px-4 rounded-2xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-950 text-xs font-black inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <BarChart3 className="w-4 h-4 text-emerald-700 shrink-0" />
                      <span>📊 വോട്ടെടുപ്പ് തുടങ്ങാം</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setComposerMode('quiz');
                      }}
                      className="w-full min-h-[44px] px-4 rounded-2xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-950 text-xs font-black inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <HelpCircle className="w-4 h-4 shrink-0" />
                      <span>ക്വിസ് സംശയം ചോദിക്കാം</span>
                    </button>
                  </div>
                </>
              ) : composerMode === 'poll' ? (
                <form onSubmit={handlePublishPoll} className="space-y-3">
                  <div className="space-y-1">
                    <label
                      htmlFor="community-poll-question"
                      className="block text-xs font-black text-slate-800"
                    >
                      വോട്ടെടുപ്പ് ചോദ്യം
                    </label>
                    <input
                      id="community-poll-question"
                      type="text"
                      value={pollQuestion}
                      onChange={(e) => setPollQuestion(e.target.value)}
                      maxLength={120}
                      placeholder="ഉദാ: നിങ്ങൾക്ക് ഏറ്റവും ഇഷ്ടപ്പെട്ട പഠന സമയം ഏതാണ്?"
                      className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 bg-white text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-black text-slate-800">
                      വോട്ട് ഓപ്ഷനുകൾ (2 മുതൽ 4 വരെ)
                    </p>
                    {pollOptionsDraft.map((optVal, idx) => (
                      <div key={`poll_draft_${idx}`} className="flex items-center gap-2">
                        <label htmlFor={`poll-opt-${idx}`} className="sr-only">
                          ഓപ്ഷൻ {idx + 1}
                        </label>
                        <input
                          id={`poll-opt-${idx}`}
                          type="text"
                          value={optVal}
                          onChange={(e) => {
                            const next = [...pollOptionsDraft];
                            next[idx] = e.target.value;
                            setPollOptionsDraft(next);
                          }}
                          maxLength={56}
                          placeholder={`ഓപ്ഷൻ ${idx + 1}`}
                          className="flex-1 min-h-[44px] px-3.5 rounded-xl border border-slate-300 bg-white text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                        />
                        {pollOptionsDraft.length > 2 && (
                          <button
                            type="button"
                            aria-label={`ഓപ്ഷൻ ${idx + 1} നീക്കം ചെയ്യുക`}
                            onClick={() => {
                              sound.playClick();
                              setPollOptionsDraft(pollOptionsDraft.filter((_, i) => i !== idx));
                            }}
                            className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-700 inline-flex items-center justify-center cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    ))}

                    {pollOptionsDraft.length < 4 && (
                      <button
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          setPollOptionsDraft([...pollOptionsDraft, '']);
                        }}
                        className="min-h-[40px] px-3.5 rounded-xl border border-dashed border-emerald-400 bg-emerald-50/50 hover:bg-emerald-50 text-emerald-900 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>മറ്റൊരു ഓപ്ഷൻ ചേർക്കുക</span>
                      </button>
                    )}
                  </div>

                  {pollError && (
                    <p className="rounded-xl bg-rose-50 border border-rose-300 px-3 py-2 text-xs font-bold text-rose-900">
                      {pollError}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="w-full min-h-[46px] rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-black inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <BarChart3 className="w-4 h-4 shrink-0" />
                    <span>വോട്ടെടുപ്പ് പ്രസിദ്ധീകരിക്കാം</span>
                  </button>
                </form>
              ) : (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-600">
                    സംശയം ചോദിക്കേണ്ട പാഠഭാഗം തിരഞ്ഞെടുക്കുക:
                  </p>
                  {QUIZ_HELP_TOPICS.map((topic) => (
                    <button
                      key={topic.id}
                      type="button"
                      onClick={() => handlePublishQuizTopic(topic)}
                      className="w-full rounded-2xl border border-slate-200 bg-white hover:bg-emerald-50 hover:border-emerald-300 p-3.5 text-left space-y-1 cursor-pointer"
                    >
                      <p className="text-xs font-black text-emerald-900">{topic.titleMl}</p>
                      <p className="text-xs font-semibold text-slate-700 leading-snug">
                        {topic.questionHintMl}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================== FACEBOOK-STYLE INFINITE SCROLL COMMENTS DRAWER ==================== */}
      {commentsPost && (
        <div
          className={`fixed inset-0 ${Z_CLASS.MODAL_BACKDROP} bg-slate-950/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4`}
          onClick={() => setCommentsPost(null)}
        >
          <div
            className="w-full sm:max-w-lg h-[86vh] sm:h-[82vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white border-2 border-emerald-200 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header with ← തിരികെ */}
            <div className="bg-emerald-950 text-white px-4 py-3.5 flex items-center justify-between gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setCommentsPost(null);
                }}
                className="min-h-[36px] px-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-black inline-flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4 shrink-0" />
                <span>തിരികെ</span>
              </button>
              <h3 className="text-sm font-black truncate">
                കമന്റുകൾ ({commentsTotal})
              </h3>
              <span className="w-16" aria-hidden="true" />
            </div>

            {/* Post Summary */}
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 shrink-0">
              <p className="text-xs font-black text-slate-900 truncate">{commentsPost.authorName}</p>
              <p className="text-[11px] font-semibold text-slate-600 line-clamp-2">
                {commentsPost.headlineMl}
              </p>
            </div>

            {/* Scrollable Age-Consistent Comments List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
              {commentsList.map((rep) => (
                <button
                  key={rep.id}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setCommentsPost(null);
                    onInspectPeer?.(
                      buildDeterministicPeerFromSummary({
                        userId: rep.authorUserId || `rep_${rep.authorName}`,
                        displayName: rep.authorName,
                        regionLabel: rep.authorRegion,
                        avatarEmblemId: rep.authorAvatarId,
                      })
                    );
                  }}
                  className="w-full text-left rounded-2xl bg-slate-50 hover:bg-emerald-50/70 border border-slate-100 p-3 flex items-start gap-2.5 cursor-pointer"
                >
                  <ProfileAvatarBadge
                    avatarEmblemId={rep.authorAvatarId}
                    displayName={rep.authorName}
                    rankTier={1}
                    size="xs"
                    showRankRing={false}
                  />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black text-slate-900 truncate">
                        {rep.authorName}
                      </span>
                      <span className="text-[10px] font-bold text-slate-400 shrink-0">
                        {formatSingleFeedTimestamp(rep.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-emerald-950 leading-relaxed">
                      {rep.text}
                    </p>
                  </div>
                </button>
              ))}

              {commentsHasMore && (
                <div className="pt-2 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setCommentsPage((p) => p + 1);
                    }}
                    className="min-h-[38px] px-4 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-xs font-black text-emerald-900 cursor-pointer"
                  >
                    കൂടുതൽ കമന്റുകൾ കാണുക ({commentsTotal - commentsList.length})
                  </button>
                </div>
              )}
            </div>

            {/* Inline YouTube-Style Name & Place Prompt when Profile Incomplete */}
            {pendingReplyText ? (
              <form
                onSubmit={handleSaveInlineProfileAndReply}
                className="p-3.5 border-t border-amber-200 bg-amber-50 space-y-2.5 shrink-0"
              >
                <p className="text-xs font-black text-amber-950">
                  കമന്റ് ചെയ്യുന്നതിന് മുമ്പ് നിങ്ങളുടെ പേരും സ്ഥലവും ചേർക്കുക:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    value={inlineNameInput}
                    onChange={(e) => setInlineNameInput(e.target.value)}
                    placeholder="നിങ്ങളുടെ പേര്"
                    className="min-h-[40px] px-3 rounded-xl border border-amber-300 bg-white text-xs font-bold text-slate-900"
                  />
                  <input
                    type="text"
                    required
                    value={inlinePlaceInput}
                    onChange={(e) => setInlinePlaceInput(e.target.value)}
                    placeholder="സ്ഥലം / ജില്ല"
                    className="min-h-[40px] px-3 rounded-xl border border-amber-300 bg-white text-xs font-bold text-slate-900"
                  />
                </div>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setPendingReplyText(null)}
                    className="min-h-[38px] px-3 rounded-xl bg-white border border-slate-300 text-xs font-black text-slate-700 cursor-pointer"
                  >
                    വേണ്ട
                  </button>
                  <button
                    type="submit"
                    className="min-h-[38px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5 shrink-0" />
                    <span>സേവ് ചെയ്ത് അയക്കുക</span>
                  </button>
                </div>
              </form>
            ) : (
              /* Preset 1-Tap Dua / Encouragement Picker Dock (Zero Free-Text Abuse) */
              <div className="p-3 border-t border-slate-200 bg-slate-50 space-y-2 shrink-0">
                <p className="text-[11px] font-black text-emerald-900">
                  ദുആ / ആശംസാ മറുപടി തിരഞ്ഞെടുക്കുക:
                </p>
                <div className="flex gap-1.5 overflow-x-auto pb-1">
                  {WALL_PRESET_DUA_REPLIES.map((txt) => (
                    <button
                      key={txt}
                      type="button"
                      onClick={() => handleTapPresetReply(txt)}
                      className="shrink-0 min-h-[36px] px-3 py-1.5 rounded-xl bg-white hover:bg-emerald-50 border border-emerald-200 text-[11px] font-bold text-slate-900 cursor-pointer"
                    >
                      {txt}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== 2-OPTION SHARE SHEET ("🔁 എന്റെ പേജിലേക്ക് പങ്കുവെക്കുക") ==================== */}
      {sharePost && (
        <div
          className={`fixed inset-0 ${Z_CLASS.MODAL_BACKDROP} bg-slate-950/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4`}
          onClick={() => setSharePost(null)}
        >
          <div
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white border-2 border-emerald-200 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-emerald-950 text-white px-4 py-3.5 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setSharePost(null);
                }}
                className="min-h-[40px] px-3 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-black inline-flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4 shrink-0" />
                <span>തിരികെ</span>
              </button>
              <h3 className="text-sm font-black">പങ്കുവെക്കുക</h3>
              <span className="w-16" aria-hidden="true" />
            </div>

            <div className="p-4 space-y-2.5">
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                <p className="text-xs font-black text-slate-900">{sharePost.authorName}</p>
                <p className="text-[11px] font-semibold text-slate-600 mt-0.5 line-clamp-2">
                  {sharePost.headlineMl}
                </p>
              </div>

              {/* Option 1: Repost to My Page ("🔁 എന്റെ പേജിലേക്ക് പങ്കുവെക്കുക") */}
              <button
                type="button"
                onClick={() => handleReshareToMyPage(sharePost)}
                className="w-full min-h-[48px] px-4 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-black flex items-center justify-center gap-2 cursor-pointer"
              >
                <Repeat2 className="w-4 h-4 shrink-0" />
                <span>🔁 എന്റെ പേജിലേക്ക് പങ്കുവെക്കുക</span>
              </button>

              {/* Option 2: External Share (Official #25D366 WhatsApp + Universal Share / Copy) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <a
                  href={getWhatsAppShareHref(
                    `SKSSF ഗൈഡ് ഗെയിം — ${sharePost.authorName}: "${sharePost.headlineMl}"`,
                    getAppShareUrl()
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setSharePost(null)}
                  className="min-h-[46px] px-3 rounded-2xl bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs font-black flex items-center justify-center gap-2 shadow-xs"
                >
                  <WhatsAppBrandSvg variant="glyph" className="w-4 h-4 shrink-0" />
                  <span>വാട്സാപ്പ് വഴി അയക്കുക</span>
                </a>
                <button
                  type="button"
                  onClick={() => handleExternalShare(sharePost)}
                  className="min-h-[46px] px-3 rounded-2xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-900 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {copiedExternal ? (
                    <Check className="w-4 h-4 text-emerald-700 shrink-0" />
                  ) : (
                    <Copy className="w-4 h-4 shrink-0" />
                  )}
                  <span>{copiedExternal ? 'കോപ്പി ചെയ്തു' : 'മറ്റ് ആപ്പുകളിലേക്ക്'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== "ആരൊക്കെ ഇട്ടു" ENGAGEMENT BREAKDOWN MODAL ==================== */}
      <EngagementBreakdownModal
        post={breakdownPost}
        onClose={() => setBreakdownPost(null)}
        selfProfile={{
          userId,
          displayName,
          regionLabel,
          avatarId,
          rankTier,
          rankTitleMl,
        }}
        onInspectPeer={onInspectPeer}
      />
    </div>
  );
};
