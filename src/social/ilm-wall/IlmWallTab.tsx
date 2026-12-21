import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, BadgeCheck, Check, CloudSun, Copy, Download, Gift, MessageCircle, Plus, RefreshCw, Repeat2, Send, Share2, SmilePlus, ThumbsUp, X, } from 'lucide-react';
import {
  addWallPresetReply, generateAgeConsistentComments, generateInfiniteWallBatch, getCanonicalPostCommentCount, loadUserWallPosts, publishGiftCelebrationToWall, publishPlayerWallPost, publishQuizQuestionToWall, resharePostToMyWall, toggleWallReaction, voteOnWallPoll, WALL_PRESET_DUA_REPLIES, WALL_REACTION_EMOJIS, WALL_UPDATED_EVENT, type IlmWallPost, type IlmWallReply, type WallReactionEmoji } from './ilmWallStore';
import { LESSON_QUIZZES } from '../../education/quizzes/lessonQuizzes';
import { NewLearnersSpotlightCard } from '../new-learners/NewLearnersSpotlightCard';
import { SafePostCommentKeyboard } from '../chat/SafeChatKeyboard';
import { detectPostCommentContext } from '../../data/islamicChatKeyboardData';
import {
  downloadPngDataUrl,
  getCurrentGeoDateWeatherMeta,
  renderAchievementPngCardDataUrl,
} from '../cards/pngAchievementCardRenderer';
import {
  addGalleryItem,
  loadWeatherHistoryLog,
  WEATHER_HISTORY_UPDATED_EVENT,
} from '../../ui/phone/phoneStorage';
import type { WeatherHistoryEntry } from '../../ui/phone/phoneTypes';
import {
  buildDeterministicPeerFromSummary,
  type CommunityPeerProfile,
} from '../../utils/communityPeersEngine';
import { type UnitProfile } from '../../utils/gameStorage';
import { formatSingleFeedTimestamp } from '../../utils/malayalamDate';
import { useRegisterModal } from '../../utils/modalStack';
import { ProfileAvatarBadge, type AvatarEmblemId } from '../../utils/profileAvatar';
import { type RankTierNumber } from '../../utils/rankSystem';
import { copyTextToClipboard, getAppShareUrl, getWhatsAppShareHref } from '../../utils/shareLink';
import { sound } from '../../audio/ui-sfx/sound';
import {
  DISTRICT_CHANNELS,
  getDistrictChannelInfo,
  loadSelectedDistrictChannelId,
  saveSelectedDistrictChannelId,
  type DistrictChannelId,
} from '../study-circles/studyCirclesStore';
import { Z_CLASS } from '../../utils/zIndexScale';
import {
  buildCardSurfaceStyle,
  getPostCardThemeDef,
  inferPostCardThemeId,
  PostCardGeometricBackdrop,
} from '../../utils/postCardThemes';
import { type PostCardThemeId } from '../../types/appContracts';
import { EngagementBreakdownModal } from '../engagement/EngagementBreakdownModal';
import { WhatsAppBrandSvg } from '../../ui/artwork/WhatsAppBrandSvg';
import { useEcosystem } from '../../storage/ecosystemStore';
import {
  getSafeModeratedDisplayName,
  loadSafetyModerationState,
  SAFETY_MODERATION_UPDATED_EVENT,
  shouldHideUserFromEcosystem,
} from '../friends/safetyModerationStore';

/** Procedural Category-Specific Geometric SVG Achievement Card Banner (ZERO human photos) */
const GeometricAchievementBannerSvg: React.FC<{
  seed: string;
  headlineMl: string;
  metricBadge: string;
  kind: IlmWallPost['kind'];
  cardThemeId?: PostCardThemeId;
  customBgHex?: string;
  giftSenderName?: string;
  resharedFromName?: string;
}> = ({
  seed,
  headlineMl,
  metricBadge,
  kind,
  cardThemeId,
  customBgHex,
  giftSenderName,
  resharedFromName,
}) => {
  void seed;
  const resolvedThemeId = inferPostCardThemeId({
    cardThemeId,
    kind,
    metricBadge,
    headlineMl,
  });
  const themeDef = getPostCardThemeDef(resolvedThemeId);

  return (
    <div
      style={buildCardSurfaceStyle(resolvedThemeId, customBgHex)}
      className="relative overflow-hidden rounded-2xl border p-3.5 sm:p-4 text-white"
    >
      <PostCardGeometricBackdrop
        themeId={resolvedThemeId}
        className="absolute inset-0 w-full h-full opacity-25 pointer-events-none"
      />

      {kind === 'gift_celebration' && (
        <div className="absolute right-3.5 top-3.5 w-11 h-11 rounded-2xl bg-amber-400/20 border border-amber-300/50 flex items-center justify-center animate-bounce">
          <Gift className="w-6 h-6 text-amber-300" />
        </div>
      )}

      <div className="relative z-10 space-y-1.5 pr-12">
        <span
          className={`inline-block px-2 py-0.5 rounded-lg border text-[10px] font-black tracking-wide ${themeDef.badgeBgClass}`}
        >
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
        <p
          className="text-xs sm:text-sm font-black leading-snug text-white"
          style={{ fontFamily: '"Noto Serif Malayalam", "Noto Serif", Georgia, serif' }}
        >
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
  onOpenChatWithPeer?: (peer: CommunityPeerProfile) => void;
  focusPostId?: string | null;
  onClearFocusPostId?: () => void;
  /** Compact mode when mirrored inside the in-game Smartphone OS */
  compactPhoneMode?: boolean;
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
  onOpenChatWithPeer,
  focusPostId,
  onClearFocusPostId,
  compactPhoneMode = false,
}) => {
  const { state } = useEcosystem();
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

  // Composer Modal (+ പോസ്റ്റ് ചെയ്യാം: earned milestones & suggested in-game quizzes)
  const [composerOpen, setComposerOpen] = useState(false);
  const [composerTab, setComposerTab] = useState<'achievements' | 'suggested_quiz'>('achievements');
  const [attachPngCard, setAttachPngCard] = useState(true);
  const [photoNoticeExpanded, setPhotoNoticeExpanded] = useState(false);
  const [weatherLogOpen, setWeatherLogOpen] = useState(false);
  const [weatherHistory, setWeatherHistory] = useState<WeatherHistoryEntry[]>(() =>
    loadWeatherHistoryLog()
  );
  const [highlightedPostId, setHighlightedPostId] = useState<string | null>(null);

  // Press-and-hold / accessible tap 5-Reaction Picker
  const [reactionPickerPostId, setReactionPickerPostId] = useState<string | null>(null);
  const longPressTimerRef = useRef<number | null>(null);

  // "ആരൊക്കെ ഇട്ടു" Engagement Breakdown Modal (live-synced by postId)
  const [breakdownPostId, setBreakdownPostId] = useState<string | null>(null);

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
  });
  useRegisterModal('feed-comments', Boolean(commentsPost), () => setCommentsPost(null));
  useRegisterModal('feed-share', Boolean(sharePost), () => setSharePost(null));

  // Refresh fresh user posts periodically so >=10s likes/comments appear automatically
  useEffect(() => {
    const hasFreshPost = userPosts.some((p) => Date.now() - p.createdAt < 95_000);
    if (!hasFreshPost) return;
    const timer = window.setInterval(() => {
      setUserPosts(loadUserWallPosts());
      setCommentVersion((v) => v + 1);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [userPosts]);

  // Infinite scroll sentinel ref
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const [safetyState, setSafetyState] = useState(() => loadSafetyModerationState());

  // Sync user posts & canonical comment counts whenever another screen ('എന്റെ പേജ്' / Quiz / Notifications) updates the wall
  useEffect(() => {
    const onWallUpdated = () => {
      setUserPosts(loadUserWallPosts());
      setCommentVersion((v) => v + 1);
    };
    const onSafetyUpdated = () => setSafetyState(loadSafetyModerationState());
    const onWeatherUpdated = () => setWeatherHistory(loadWeatherHistoryLog());
    window.addEventListener(WALL_UPDATED_EVENT, onWallUpdated);
    window.addEventListener(SAFETY_MODERATION_UPDATED_EVENT, onSafetyUpdated);
    window.addEventListener(WEATHER_HISTORY_UPDATED_EVENT, onWeatherUpdated);
    return () => {
      window.removeEventListener(WALL_UPDATED_EVENT, onWallUpdated);
      window.removeEventListener(SAFETY_MODERATION_UPDATED_EVENT, onSafetyUpdated);
      window.removeEventListener(WEATHER_HISTORY_UPDATED_EVENT, onWeatherUpdated);
    };
  }, []);

  // Notification Deep-Link: Scroll directly to the specific post on the Community Wall & highlight it
  useEffect(() => {
    if (!focusPostId) return;
    setUserPosts(loadUserWallPosts());
    setHighlightedPostId(focusPostId);
    const scrollTimer = window.setTimeout(() => {
      const targetEl = document.getElementById(`wall-post-${focusPostId}`);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      onClearFocusPostId?.();
    }, 180);
    const clearHighlightTimer = window.setTimeout(() => {
      setHighlightedPostId((prev) => (prev === focusPostId ? null : prev));
    }, 4500);
    return () => {
      window.clearTimeout(scrollTimer);
      window.clearTimeout(clearHighlightTimer);
    };
  }, [focusPostId, onClearFocusPostId]);

  // Curated suggested quiz questions strictly from in-game lessons (ZERO free-text)
  const suggestedQuizItems = useMemo(() => {
    const all = Object.values(LESSON_QUIZZES);
    const limit = Math.min(all.length, Math.max(8, completedLessonsCount + 5));
    return all.slice(0, limit).map((q, idx) => ({
      lessonId: q.lessonId,
      lessonTitle: `പാഠം ${idx + 1}`,
      question: q.question,
      options: q.options,
    }));
  }, [completedLessonsCount]);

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

  // Combined pinned user posts + never-ending community feed (filtered for blocked/sandboxed safety)
  const allPosts = useMemo(() => {
    const userIds = new Set(userPosts.map((p) => p.id));
    const combined = [...userPosts, ...feedPosts.filter((p) => !userIds.has(p.id))];
    return combined
      .filter(
        (p) =>
          !state.social.blockedUserIds.includes(p.authorUserId) &&
          !shouldHideUserFromEcosystem(p.authorUserId, state.identity.userId, safetyState)
      )
      .map((p) => ({
        ...p,
        authorName: getSafeModeratedDisplayName(
          p.authorUserId,
          p.authorName,
          state.identity.userId,
          safetyState
        ),
      }));
  }, [userPosts, feedPosts, state.social.blockedUserIds, state.identity.userId, safetyState]);

  const breakdownPost = useMemo(
    () => (breakdownPostId ? allPosts.find((p) => p.id === breakdownPostId) || null : null),
    [allPosts, breakdownPostId]
  );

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
  const liveGeoDateWeatherMeta = useMemo(
    () => getCurrentGeoDateWeatherMeta(regionLabel),
    [composerOpen, regionLabel, weatherHistory.length]
  );

  const composerPngPreviewUrl = useMemo(() => {
    if (!composerOpen) return '';
    return renderAchievementPngCardDataUrl({
      authorName: displayName,
      regionLabel,
      rankTitleMl,
      headlineMl: `${completedLessonsCount}/62 പാഠങ്ങൾ · ${xp} XP പഠന നേട്ടം`,
      sublineMl: `ബാഡ്ജുകൾ: ${badgesCount} · സ്വർണ്ണം: ${goldBalance} · ഡയമണ്ട്: ${diamondsBalance}`,
      metricBadge: `${rankTitleMl} · നേട്ട കാർഡ്`,
      xp,
      completedLessonsCount,
      meta: liveGeoDateWeatherMeta,
    });
  }, [
    badgesCount,
    completedLessonsCount,
    composerOpen,
    diamondsBalance,
    displayName,
    goldBalance,
    liveGeoDateWeatherMeta,
    rankTitleMl,
    regionLabel,
    xp,
  ]);

  const earnedComposerOptions = useMemo(() => {
    const pngFieldsFor = (headlineMl: string, sublineMl: string, metricBadge: string) => {
      if (!attachPngCard) return {};
      const url = renderAchievementPngCardDataUrl({
        authorName: displayName,
        regionLabel,
        rankTitleMl,
        headlineMl,
        sublineMl,
        metricBadge,
        xp,
        completedLessonsCount,
        meta: liveGeoDateWeatherMeta,
      });
      return {
        pngCardDataUrl: url,
        ...liveGeoDateWeatherMeta,
      };
    };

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
          const headlineMl = 'ഞാൻ ഇതിൽ പുതിയതായി പഠനം തുടങ്ങി';
          const sublineMl = 'സമസ്തയുടെയും SKSSF-ന്റെയും വിജ്ഞാന യാത്രയിൽ എല്ലാവരുടെയും ദുആ പ്രതീക്ഷിക്കുന്നു.';
          const metricBadge = 'പുതിയ പഠിതാവ്';
          publishPlayerWallPost({
            kind: 'intro',
            userId,
            displayName,
            regionLabel,
            avatarId,
            rankTier,
            rankTitleMl,
            headlineMl,
            sublineMl,
            metricBadge,
            ...pngFieldsFor(headlineMl, sublineMl, metricBadge),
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
          const headlineMl = `${Math.max(1, badgesCount)} ഔദ്യോഗിക ബാഡ്ജുകൾ സ്വന്തമാക്കി!`;
          const sublineMl = `${rankTitleMl} റാങ്ക് · ${completedLessonsCount}/62 പാഠങ്ങൾ · ${xp} XP`;
          const metricBadge = `${rankTitleMl} · ബാഡ്ജ്`;
          publishPlayerWallPost({
            kind: 'achievement',
            userId,
            displayName,
            regionLabel,
            avatarId,
            rankTier,
            rankTitleMl,
            headlineMl,
            sublineMl,
            metricBadge,
            ...pngFieldsFor(headlineMl, sublineMl, metricBadge),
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
          const headlineMl = `${completedLessonsCount}/62 പാഠങ്ങൾ പൂർത്തിയാക്കി ഫോട്ടോ-രഹിത സർട്ടിഫിക്കറ്റ് നേടി!`;
          const sublineMl = `${rankTitleMl} · ${xp} XP — അല്ലാഹു ഇൽമിൽ ബറകത്ത് നൽകട്ടെ.`;
          const metricBadge = 'ഔദ്യോഗിക സർട്ടിഫിക്കറ്റ്';
          publishPlayerWallPost({
            kind: 'achievement',
            userId,
            displayName,
            regionLabel,
            avatarId,
            rankTier,
            rankTitleMl,
            headlineMl,
            sublineMl,
            metricBadge,
            ...pngFieldsFor(headlineMl, sublineMl, metricBadge),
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
          const sublineMl = 'വൈജ്ഞാനിക ക്വിസുകളിലൂടെയും പഠനത്തിലൂടെയും നേടിയ വിജയം.';
          const metricBadge = diamondsBalance >= 1 ? `${diamondsBalance} ഡയമണ്ട്` : `${goldBalance} സ്വർണ്ണം`;
          publishPlayerWallPost({
            kind: 'achievement',
            userId,
            displayName,
            regionLabel,
            avatarId,
            rankTier,
            rankTitleMl,
            headlineMl: milestoneText,
            sublineMl,
            metricBadge,
            ...pngFieldsFor(milestoneText, sublineMl, metricBadge),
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
    attachPngCard,
    avatarId,
    badgesCount,
    completedLessonsCount,
    diamondsBalance,
    displayName,
    goldBalance,
    liveGeoDateWeatherMeta,
    rankTier,
    rankTitleMl,
    regionLabel,
    userId,
    xp,
  ]);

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
      {/* 15 Regional District Channels Ribbon (ജില്ലാ വേദി മാറ്റുക) */}
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-bold text-emerald-700">ജില്ലാ വേദി</p>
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
            ജില്ല മാറ്റാം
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

      {/* Top Feed Header Bar: + പോസ്റ്റ് ചെയ്യാം + പുതിയ പോസ്റ്റുകൾ */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-1 sm:flex-none">
          <button
            type="button"
            onClick={() => {
              sound.unlockAudio();
              sound.playClick();
              setComposerOpen(true);
            }}
            className="flex-1 sm:flex-none min-h-[44px] px-4 py-2 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-black inline-flex items-center justify-center gap-1.5 shadow-xs cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>പോസ്റ്റ് ചെയ്യാം</span>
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
              setWeatherLogOpen((v) => !v);
            }}
            className={`min-h-[44px] px-3 py-2 rounded-2xl border text-xs font-black inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              weatherLogOpen
                ? 'border-sky-500 bg-sky-600 text-white'
                : 'border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-900'
            }`}
            title="കാലാവസ്ഥാ ഹിസ്റ്ററി ലോഗ്"
          >
            <CloudSun className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">കാലാവസ്ഥാ ലോഗ്</span>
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

      {weatherLogOpen && (
        <div className="rounded-2xl border border-sky-200 bg-sky-50/75 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-black text-sky-950 flex items-center gap-1.5">
              <CloudSun className="w-4 h-4 text-sky-600 shrink-0" />
              <span>🌦️ കാലാവസ്ഥാ ഹിസ്റ്ററി ലോഗ് ({weatherHistory.length})</span>
            </span>
            <button
              type="button"
              onClick={() => setWeatherLogOpen(false)}
              className="text-[11px] font-black text-sky-700 hover:underline cursor-pointer"
            >
              അടയ്ക്കാം
            </button>
          </div>
          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
            {weatherHistory.slice(0, 8).map((item) => (
              <div
                key={item.id}
                className="rounded-xl bg-white border border-sky-100 px-2.5 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]"
              >
                <div className="font-black text-slate-900">
                  {item.seasonLabelMl} · {item.tempText}
                </div>
                <div className="font-semibold text-slate-600">
                  📍 {item.locationMl} · 🌙 {item.hijriDateMl} · 📅 {item.gregorianDateMl}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {photoNoticeExpanded && (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-[11px] font-semibold text-emerald-950 leading-relaxed">
          ഫോട്ടോ-രഹിത സുരക്ഷിത കമ്മ്യൂണിറ്റി ഫീഡ്: ഉപയോക്താക്കളുടെ സ്വകാര്യത സംരക്ഷിക്കുന്നതിനായി ഫീഡ് പോസ്റ്റുകളിൽ വ്യക്തിഗത ഫോട്ടോകളും ജില്ലാ വിവരങ്ങളും പ്രദർശിപ്പിക്കില്ല.
        </p>
      )}

      {/* New Learners & Registered Learners Welcome/Gift Spotlight Card */}
      {!compactPhoneMode && (
        <NewLearnersSpotlightCard
          onOpenChatWithPeer={onOpenChatWithPeer}
          onInspectPeer={onInspectPeer}
          onSocialActionNotice={onStatusMessage}
        />
      )}

      {/* ==================== NEVER-ENDING FACEBOOK-STYLE FEED CARDS ==================== */}
      <div className="space-y-3.5">
        {allPosts.map((post) => {
          const totalReactions = WALL_REACTION_EMOJIS.reduce(
            (sum, e) => sum + (post.reactions[e] || 0),
            0
          );
          const totalComments = getCanonicalPostCommentCount(post);
          const myLiked = post.myReactions.length > 0;
          const myPrimaryEmoji = post.myReactions[0] || null;
          const topActiveEmojis = WALL_REACTION_EMOJIS.filter((e) => (post.reactions[e] || 0) > 0).slice(0, 3);
          const pickerOpen = reactionPickerPostId === post.id;
          const isFocusedPost = highlightedPostId === post.id;

          return (
            <article
              key={post.id}
              id={`wall-post-${post.id}`}
              className={`rounded-2xl border bg-white p-3.5 sm:p-4 space-y-3 shadow-2xs relative transition-all duration-300 ${
                isFocusedPost
                  ? 'border-amber-400 ring-2 ring-amber-300/90 bg-amber-50/30'
                  : 'border-slate-200'
              }`}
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
                        <span>
                          {post.authorRankTitleMl.startsWith('⭐')
                            ? post.authorRankTitleMl
                            : `⭐ ${post.authorRankTitleMl}`}
                        </span>
                        <span aria-hidden="true"> · </span>
                        <span>{formatSingleFeedTimestamp(post.createdAt)}</span>
                      </p>
                    </div>
                  </button>
                <span className="text-[10.5px] font-black text-emerald-800 bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 rounded-lg shrink-0 max-w-[42%] truncate">
                  {post.isUserPost
                    ? post.kind === 'reshare'
                      ? '🔁 പങ്കുവെച്ചത്'
                      : post.kind === 'poll'
                      ? '📊 വോട്ടെടുപ്പ്'
                      : 'എന്റെ പോസ്റ്റ്'
                    : post.metricBadge}
                </span>
              </div>

              {/* Photo-Free Geometric Achievement / Poll / Gift / Reshare Banner */}
              <GeometricAchievementBannerSvg
                seed={post.geometricSeed}
                headlineMl={post.headlineMl}
                metricBadge={post.metricBadge}
                kind={post.kind}
                cardThemeId={post.cardThemeId}
                customBgHex={post.customBgHex}
                giftSenderName={post.giftSenderName}
                resharedFromName={post.resharedFromName}
              />

              {/* Rendered PNG Achievement Card + Download/Save actions */}
              {post.pngCardDataUrl && (
                <div className="rounded-2xl border border-emerald-200 bg-slate-950/5 p-2 space-y-1.5">
                  <img
                    src={post.pngCardDataUrl}
                    alt={post.headlineMl}
                    className="w-full rounded-xl border border-emerald-300/60 object-cover"
                  />
                  <div className="flex flex-wrap items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        downloadPngDataUrl(post.pngCardDataUrl || '', `skssf-card-${post.id.slice(-6)}.png`);
                        onStatusMessage({ ok: true, text: 'PNG നേട്ട കാർഡ് ഡൗൺലോഡ് ചെയ്തു!' });
                      }}
                      className="min-h-[32px] px-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[10.5px] font-black inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>PNG ഡൗൺലോഡ്</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        sound.playSuccess();
                        addGalleryItem({
                          id: `gal_card_${Date.now()}`,
                          album: 'camera',
                          kind: 'photo',
                          orientation: 'landscape',
                          dataUrl: post.pngCardDataUrl || '',
                          captionMl: post.headlineMl,
                          locationNameMl: post.locationMl || regionLabel,
                          worldX: 0,
                          worldZ: 0,
                          createdAtMs: Date.now(),
                        });
                        onStatusMessage({ ok: true, text: 'ഫോൺ ഗാലറിയിൽ PNG കാർഡ് സേവ് ചെയ്തു!' });
                      }}
                      className="min-h-[32px] px-2.5 rounded-lg bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-950 text-[10.5px] font-black cursor-pointer"
                    >
                      📱 ഗാലറിയിൽ സേവ്
                    </button>
                  </div>
                </div>
              )}

              {/* Geo / Hijri / Gregorian / Weather Metadata Chips */}
              {(post.locationMl || post.hijriDateMl || post.gregorianDateMl || post.weatherLabelMl) && (
                <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
                  {post.locationMl && (
                    <span className="px-2 py-0.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900">
                      📍 {post.locationMl}
                    </span>
                  )}
                  {post.hijriDateMl && (
                    <span className="px-2 py-0.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-950">
                      🌙 {post.hijriDateMl}
                    </span>
                  )}
                  {post.gregorianDateMl && (
                    <span className="px-2 py-0.5 rounded-lg bg-slate-100 border border-slate-200 text-slate-700">
                      📅 {post.gregorianDateMl}
                    </span>
                  )}
                  {post.weatherLabelMl && (
                    <span className="px-2 py-0.5 rounded-lg bg-sky-50 border border-sky-200 text-sky-900">
                      {post.weatherLabelMl}
                    </span>
                  )}
                </div>
              )}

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
                    setBreakdownPostId(post.id);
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
                  {(() => {
                    const reactionMeta: Record<
                      WallReactionEmoji,
                      { labelMl: string; activeCls: string }
                    > = {
                      '👍': {
                        labelMl: 'ലൈക്ക്',
                        activeCls: 'bg-emerald-600 text-white border border-emerald-700 shadow-xs',
                      },
                      '🌟': {
                        labelMl: 'സൂപ്പർ',
                        activeCls: 'bg-amber-400 text-slate-950 border border-amber-500 shadow-xs',
                      },
                      '🤲': {
                        labelMl: 'ദുആ',
                        activeCls: 'bg-teal-600 text-white border border-teal-700 shadow-xs',
                      },
                      '👏': {
                        labelMl: 'അഭിനന്ദനം',
                        activeCls: 'bg-sky-600 text-white border border-sky-700 shadow-xs',
                      },
                      '✨': {
                        labelMl: 'മാഷാ അല്ലാഹ്',
                        activeCls: 'bg-violet-600 text-white border border-violet-700 shadow-xs',
                      },
                    };
                    const picked = myPrimaryEmoji ? reactionMeta[myPrimaryEmoji] : null;
                    return (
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
                        title="ലൈക്ക് നൽകാൻ തൊടുക; 5 പ്രതികരണങ്ങൾക്ക് അമർത്തിപ്പിടിക്കുക"
                        className={`flex-1 min-h-[44px] px-2 rounded-xl text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-95 ${
                          myLiked && picked
                            ? picked.activeCls
                            : 'text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {myPrimaryEmoji ? (
                          <span className="text-base leading-none">{myPrimaryEmoji}</span>
                        ) : (
                          <ThumbsUp className="w-4 h-4 shrink-0" />
                        )}
                        <span className="truncate">{picked ? picked.labelMl : 'ലൈക്ക്'}</span>
                      </button>
                    );
                  })()}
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

      {/* ==================== + പോസ്റ്റ് ചെയ്യാം EARNED MILESTONE COMPOSER MODAL ==================== */}
      {composerOpen && (
        <div
          className={`fixed inset-0 ${Z_CLASS.MODAL_BACKDROP} bg-slate-950/70 flex items-end sm:items-center justify-center p-0 sm:p-4`}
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
                  setComposerOpen(false);
                }}
                className="min-h-[40px] px-3 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-black inline-flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4 shrink-0" />
                <span>തിരികെ</span>
              </button>
              <h3 className="text-sm font-black truncate">
                കമ്മ്യൂണിറ്റി ഫീഡിൽ പോസ്റ്റ് ചെയ്യാം
              </h3>
              <span className="w-16" aria-hidden="true" />
            </div>

            <div className="p-4 space-y-3">
              {/* 2-Tab Switcher: Achievements vs Suggested Quizzes */}
              <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setComposerTab('achievements');
                  }}
                  className={`min-h-[38px] rounded-xl text-xs font-black cursor-pointer transition-colors ${
                    composerTab === 'achievements'
                      ? 'bg-emerald-700 text-white shadow-xs'
                      : 'text-slate-700 hover:bg-white'
                  }`}
                >
                  🏆 എന്റെ നേട്ടങ്ങൾ
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setComposerTab('suggested_quiz');
                  }}
                  className={`min-h-[38px] rounded-xl text-xs font-black cursor-pointer transition-colors ${
                    composerTab === 'suggested_quiz'
                      ? 'bg-emerald-700 text-white shadow-xs'
                      : 'text-slate-700 hover:bg-white'
                  }`}
                >
                  🧠 സജസ്റ്റ് ചെയ്ത ക്വിസ്
                </button>
              </div>

              {composerTab === 'achievements' ? (
                <>
                  {/* PNG Achievement Card Live Preview & Studio Actions */}
                  {composerPngPreviewUrl && (
                    <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50/60 p-3 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-black text-emerald-950">
                          📸 PNG നേട്ട കാർഡ് (സ്ഥലം · തീയതി · കാലാവസ്ഥ)
                        </span>
                        <label className="inline-flex items-center gap-1.5 text-[11px] font-black text-emerald-800 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={attachPngCard}
                            onChange={(e) => setAttachPngCard(e.target.checked)}
                            className="accent-emerald-700 w-4 h-4"
                          />
                          <span>കാർഡ് ഒപ്പം ചേർക്കുക</span>
                        </label>
                      </div>
                      <img
                        src={composerPngPreviewUrl}
                        alt="PNG നേട്ട കാർഡ് പ്രിവ്യൂ"
                        className="w-full rounded-xl border border-emerald-300 shadow-xs"
                      />
                      <div className="grid grid-cols-3 gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            sound.playClick();
                            downloadPngDataUrl(composerPngPreviewUrl, `skssf-card-${Date.now()}.png`);
                            onStatusMessage({ ok: true, text: 'PNG കാർഡ് ഡൗൺലോഡ് ചെയ്തു!' });
                          }}
                          className="min-h-[36px] px-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-900 text-[10.5px] font-black inline-flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>PNG</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            sound.playSuccess();
                            addGalleryItem({
                              id: `gal_card_${Date.now()}`,
                              album: 'camera',
                              kind: 'photo',
                              orientation: 'landscape',
                              dataUrl: composerPngPreviewUrl,
                              captionMl: `${completedLessonsCount}/62 പാഠങ്ങൾ · ${xp} XP പഠന നേട്ടം`,
                              locationNameMl: liveGeoDateWeatherMeta.locationMl,
                              worldX: 0,
                              worldZ: 0,
                              createdAtMs: Date.now(),
                            });
                            onStatusMessage({ ok: true, text: 'ഫോൺ ഗാലറിയിൽ സേവ് ചെയ്തു!' });
                          }}
                          className="min-h-[36px] px-2 rounded-xl bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-950 text-[10.5px] font-black cursor-pointer"
                        >
                          📱 ഗാലറി
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            sound.unlockAudio();
                            sound.playUnlock();
                            publishPlayerWallPost({
                              kind: 'achievement',
                              userId,
                              displayName,
                              regionLabel,
                              avatarId,
                              rankTier,
                              rankTitleMl,
                              headlineMl: `${completedLessonsCount}/62 പാഠങ്ങൾ · ${xp} XP പഠന നേട്ടം`,
                              sublineMl: `ബാഡ്ജുകൾ: ${badgesCount} · സ്വർണ്ണം: ${goldBalance} · ഡയമണ്ട്: ${diamondsBalance}`,
                              metricBadge: `${rankTitleMl} · PNG കാർഡ്`,
                              pngCardDataUrl: composerPngPreviewUrl,
                              ...liveGeoDateWeatherMeta,
                            });
                            setUserPosts(loadUserWallPosts());
                            setComposerOpen(false);
                            onStatusMessage({ ok: true, text: 'PNG നേട്ട കാർഡ് കമ്മ്യൂണിറ്റി വാളിൽ പോസ്റ്റ് ചെയ്തു!' });
                          }}
                          className="min-h-[36px] px-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-[10.5px] font-black cursor-pointer"
                        >
                          വാളിൽ പോസ്റ്റ് →
                        </button>
                      </div>
                    </div>
                  )}

                  <p className="text-xs font-semibold text-slate-600 leading-relaxed">
                    നിങ്ങൾ യഥാർത്ഥത്തിൽ നേടിയ ബാഡ്ജുകൾ, സർട്ടിഫിക്കറ്റുകൾ, നാണയ നേട്ടങ്ങൾ എന്നിവ ഇവിടെ പങ്കുവെക്കാം.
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
                </>
              ) : (
                <>
                  <p className="text-xs font-semibold text-slate-600 leading-relaxed">
                    പാഠഭാഗങ്ങളിൽ നിന്നുള്ള തിരഞ്ഞെടുത്ത ക്വിസ് ചോദ്യങ്ങൾ കമ്മ്യൂണിറ്റി ഫീഡിൽ പങ്കുവെക്കാം — കൂട്ടുകാർക്ക് ഉത്തരം തിരഞ്ഞെടുത്ത് പ്രതികരിക്കാം!
                  </p>

                  <div className="space-y-2.5">
                    {suggestedQuizItems.map((item) => (
                      <div
                        key={item.lessonId}
                        className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-3 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 space-y-0.5">
                            <span className="inline-block px-2 py-0.5 rounded-md bg-emerald-700 text-white text-[10px] font-black">
                              {item.lessonTitle}
                            </span>
                            <p className="text-xs font-black text-slate-900 leading-snug">
                              {item.question}
                            </p>
                          </div>
                        </div>
                        <div className="space-y-1">
                          {item.options.map((optText, oi) => (
                            <p
                              key={`${item.lessonId}_qopt_${oi}`}
                              className="text-[11px] font-semibold text-slate-700 bg-white/90 border border-slate-200/80 rounded-lg px-2.5 py-1.5 leading-snug"
                            >
                              <span className="font-black text-emerald-700 mr-1.5">
                                {String.fromCharCode(65 + oi)}.
                              </span>
                              {optText}
                            </p>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            sound.unlockAudio();
                            sound.playUnlock();
                            publishQuizQuestionToWall({
                              userId,
                              displayName,
                              regionLabel,
                              avatarId,
                              rankTier,
                              rankTitleMl,
                              lessonTitle: item.lessonTitle,
                              questionText: item.question,
                              options: [...item.options],
                            });
                            setUserPosts(loadUserWallPosts());
                            setComposerOpen(false);
                            onStatusMessage({
                              ok: true,
                              text: 'സജസ്റ്റ് ചെയ്ത ക്വിസ് കമ്മ്യൂണിറ്റി ഫീഡിൽ പോസ്റ്റ് ചെയ്തു!',
                            });
                          }}
                          className="w-full min-h-[38px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black cursor-pointer"
                        >
                          🧠 ഈ ക്വിസ് പോസ്റ്റ് ചെയ്യാം
                        </button>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================== FACEBOOK-STYLE INFINITE SCROLL COMMENTS DRAWER ==================== */}
      {commentsPost && (
        <div
          className={`fixed inset-0 ${Z_CLASS.MODAL_BACKDROP} bg-slate-950/75 flex items-end sm:items-center justify-center p-0 sm:p-4`}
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
                      കൂടുതൽ കമന്റുകൾ കാണാം ({commentsTotal - commentsList.length})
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
                    <span>സേവ് ചെയ്ത് അയക്കാം</span>
                  </button>
                </div>
              </form>
            ) : (
              /* Tap-to-Open Custom Categorized Comment Keyboard (Zero OS Keyboard / Zero Cursor!) */
              <div className="p-3 border-t border-slate-200 bg-slate-50 shrink-0">
                <SafePostCommentKeyboard
                  collapsible
                  postContext={detectPostCommentContext(commentsPost)}
                  mentionCandidates={[
                    {
                      userId: commentsPost.authorUserId,
                      displayName: commentsPost.authorName,
                    },
                    ...commentsList.slice(0, 6).map((c, idx) => ({
                      userId: c.authorUserId || `rep_${idx}_${c.authorName}`,
                      displayName: c.authorName,
                    })),
                  ]}
                  onSelectComment={handleTapPresetReply}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== 2-OPTION SHARE SHEET ("🔁 എന്റെ പേജിലേക്ക് പങ്കുവെക്കുക") ==================== */}
      {sharePost && (
        <div
          className={`fixed inset-0 ${Z_CLASS.MODAL_BACKDROP} bg-slate-950/70 flex items-end sm:items-center justify-center p-0 sm:p-4`}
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
              <h3 className="text-sm font-black">പങ്കുവെക്കാം</h3>
              <span className="w-16" aria-hidden="true" />
            </div>

            <div className="p-4 space-y-2.5">
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                <p className="text-xs font-black text-slate-900">{sharePost.authorName}</p>
                <p className="text-[11px] font-semibold text-slate-600 mt-0.5 line-clamp-2">
                  {sharePost.headlineMl}
                </p>
              </div>

              {/* Option 1: Repost to My Page (Single Clean Icon) */}
              <button
                type="button"
                onClick={() => handleReshareToMyPage(sharePost)}
                className="w-full min-h-[48px] px-4 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-black flex items-center justify-center gap-2 cursor-pointer"
              >
                <Repeat2 className="w-4 h-4 shrink-0" />
                <span>എന്റെ പേജിലേക്ക് പങ്കുവെക്കുക</span>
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
                  <span>WhatsApp വഴി അയക്കാം</span>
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
        onClose={() => setBreakdownPostId(null)}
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
