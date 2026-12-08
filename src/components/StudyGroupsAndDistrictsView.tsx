import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Crown,
  Dices,
  FileText,
  Gift,
  Globe,
  HelpCircle,
  Keyboard,
  Lock,
  LogOut,
  MapPin,
  MessageCircle,
  MessageSquarePlus,
  Plus,
  Send,
  Settings,
  SmilePlus,
  Sparkles,
  Star,
  Target,
  Trophy,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  buildDeterministicPeerFromSummary,
  type CommunityPeerProfile,
} from '../utils/communityPeersEngine';
import { useEcosystem } from '../utils/ecosystemStore';
import { formatSingleFeedTimestamp, getIstMondayWeekKey } from '../utils/malayalamDate';
import { useRegisterModal } from '../utils/modalStack';
import {
  generateRandomProceduralAvatarId,
  ProfileAvatarBadge,
  type AvatarEmblemId,
} from '../utils/profileAvatar';
import { computePlayerRank } from '../utils/rankSystem';
import { sound } from '../utils/sound';
import {
  addPeerToStudyCircle,
  claimWeeklyGoalReward,
  computeExemplaryStudyCircles,
  computeInterDistrictStandings,
  CREATE_STUDY_GROUP_DIAMOND_COST,
  createUserStudyCircle,
  detectUserHomeDistrictId,
  DISTRICT_CHANNELS,
  getDistrictChannelInfo,
  getDistrictTopLearners,
  getUserActiveStudyCircle,
  hasClaimedWeeklyGoalThisWeek,
  joinStudyCircle,
  kickStudyCircleMember,
  leaveStudyCircle,
  loadSelectedDistrictChannelId,
  loadStudyCirclesState,
  MIN_LESSONS_TO_CREATE_STUDY_GROUP,
  MIN_LESSONS_TO_JOIN_STUDY_GROUP,
  recordWeeklyStudyContribution,
  REGIONAL_15_DISTRICTS,
  reviewStudyCircleApplication,
  saveSelectedDistrictChannelId,
  sendStudyGroupActionMessage,
  sendStudyGroupPhraseMessage,
  setStudyCircleMemberRole,
  STUDY_GROUP_CHAT_PHRASES,
  STUDY_GROUP_PRIVACY_META,
  STUDY_GROUP_ROLE_META,
  toggleStudyGroupMessageReaction,
  WEEKLY_SHARED_GOAL_GOLD_REWARD,
  WEEKLY_SHARED_GOAL_SILVER_REWARD,
  WEEKLY_SHARED_GOAL_TARGET_LESSONS,
  type DistrictChannelId,
  type StudyCircle,
  type StudyCirclePrivacy,
  type StudyCircleRole,
  type StudyCirclesStoreState,
} from '../utils/studyCirclesStore';
import {
  CHAT_POSITIVE_REACTIONS,
  formatAutoExpireRemainingMl,
  loadUserWallPosts,
  QUIZ_HELP_TOPICS,
  type ChatPositiveReactionEmoji,
} from '../utils/ilmAndIbadahStore';
import {
  computeMessageDeliveryState,
  getDisappearingShortLabelMl,
  loadChatPreferences,
  saveChatPreferences,
  type ChatPreferences,
} from '../utils/chatPreferencesStore';
import { ChatTickReceipt, SafeChatPhraseKeyboard } from './SafeChatKeyboard';
import { ChatSettingsSheet } from './ChatPlusAndSettingsDrawers';
import { Z_CLASS } from '../utils/zIndexScale';
import { GoldCoinSvg, SilverCoinSvg } from './CurrencyIcons';

export interface StudyGroupsAndDistrictsViewProps {
  completedSoloCount: number;
  xp: number;
  playerDisplayName: string;
  playerAvatarId: AvatarEmblemId;
  playerRegionLabel: string;
  onInspectPeer: (peer: CommunityPeerProfile) => void;
  onToast: (msg: string) => void;
}

export const StudyGroupsAndDistrictsView: React.FC<StudyGroupsAndDistrictsViewProps> = ({
  completedSoloCount,
  xp,
  playerDisplayName,
  playerAvatarId,
  playerRegionLabel,
  onInspectPeer,
  onToast,
}) => {
  const { state, transactCurrency } = useEcosystem();
  const [circlesState, setCirclesState] = useState<StudyCirclesStoreState>(() => loadStudyCirclesState());
  const [selectedChannelId, setSelectedChannelId] = useState<DistrictChannelId>(() =>
    loadSelectedDistrictChannelId(playerRegionLabel)
  );
  const [channelPickerOpen, setChannelPickerOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'groups' | 'district_ranks' | 'inter_district'>('groups');
  const [selectedCircleId, setSelectedCircleId] = useState<string | null>(null);
  const [circleTab, setCircleTab] = useState<'members' | 'chat' | 'applications'>('members');
  const [groupChatDrawer, setGroupChatDrawer] = useState<'none' | 'keyboard' | 'plus'>('none');
  const [groupPlusPanel, setGroupPlusPanel] = useState<'grid' | 'quiz_pick' | 'post_pick'>('grid');
  const [groupChatPrefs, setGroupChatPrefs] = useState<ChatPreferences>(() => loadChatPreferences());
  const [groupChatSettingsOpen, setGroupChatSettingsOpen] = useState(false);
  const [groupReactionMsgId, setGroupReactionMsgId] = useState<string | null>(null);
  const [groupTickNowMs, setGroupTickNowMs] = useState<number>(() => Date.now());
  const groupChatScrollRef = useRef<HTMLDivElement | null>(null);
  const groupPressTimerRef = useRef<number | null>(null);

  const handleUpdateGroupChatPrefs = useCallback((next: ChatPreferences) => {
    setGroupChatPrefs(next);
    saveChatPreferences(next);
  }, []);

  const cancelGroupLongPress = useCallback(() => {
    if (groupPressTimerRef.current !== null) {
      window.clearTimeout(groupPressTimerRef.current);
      groupPressTimerRef.current = null;
    }
  }, []);

  const startGroupLongPress = useCallback(
    (msgId: string) => {
      cancelGroupLongPress();
      groupPressTimerRef.current = window.setTimeout(() => {
        sound.playPop();
        setGroupReactionMsgId(msgId);
        groupPressTimerRef.current = null;
      }, 360);
    },
    [cancelGroupLongPress]
  );

  useEffect(() => () => cancelGroupLongPress(), [cancelGroupLongPress]);

  // Refresh group chat ticks while viewing Group Chat tab
  useEffect(() => {
    if (!selectedCircleId || circleTab !== 'chat') return;
    setGroupTickNowMs(Date.now());
    const id = window.setInterval(() => setGroupTickNowMs(Date.now()), 3000);
    return () => window.clearInterval(id);
  }, [selectedCircleId, circleTab]);

  // Create Study Group modal state
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newMotto, setNewMotto] = useState('');
  const [newDistrict, setNewDistrict] = useState<Exclude<DistrictChannelId, 'all_kerala'>>(() =>
    detectUserHomeDistrictId(playerRegionLabel) === 'all_kerala'
      ? 'malappuram'
      : (detectUserHomeDistrictId(playerRegionLabel) as Exclude<DistrictChannelId, 'all_kerala'>)
  );
  const [newPrivacy, setNewPrivacy] = useState<StudyCirclePrivacy>('open');
  const [newMinLessons, setNewMinLessons] = useState<number>(MIN_LESSONS_TO_JOIN_STUDY_GROUP);
  const [newEmblem, setNewEmblem] = useState<AvatarEmblemId>(() => generateRandomProceduralAvatarId());
  const [createError, setCreateError] = useState<string | null>(null);
  const [confirmLeaveCircleId, setConfirmLeaveCircleId] = useState<string | null>(null);

  const selectedChannel = getDistrictChannelInfo(selectedChannelId);
  const myUserId = state.identity.userId;

  const handleCloseCreate = useCallback(() => setCreateOpen(false), []);
  const handleCloseCircleDetail = useCallback(() => {
    setConfirmLeaveCircleId(null);
    setSelectedCircleId(null);
  }, []);
  useRegisterModal('study-group-create', createOpen, handleCloseCreate);
  useRegisterModal('study-group-detail', Boolean(selectedCircleId), handleCloseCircleDetail);

  const handleSelectChannel = (id: DistrictChannelId) => {
    sound.playClick();
    setSelectedChannelId(id);
    saveSelectedDistrictChannelId(id);
    setChannelPickerOpen(false);
    onToast(`${getDistrictChannelInfo(id).nameMl} ജില്ലാ വേദി തിരഞ്ഞെടുത്തു.`);
  };

  const myActiveCircle = useMemo(
    () => getUserActiveStudyCircle(circlesState, myUserId),
    [circlesState, myUserId]
  );

  const currentWeekKey = useMemo(() => getIstMondayWeekKey(), []);
  const claimedWeeklyThisWeek = useMemo(
    () => hasClaimedWeeklyGoalThisWeek(circlesState),
    [circlesState]
  );

  const filteredCircles = useMemo(() => {
    const list =
      selectedChannelId === 'all_kerala'
        ? circlesState.circles
        : circlesState.circles.filter((c) => c.homeDistrictId === selectedChannelId);
    return [...list].sort((a, b) => b.weeklyPoints - a.weeklyPoints);
  }, [circlesState.circles, selectedChannelId]);

  const exemplaryStandings = useMemo(
    () => computeExemplaryStudyCircles(filteredCircles),
    [filteredCircles]
  );

  const districtTopLearners = useMemo(
    () => getDistrictTopLearners(selectedChannelId, 10),
    [selectedChannelId]
  );

  const interDistrictStandings = useMemo(
    () => computeInterDistrictStandings(circlesState.circles),
    [circlesState.circles]
  );

  const openCircle: StudyCircle | null = useMemo(
    () => circlesState.circles.find((c) => c.id === selectedCircleId) || null,
    [circlesState.circles, selectedCircleId]
  );

  // Auto-scroll Group Chat to bottom when opened or new messages arrive
  const openCircleMsgCount = openCircle?.chatMessages.length ?? 0;
  useEffect(() => {
    if (!selectedCircleId || circleTab !== 'chat') return;
    const el = groupChatScrollRef.current;
    if (!el) return;
    requestAnimationFrame(() => {
      el.scrollTop = el.scrollHeight;
    });
  }, [selectedCircleId, circleTab, openCircleMsgCount, groupChatDrawer]);

  const handleJoinCircle = (circle: StudyCircle) => {
    sound.unlockAudio();
    const res = joinStudyCircle(circle.id, {
      userId: myUserId,
      displayName: playerDisplayName,
      avatarEmblemId: playerAvatarId,
      regionLabel: playerRegionLabel,
      xp,
      completedLessons: completedSoloCount,
    });
    if (!res.ok) {
      sound.playError();
      onToast(res.errorMl || 'കൂട്ടായ്മയിൽ ചേരാൻ കഴിഞ്ഞില്ല.');
      return;
    }
    sound.playSuccess(2);
    setCirclesState(res.state);
    if (res.mode === 'applied') {
      onToast(`${circle.name} കൂട്ടായ്മയിലേക്ക് പ്രവേശന അപേക്ഷ അയച്ചു!`);
    } else {
      onToast(`${circle.name} പഠന കൂട്ടായ്മയിൽ അംഗമായി ചേർന്നു!`);
      setSelectedCircleId(circle.id);
    }
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);

    if (completedSoloCount < MIN_LESSONS_TO_CREATE_STUDY_GROUP) {
      sound.playError();
      setCreateError(
        `പുതിയ പഠന കൂട്ടായ്മ തുടങ്ങാൻ കുറഞ്ഞത് ${MIN_LESSONS_TO_CREATE_STUDY_GROUP} പാഠങ്ങൾ പൂർത്തിയാക്കണം (ഇപ്പോൾ: ${completedSoloCount}/${MIN_LESSONS_TO_CREATE_STUDY_GROUP}).`
      );
      return;
    }

    if (state.wallet.diamond < CREATE_STUDY_GROUP_DIAMOND_COST) {
      sound.playError();
      setCreateError(
        `പഠന കൂട്ടായ്മ തുടങ്ങാൻ ${CREATE_STUDY_GROUP_DIAMOND_COST} ഡയമണ്ടുകൾ ആവശ്യമാണ് (Wallet-ൽ: ${state.wallet.diamond}).`
      );
      return;
    }

    const res = createUserStudyCircle({
      name: newName,
      motto: newMotto,
      homeDistrictId: newDistrict,
      privacy: newPrivacy,
      minLessonsRequired: newMinLessons,
      emblemId: newEmblem,
      creator: {
        userId: myUserId,
        displayName: playerDisplayName,
        avatarEmblemId: playerAvatarId,
        regionLabel: playerRegionLabel,
        xp,
        completedLessons: completedSoloCount,
      },
      deductDiamondsAtomic: (cost) => {
        const tx = transactCurrency({
          action: 'create_study_group',
          deltaDiamond: -cost,
          meta: `study_group_${newName.trim().slice(0, 20)}`,
        });
        return tx.ok;
      },
    });

    if (!res.ok || !res.circle) {
      sound.playError();
      setCreateError(res.errorMl || 'പഠന കൂട്ടായ്മ രൂപീകരിക്കാൻ കഴിഞ്ഞില്ല.');
      return;
    }

    sound.playHoist();
    setCirclesState(res.state);
    setCreateOpen(false);
    setNewName('');
    setNewMotto('');
    setSelectedCircleId(res.circle.id);
    onToast(`"${res.circle.name}" പഠന കൂട്ടായ്മ വിജയകരമായി രൂപീകരിച്ചു! (-${CREATE_STUDY_GROUP_DIAMOND_COST} ഡയമണ്ട്)`);
  };

  // ==================== STUDY GROUP DETAILS VIEW (WITH UNIVERSAL ← തിരികെ BACK BUTTON) ====================
  if (openCircle) {
    const myMembership = openCircle.members.find((m) => m.userId === myUserId) || null;
    const isLeader = openCircle.createdByUserId === myUserId || myMembership?.role === 'leader';
    const isCoLeader = myMembership?.role === 'co_leader';
    const isElder = myMembership?.role === 'elder';
    const canReviewApps = isLeader || isCoLeader || isElder;
    const myRoleOrder = myMembership ? STUDY_GROUP_ROLE_META[myMembership.role].rankOrder : 0;
    const homeDist = getDistrictChannelInfo(openCircle.homeDistrictId);
    const privacyInfo = STUDY_GROUP_PRIVACY_META[openCircle.privacy];
    const sortedMembers = [...openCircle.members].sort(
      (a, b) =>
        STUDY_GROUP_ROLE_META[b.role].rankOrder - STUDY_GROUP_ROLE_META[a.role].rankOrder ||
        b.xp - a.xp
    );

    const invitableFriends = state.social.friends.filter(
      (f) => !openCircle.members.some((m) => m.userId === f.userId)
    );

    return (
      <div className="space-y-4">
        {/* Top Universal ← തിരികെ Bar */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setSelectedCircleId(null);
            }}
            className="min-h-[40px] px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>തിരികെ</span>
          </button>
          <span className="text-xs font-black text-emerald-900">
            {homeDist.nameMl} · {privacyInfo.labelMl}
          </span>
        </div>

        {/* Group Hero Header */}
        <div className="rounded-3xl bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-900 text-white p-4 sm:p-5 border-2 border-amber-400/70 space-y-3">
          <div className="flex items-center gap-3.5">
            <ProfileAvatarBadge
              avatarEmblemId={openCircle.emblemId}
              displayName={openCircle.name}
              rankTier={5}
              size="lg"
            />
            <div className="min-w-0 flex-1">
              <h2 className="text-base sm:text-xl font-black truncate">{openCircle.name}</h2>
              <p className="text-xs font-semibold text-emerald-100 mt-0.5">{openCircle.motto}</p>
              <p className="text-[11px] font-bold text-amber-300 mt-1 tabular-nums">
                {homeDist.nameMl} · {openCircle.members.length} അംഗങ്ങൾ · {openCircle.weeklyPoints.toLocaleString()} പോയിന്റ് · കുറഞ്ഞത് {openCircle.minLessonsRequired}+ പാഠം
              </p>
            </div>
          </div>

          {/* Join / Leave Action Bar (Strict 1-Group Rule) */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {!myMembership ? (
              <button
                type="button"
                onClick={() => handleJoinCircle(openCircle)}
                disabled={openCircle.privacy === 'closed'}
                className="min-h-[42px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-600 disabled:text-slate-300 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
              >
                {openCircle.privacy === 'closed' ? (
                  <>
                    <Lock className="w-4 h-4 shrink-0" />
                    <span>അടച്ചിട്ട കൂട്ടായ്മ</span>
                  </>
                ) : openCircle.privacy === 'apply' ? (
                  <>
                    <UserPlus className="w-4 h-4 shrink-0" />
                    <span>ചേരാൻ അപേക്ഷിക്കാം ({openCircle.minLessonsRequired}+ പാഠം)</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4 shrink-0" />
                    <span>കൂട്ടായ്മയിൽ ചേരാം ({openCircle.minLessonsRequired}+ പാഠം)</span>
                  </>
                )}
              </button>
            ) : (
              <>
                <span className="px-3 py-1.5 rounded-xl bg-white/15 text-amber-200 text-xs font-black">
                  നിങ്ങളുടെ പദവി: {STUDY_GROUP_ROLE_META[myMembership.role].labelMl}
                </span>
                {confirmLeaveCircleId === openCircle.id ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setCirclesState(leaveStudyCircle(openCircle.id, myUserId));
                        setConfirmLeaveCircleId(null);
                        setSelectedCircleId(null);
                        onToast(`${openCircle.name} കൂട്ടായ്മയിൽ നിന്ന് ഒഴിവായി. ഇനി മറ്റൊരു കൂട്ടായ്മയിൽ ചേരാം.`);
                      }}
                      className="min-h-[38px] px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black cursor-pointer"
                    >
                      ഉറപ്പാണ്, പുറത്തുകടക്കാം
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmLeaveCircleId(null)}
                      className="min-h-[38px] px-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold cursor-pointer"
                    >
                      വേണ്ട
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setConfirmLeaveCircleId(openCircle.id);
                    }}
                    className="min-h-[38px] px-3 rounded-xl bg-white/10 hover:bg-rose-500/80 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5 shrink-0" />
                    <span>കൂട്ടായ്മയിൽ നിന്ന് പുറത്തുകടക്കുക</span>
                  </button>
                )}
              </>
            )}
          </div>

          {/* Inner Tabs: Members / Safe Phrase Chat / Applications */}
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-black/25">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setCircleTab('members');
              }}
              className={`min-h-[40px] rounded-xl text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                circleTab === 'members' ? 'bg-amber-400 text-slate-950' : 'text-emerald-100 hover:bg-white/10'
              }`}
            >
              <Users className="w-3.5 h-3.5 shrink-0" />
              <span>അംഗങ്ങൾ ({openCircle.members.length})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setCircleTab('chat');
              }}
              className={`min-h-[40px] rounded-xl text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                circleTab === 'chat' ? 'bg-amber-400 text-slate-950' : 'text-emerald-100 hover:bg-white/10'
              }`}
            >
              <MessageCircle className="w-3.5 h-3.5 shrink-0" />
              <span>കൂട്ടായ്മ Chat</span>
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setCircleTab('applications');
              }}
              className={`min-h-[40px] rounded-xl text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                circleTab === 'applications' ? 'bg-amber-400 text-slate-950' : 'text-emerald-100 hover:bg-white/10'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5 shrink-0" />
              <span>അപേക്ഷ ({openCircle.pendingApplications.length})</span>
            </button>
          </div>
        </div>

        {/* COOPERATIVE WEEKLY SHARED STUDY GOAL CARD (🤝 കൂട്ടായ പഠന ലക്ഷ്യം · Monday 00:00 IST) */}
        {(() => {
          const goal = openCircle.weeklyGoal || {
            weekKey: currentWeekKey,
            targetLessons: WEEKLY_SHARED_GOAL_TARGET_LESSONS,
            completedLessons: 0,
          };
          const goalTarget = Math.max(1, goal.targetLessons || WEEKLY_SHARED_GOAL_TARGET_LESSONS);
          const goalCompleted = Math.max(0, goal.completedLessons || 0);
          const goalPct = Math.min(100, Math.round((goalCompleted / goalTarget) * 100));
          const goalReached = goalCompleted >= goalTarget;

          return (
            <div className="rounded-2xl border-2 border-emerald-200 bg-gradient-to-br from-white via-emerald-50/40 to-amber-50/50 p-4 space-y-3 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-black text-emerald-950 flex items-center gap-1.5">
                    <Target className="w-4 h-4 text-emerald-700 shrink-0" />
                    <span>കൂട്ടായ പഠന ലക്ഷ്യം</span>
                  </p>
                  <p className="text-[11px] font-semibold text-slate-600 mt-0.5">
                    ആഴ്ച: {currentWeekKey} · തിങ്കളാഴ്ച 12:00 AM IST പുതുക്കും
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-xl bg-emerald-100 text-emerald-950 text-xs font-black tabular-nums">
                  {goalCompleted} / {goalTarget} പാഠങ്ങൾ ({goalPct}%)
                </span>
              </div>

              <div className="h-2.5 rounded-full bg-slate-200 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    goalReached
                      ? 'bg-gradient-to-r from-emerald-500 to-amber-400'
                      : 'bg-emerald-600'
                  }`}
                  style={{ width: `${goalPct}%` }}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[11px] font-black text-slate-700">
                  <span className="inline-flex items-center gap-1">
                    <SilverCoinSvg className="w-4 h-4 shrink-0" />
                    +{WEEKLY_SHARED_GOAL_SILVER_REWARD} വെള്ളി
                  </span>
                  <span className="text-slate-400">·</span>
                  <span className="inline-flex items-center gap-1">
                    <GoldCoinSvg className="w-4 h-4 shrink-0" />
                    +{WEEKLY_SHARED_GOAL_GOLD_REWARD} സ്വർണ്ണം
                  </span>
                </div>

                {myMembership ? (
                  <div className="flex flex-wrap items-center gap-2">
                    {!goalReached && (
                      <button
                        type="button"
                        onClick={() => {
                          sound.playPop();
                          setCirclesState(recordWeeklyStudyContribution(openCircle.id, 1));
                          onToast('ഇന്നത്തെ പഠന പങ്കാളിത്തം (+1 പാഠം) കൂട്ടായ ലക്ഷ്യത്തിൽ ചേർത്തു!');
                        }}
                        className="min-h-[36px] px-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5 shrink-0" />
                        <span>+1 പഠന പങ്കാളിത്തം ചേർക്കാം</span>
                      </button>
                    )}

                    {goalReached &&
                      (claimedWeeklyThisWeek ? (
                        <span className="min-h-[36px] px-3 rounded-xl bg-emerald-100 border border-emerald-300 text-emerald-900 text-xs font-black inline-flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 shrink-0" />
                          <span>ഈ ആഴ്ചയിലെ സമ്മാനം സ്വീകരിച്ചു</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            sound.unlockAudio();
                            const res = claimWeeklyGoalReward(openCircle.id, myUserId);
                            if (!res.ok) {
                              sound.playError();
                              onToast(res.errorMl || 'സമ്മാനം സ്വീകരിക്കാൻ കഴിഞ്ഞില്ല.');
                              return;
                            }
                            transactCurrency({
                              action: 'study_group_weekly_goal',
                              deltaSilver: WEEKLY_SHARED_GOAL_SILVER_REWARD,
                              deltaGold: WEEKLY_SHARED_GOAL_GOLD_REWARD,
                              meta: res.weekKey,
                            });
                            sound.playRewardCelebration('normal');
                            setCirclesState(res.state);
                            onToast(
                              `കൂട്ടായ പഠന ലക്ഷ്യം പൂർത്തിയായി! +${WEEKLY_SHARED_GOAL_SILVER_REWARD} വെള്ളിയും +${WEEKLY_SHARED_GOAL_GOLD_REWARD} സ്വർണ്ണവും ലഭിച്ചു!`
                            );
                          }}
                          className="min-h-[38px] px-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
                        >
                          <Gift className="w-4 h-4 shrink-0" />
                          <span>ആഴ്ചയിലെ സമ്മാനം സ്വീകരിക്കാം</span>
                        </button>
                      ))}
                  </div>
                ) : (
                  <span className="text-[11px] font-bold text-slate-500">
                    അംഗമാകുമ്പോൾ ഈ ലക്ഷ്യത്തിൽ പങ്കാളിയാകാം
                  </span>
                )}
              </div>
            </div>
          );
        })()}

        {/* SUB-TAB A: 4-TIER HIERARCHY MEMBERS + ROLE CONTROLS + INVITE FRIENDS */}
        {circleTab === 'members' && (
          <div className="space-y-3">
            {sortedMembers.map((member) => {
              const roleMeta = STUDY_GROUP_ROLE_META[member.role];
              const isSelfRow = member.userId === myUserId;
              const targetOrder = roleMeta.rankOrder;
              const canPromote =
                !isSelfRow &&
                ((isLeader && member.role !== 'co_leader' && member.role !== 'leader') ||
                  (isCoLeader && member.role === 'member'));
              const canDemote =
                !isSelfRow &&
                member.userId !== openCircle.createdByUserId &&
                ((isLeader && (member.role === 'co_leader' || member.role === 'elder')) ||
                  (isCoLeader && member.role === 'elder'));
              const canKick =
                !isSelfRow &&
                member.userId !== openCircle.createdByUserId &&
                myRoleOrder >= 3 &&
                myRoleOrder > targetOrder;

              const nextPromoteRole: StudyCircleRole =
                member.role === 'member' ? 'elder' : 'co_leader';
              const nextDemoteRole: StudyCircleRole =
                member.role === 'co_leader' ? 'elder' : 'member';

              return (
                <div
                  key={member.userId}
                  className="rounded-2xl border border-slate-200 bg-white p-3 flex flex-wrap items-center justify-between gap-2.5 shadow-2xs"
                >
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      const peer = buildDeterministicPeerFromSummary({
                        userId: member.userId,
                        displayName: member.displayName,
                        regionLabel: member.regionLabel,
                        xp: member.xp,
                        completedLessons: member.completedLessons,
                        avatarEmblemId: member.avatarEmblemId,
                      });
                      onInspectPeer(peer);
                    }}
                    className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer group"
                  >
                    <ProfileAvatarBadge
                      avatarEmblemId={member.avatarEmblemId}
                      displayName={member.displayName}
                      rankTier={computePlayerRank(member.xp, member.completedLessons).current.tier}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-black text-slate-900 truncate group-hover:text-emerald-800">
                        {member.displayName} {isSelfRow ? '(നിങ്ങൾ)' : ''}
                      </p>
                      <p className="text-[11px] font-semibold text-slate-500 truncate tabular-nums">
                        {roleMeta.labelMl} · {member.completedLessons}/62 പാഠങ്ങൾ · {member.xp} XP
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                    <span
                      className={`px-2 py-0.5 rounded-lg border text-[10px] font-black inline-flex items-center gap-1 ${roleMeta.badgeTone}`}
                    >
                      {member.role === 'leader' ? (
                        <Crown className="w-3 h-3 shrink-0" />
                      ) : member.role === 'co_leader' ? (
                        <Award className="w-3 h-3 shrink-0" />
                      ) : member.role === 'elder' ? (
                        <Star className="w-3 h-3 shrink-0" />
                      ) : null}
                      <span>{roleMeta.labelMl}</span>
                    </span>

                    {canPromote && (
                      <button
                        type="button"
                        onClick={() => {
                          const r = setStudyCircleMemberRole(openCircle.id, member.userId, nextPromoteRole, myUserId);
                          if (r.ok) {
                            sound.playPop();
                            setCirclesState(r.state);
                            onToast(`${member.displayName}-ന് ${STUDY_GROUP_ROLE_META[nextPromoteRole].labelMl} പദവി നൽകി.`);
                          } else {
                            sound.playError();
                            onToast(r.errorMl || 'പദവി മാറ്റാൻ കഴിഞ്ഞില്ല.');
                          }
                        }}
                        className="min-h-[32px] px-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 text-[10px] font-black inline-flex items-center gap-1 cursor-pointer"
                      >
                        <ChevronUp className="w-3 h-3" />
                        <span>ഉയർത്താം</span>
                      </button>
                    )}

                    {canDemote && (
                      <button
                        type="button"
                        onClick={() => {
                          const r = setStudyCircleMemberRole(openCircle.id, member.userId, nextDemoteRole, myUserId);
                          if (r.ok) {
                            sound.playClick();
                            setCirclesState(r.state);
                            onToast(`${member.displayName}-ന്റെ പദവി ${STUDY_GROUP_ROLE_META[nextDemoteRole].labelMl} ആക്കി.`);
                          }
                        }}
                        className="min-h-[32px] px-2 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-[10px] font-black inline-flex items-center gap-1 cursor-pointer"
                      >
                        <ChevronDown className="w-3 h-3" />
                        <span>താഴ്ത്താം</span>
                      </button>
                    )}

                    {canKick && (
                      <button
                        type="button"
                        onClick={() => {
                          const r = kickStudyCircleMember(openCircle.id, member.userId, myUserId);
                          if (r.ok) {
                            sound.playClick();
                            setCirclesState(r.state);
                            onToast(`${member.displayName}-നെ കൂട്ടായ്മയിൽ നിന്ന് നീക്കി.`);
                          }
                        }}
                        className="min-h-[32px] px-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 text-[10px] font-black inline-flex items-center gap-1 cursor-pointer"
                      >
                        <UserMinus className="w-3 h-3" />
                        <span>നീക്കാം</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Invite Friends to Study Group */}
            {myMembership && invitableFriends.length > 0 && (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-3.5 space-y-2">
                <p className="text-xs font-black text-emerald-950">സുഹൃത്തുക്കളെ കൂട്ടായ്മയിലേക്ക് ക്ഷണിക്കാം</p>
                <div className="flex flex-wrap gap-2">
                  {invitableFriends.slice(0, 6).map((fr) => (
                    <button
                      key={fr.userId}
                      type="button"
                      onClick={() => {
                        sound.playPop();
                        const peer = buildDeterministicPeerFromSummary({
                          userId: fr.userId,
                          displayName: fr.displayName,
                          xp: fr.xp,
                          completedLessons: Math.max(MIN_LESSONS_TO_JOIN_STUDY_GROUP, fr.completedLessons ?? 0),
                        });
                        setCirclesState(addPeerToStudyCircle(openCircle.id, peer));
                        onToast(`${fr.displayName}-നെ കൂട്ടായ്മയിലേക്ക് ചേർത്തു!`);
                      }}
                      className="min-h-[36px] px-3 rounded-xl bg-white hover:bg-emerald-100 border border-emerald-200 text-emerald-950 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <UserPlus className="w-3.5 h-3.5 text-emerald-700" />
                      <span>{fr.displayName}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* SUB-TAB B: FULL MESSENGER-GRADE STUDY GROUP / CLAN CHAT (THEMES, 30-DAY LOG, POSITIVE REACTIONS, OFFICIAL QUIZZES, ZERO OS KEYBOARD) */}
        {circleTab === 'chat' && (() => {
          const theme = groupChatPrefs.theme;
          const headerCls =
            theme === 'green'
              ? 'bg-[#075E54] text-white'
              : theme === 'pink'
              ? 'bg-gradient-to-r from-pink-600 via-fuchsia-600 to-purple-600 text-white'
              : 'bg-[#2C6BED] text-white';
          const wallCls =
            theme === 'green'
              ? 'bg-[#ECE5DD]'
              : theme === 'pink'
              ? 'bg-[#FFF9FC]'
              : 'bg-[#F4F7FB]';
          const sentBubbleCls =
            theme === 'green'
              ? 'rounded-2xl rounded-tr-xs bg-[#D9FDD3] text-slate-900 border border-emerald-200/80'
              : theme === 'pink'
              ? 'rounded-3xl rounded-br-md bg-gradient-to-br from-pink-500 via-fuchsia-500 to-purple-600 text-white'
              : 'rounded-2xl rounded-br-xs bg-[#2C6BED] text-white';
          const recvBubbleCls =
            theme === 'green'
              ? 'rounded-2xl rounded-tl-xs bg-white text-slate-900 border border-slate-200/80'
              : theme === 'pink'
              ? 'rounded-3xl rounded-bl-md bg-slate-100 text-slate-900 border border-slate-200/70'
              : 'rounded-2xl rounded-bl-xs bg-slate-200/85 text-slate-900';

          const userWallPosts = loadUserWallPosts().slice(0, 5);

          return (
            <div className="relative rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm flex flex-col">
              {/* Themed Group Messenger Header with Settings Gear (⚙️) */}
              <div className={`px-3.5 py-2.5 flex items-center justify-between gap-2 ${headerCls}`}>
                <div className="flex items-center gap-2 min-w-0">
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-black truncate">{openCircle.name} · ചാറ്റ്</p>
                    <p className="text-[10px] font-bold opacity-85 truncate">
                      {openCircle.members.length} അംഗങ്ങൾ · {getDisappearingShortLabelMl(groupChatPrefs.disappearingDuration)} ഓട്ടോ-മായൽ
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setGroupChatSettingsOpen(true);
                  }}
                  aria-label="കൂട്ടായ്മ ചാറ്റ് സെറ്റിംഗ്സ്"
                  className="w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 inline-flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <Settings className="w-4 h-4" />
                </button>
              </div>

              {/* Scrollable Themed Message Stream */}
              <div
                ref={groupChatScrollRef}
                onClick={() => {
                  if (groupChatDrawer !== 'none') setGroupChatDrawer('none');
                  if (groupReactionMsgId) setGroupReactionMsgId(null);
                }}
                className={`p-3.5 space-y-3 min-h-[240px] max-h-[360px] overflow-y-auto ${wallCls}`}
              >
                <div className="mx-auto max-w-sm rounded-full bg-white/85 border border-slate-200/80 px-3 py-1 text-[10px] font-bold text-slate-600 flex items-center justify-center gap-1.5 shadow-2xs">
                  <Clock className="w-3 h-3 text-emerald-700 shrink-0" />
                  <span>
                    ഡിസപ്പിയറിംഗ്: {getDisappearingShortLabelMl(groupChatPrefs.disappearingDuration)} · കൂട്ടായ്മ ഇടപാട് & ചാറ്റ് ലോഗ്
                  </span>
                </div>

                {openCircle.chatMessages.length === 0 ? (
                  <p className="text-xs font-semibold text-slate-600 text-center py-8">
                    ഇതുവരെ സന്ദേശങ്ങളില്ല — താഴെയുള്ള കീബോർഡ് തൊട്ട് സലാം ചൊല്ലി തുടങ്ങാം!
                  </p>
                ) : (
                  openCircle.chatMessages.map((msg) => {
                    if (msg.isSystemLog) {
                      return (
                        <div key={msg.id} className="flex justify-center">
                          <div className="max-w-[90%] rounded-2xl bg-white/90 border border-slate-200 px-3 py-2 text-center shadow-2xs space-y-0.5">
                            {msg.actionBadgeMl && (
                              <p className="text-[10px] font-black text-emerald-800">{msg.actionBadgeMl}</p>
                            )}
                            <p className="text-[11px] font-semibold text-slate-700">{msg.phraseLabelMl}</p>
                            <p className="text-[9px] font-bold text-slate-400 tabular-nums">
                              {formatSingleFeedTimestamp(msg.sentAt)}
                              {msg.expiresAt ? ` · ${formatAutoExpireRemainingMl(msg.expiresAt)}` : ''}
                            </p>
                          </div>
                        </div>
                      );
                    }

                    const mine = msg.authorUserId === myUserId;
                    const deliveryState = computeMessageDeliveryState(
                      { sentAt: msg.sentAt },
                      groupTickNowMs,
                      groupChatPrefs.readReceiptsEnabled
                    );

                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
                      >
                        {groupReactionMsgId === msg.id && (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="mb-1 inline-flex items-center gap-1 rounded-full bg-white border border-slate-200 shadow-lg px-2 py-1 z-10"
                          >
                            {CHAT_POSITIVE_REACTIONS.map((em: ChatPositiveReactionEmoji) => (
                              <button
                                key={em}
                                type="button"
                                onClick={() => {
                                  sound.playPop();
                                  setCirclesState(
                                    toggleStudyGroupMessageReaction(openCircle.id, msg.id, em)
                                  );
                                  setGroupReactionMsgId(null);
                                }}
                                className={`w-7 h-7 rounded-full text-base inline-flex items-center justify-center cursor-pointer transition-transform hover:scale-125 active:scale-95 ${
                                  msg.myReaction === em ? 'bg-emerald-100 ring-2 ring-emerald-500' : 'hover:bg-slate-100'
                                }`}
                              >
                                {em}
                              </button>
                            ))}
                          </div>
                        )}

                        <div className={`relative flex items-end gap-1 max-w-[88%] ${mine ? 'flex-row' : 'flex-row-reverse'}`}>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              sound.playClick();
                              setGroupReactionMsgId((prev) => (prev === msg.id ? null : msg.id));
                            }}
                            aria-label="പോസിറ്റീവ് റിയാക്ഷൻ ചേർക്കുക"
                            className="w-6 h-6 rounded-full bg-white/85 hover:bg-white border border-slate-200 text-slate-500 hover:text-emerald-700 inline-flex items-center justify-center shrink-0 cursor-pointer mb-1"
                          >
                            <SmilePlus className="w-3.5 h-3.5" />
                          </button>

                          <div
                            onPointerDown={() => startGroupLongPress(msg.id)}
                            onPointerUp={cancelGroupLongPress}
                            onPointerLeave={cancelGroupLongPress}
                            onPointerCancel={cancelGroupLongPress}
                            onContextMenu={(e) => {
                              e.preventDefault();
                              setGroupReactionMsgId(msg.id);
                            }}
                            className={`relative px-3.5 py-2.5 shadow-2xs space-y-1 select-none ${
                              mine ? sentBubbleCls : recvBubbleCls
                            }`}
                          >
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                sound.playClick();
                                const peer = buildDeterministicPeerFromSummary({
                                  userId: msg.authorUserId,
                                  displayName: msg.authorName,
                                  avatarEmblemId: msg.authorAvatarId,
                                });
                                onInspectPeer(peer);
                              }}
                              className={`text-[10px] font-black hover:underline cursor-pointer ${
                                mine
                                  ? theme === 'green'
                                    ? 'text-emerald-900'
                                    : 'text-amber-200'
                                  : theme === 'pink'
                                  ? 'text-pink-700'
                                  : theme === 'blue'
                                  ? 'text-blue-800'
                                  : 'text-emerald-800'
                              }`}
                            >
                              {msg.authorName} · {STUDY_GROUP_ROLE_META[msg.authorRole].labelMl}
                            </button>

                            {msg.actionBadgeMl && (
                              <span
                                className={`block w-fit text-[10px] font-black px-2 py-0.5 rounded-lg ${
                                  mine
                                    ? theme === 'green'
                                      ? 'bg-emerald-700/15 text-emerald-950'
                                      : 'bg-white/20 text-white'
                                    : 'bg-amber-100 text-amber-950'
                                }`}
                              >
                                {msg.actionBadgeMl}
                              </span>
                            )}

                            {msg.arabicScript && (
                              <p
                                className={`text-sm font-black leading-relaxed text-right ${
                                  mine && theme !== 'green' ? 'text-amber-100' : 'text-emerald-950'
                                }`}
                              >
                                <bdi dir="rtl" lang="ar">{msg.arabicScript}</bdi>
                              </p>
                            )}

                            <p
                              className={`text-xs font-bold leading-snug ${
                                mine && theme !== 'green' ? 'text-white' : 'text-slate-900'
                              }`}
                            >
                              {msg.phraseLabelMl}
                            </p>

                            <div className={`flex items-center gap-1.5 pt-0.5 ${mine ? 'justify-end' : 'justify-start'}`}>
                              <span
                                className={`text-[9px] font-bold tabular-nums ${
                                  mine && theme !== 'green' ? 'text-white/80' : 'text-slate-400'
                                }`}
                              >
                                {formatSingleFeedTimestamp(msg.sentAt)}
                                {msg.expiresAt ? ` · ${formatAutoExpireRemainingMl(msg.expiresAt)}` : ''}
                              </span>
                              {mine && (
                                <ChatTickReceipt
                                  theme={theme}
                                  state={deliveryState}
                                  onDarkBubble={theme !== 'green'}
                                />
                              )}
                            </div>

                            {msg.myReaction && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setGroupReactionMsgId(msg.id);
                                }}
                                aria-label="റിയാക്ഷൻ മാറ്റുക"
                                className={`absolute -bottom-2.5 ${mine ? 'left-2' : 'right-2'} px-1.5 py-0.5 rounded-full bg-white border border-slate-200 shadow-xs text-xs leading-none cursor-pointer`}
                              >
                                {msg.myReaction}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Zero-OS-Keyboard Bottom Composer Bar with (+) Group Actions & Safe Keyboard Button */}
              <div className="border-t border-slate-200 bg-white px-2.5 py-2 flex items-center gap-2 shrink-0 select-none">
                <button
                  type="button"
                  disabled={!myMembership}
                  onClick={() => {
                    sound.playClick();
                    setGroupPlusPanel('grid');
                    setGroupChatDrawer((prev) => (prev === 'plus' ? 'none' : 'plus'));
                  }}
                  aria-label="കൂട്ടായ്മ ചാറ്റ് ആക്ഷനുകൾ (+)"
                  className={`w-10 h-10 rounded-full inline-flex items-center justify-center shrink-0 transition-all cursor-pointer disabled:opacity-40 ${
                    groupChatDrawer === 'plus'
                      ? 'bg-slate-900 text-white rotate-45'
                      : theme === 'pink'
                      ? 'bg-pink-100 hover:bg-pink-200 text-pink-700'
                      : theme === 'blue'
                      ? 'bg-blue-100 hover:bg-blue-200 text-blue-700'
                      : 'bg-emerald-100 hover:bg-emerald-200 text-emerald-800'
                  }`}
                >
                  <Plus className="w-5 h-5 stroke-[2.6]" />
                </button>

                <button
                  type="button"
                  disabled={!myMembership}
                  onClick={() => {
                    sound.playClick();
                    setGroupChatDrawer((prev) => (prev === 'keyboard' ? 'none' : 'keyboard'));
                  }}
                  className="flex-1 min-h-[40px] px-3.5 rounded-full bg-slate-100 hover:bg-emerald-50 disabled:opacity-50 border border-slate-300 text-left flex items-center justify-between gap-2 cursor-pointer transition-colors"
                >
                  <span className="text-xs font-bold text-slate-600 truncate">
                    {myMembership
                      ? groupChatDrawer === 'keyboard'
                        ? 'താഴെ നിന്ന് കൂട്ടായ്മ സന്ദേശം തൊട്ട് അയക്കുക...'
                        : 'കൂട്ടായ്മയിൽ സന്ദേശം അയക്കാൻ ഇവിടെ തൊടുക...'
                      : 'Chat അയക്കാൻ ആദ്യം ഈ പഠന കൂട്ടായ്മയിൽ അംഗമാകുക'}
                  </span>
                  <Keyboard
                    className={`w-4 h-4 shrink-0 ${
                      groupChatDrawer === 'keyboard' ? 'text-emerald-700' : 'text-slate-500'
                    }`}
                  />
                </button>
              </div>

              {/* Slide-Up (+) Group Actions Sheet — Strictly Official Game Quizzes, Study Doubt, Post Share */}
              {groupChatDrawer === 'plus' && myMembership && (
                <div className="bg-white border-t-2 border-slate-200 p-3 space-y-2.5 shrink-0 select-none">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {groupPlusPanel !== 'grid' && (
                        <button
                          type="button"
                          onClick={() => {
                            sound.playClick();
                            setGroupPlusPanel('grid');
                          }}
                          className="px-2 py-1 rounded-lg bg-slate-100 text-[10px] font-black text-slate-700 cursor-pointer"
                        >
                          ← തിരികെ
                        </button>
                      )}
                      <span className="text-xs font-black text-slate-900">
                        {groupPlusPanel === 'grid' && 'കൂട്ടായ്മ ആക്ഷനുകൾ (+)'}
                        {groupPlusPanel === 'quiz_pick' && 'ഔദ്യോഗിക ഗെയിം ക്വിസ് ചോദിക്കുക'}
                        {groupPlusPanel === 'post_pick' && 'പോസ്റ്റ് കൂട്ടായ്മയിൽ പങ്കുവെക്കുക'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setGroupChatDrawer('none');
                      }}
                      aria-label="അടയ്ക്കുക"
                      className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 inline-flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {groupPlusPanel === 'grid' && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          setGroupPlusPanel('quiz_pick');
                        }}
                        className="rounded-2xl border border-indigo-200 bg-indigo-50/80 hover:bg-indigo-100 p-2.5 text-left space-y-1 cursor-pointer"
                      >
                        <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
                          <HelpCircle className="w-4 h-4" />
                        </div>
                        <p className="text-[11px] font-black text-indigo-950 leading-tight">
                          ഔദ്യോഗിക ഗെയിം ക്വിസ്
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          sound.playPop();
                          const r = sendStudyGroupActionMessage(
                            openCircle.id,
                            {
                              userId: myUserId,
                              displayName: playerDisplayName,
                              avatarId: playerAvatarId,
                              role: myMembership.role,
                            },
                            {
                              actionBadgeMl: '💡 പഠന സംശയം',
                              phraseLabelMl:
                                'പാഠഭാഗത്തിലെ ഒരു സംശയം പങ്കുവെക്കുന്നു — കൂട്ടായ്മയിലെ സുഹൃത്തുക്കൾ ഒരു സൂചന തരാമോ?',
                            }
                          );
                          if (r.ok) setCirclesState(r.state);
                          setGroupChatDrawer('none');
                        }}
                        className="rounded-2xl border border-teal-200 bg-teal-50/80 hover:bg-teal-100 p-2.5 text-left space-y-1 cursor-pointer"
                      >
                        <div className="w-8 h-8 rounded-xl bg-teal-600 text-white flex items-center justify-center">
                          <MessageSquarePlus className="w-4 h-4" />
                        </div>
                        <p className="text-[11px] font-black text-teal-950 leading-tight">
                          പഠന സംശയം ചോദിക്കുക
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          setGroupPlusPanel('post_pick');
                        }}
                        className="rounded-2xl border border-orange-200 bg-orange-50/80 hover:bg-orange-100 p-2.5 text-left space-y-1 cursor-pointer"
                      >
                        <div className="w-8 h-8 rounded-xl bg-orange-500 text-white flex items-center justify-center">
                          <FileText className="w-4 h-4" />
                        </div>
                        <p className="text-[11px] font-black text-orange-950 leading-tight">
                          പോസ്റ്റ് / നേട്ടം ഷെയർ
                        </p>
                      </button>
                    </div>
                  )}

                  {groupPlusPanel === 'quiz_pick' && (
                    <div className="space-y-1.5 max-h-44 overflow-y-auto">
                      {QUIZ_HELP_TOPICS.map((topic) => (
                        <button
                          key={topic.id}
                          type="button"
                          onClick={() => {
                            sound.playPop();
                            const r = sendStudyGroupActionMessage(
                              openCircle.id,
                              {
                                userId: myUserId,
                                displayName: playerDisplayName,
                                avatarId: playerAvatarId,
                                role: myMembership.role,
                              },
                              {
                                actionBadgeMl: `❓ ഗെയിം ക്വിസ് · ${topic.titleMl}`,
                                phraseLabelMl: topic.questionHintMl,
                              }
                            );
                            if (r.ok) setCirclesState(r.state);
                            setGroupChatDrawer('none');
                          }}
                          className="w-full rounded-xl bg-indigo-50/70 hover:bg-indigo-100 border border-indigo-200 px-3 py-2 text-left cursor-pointer space-y-0.5"
                        >
                          <p className="text-[11px] font-black text-indigo-950">{topic.titleMl}</p>
                          <p className="text-[10px] font-semibold text-slate-600 line-clamp-2">
                            {topic.questionHintMl}
                          </p>
                        </button>
                      ))}
                    </div>
                  )}

                  {groupPlusPanel === 'post_pick' && (
                    <div className="space-y-1.5 max-h-44 overflow-y-auto">
                      {userWallPosts.length === 0 ? (
                        <button
                          type="button"
                          onClick={() => {
                            sound.playPop();
                            const r = sendStudyGroupActionMessage(
                              openCircle.id,
                              {
                                userId: myUserId,
                                displayName: playerDisplayName,
                                avatarId: playerAvatarId,
                                role: myMembership.role,
                              },
                              {
                                actionBadgeMl: '📝 പഠന നേട്ടം പങ്കുവെച്ചു',
                                phraseLabelMl: `${playerDisplayName} ഇന്നത്തെ പാഠങ്ങളും ക്വിസുകളും പൂർത്തിയാക്കി! എല്ലാവർക്കും ആശംസകൾ.`,
                              }
                            );
                            if (r.ok) setCirclesState(r.state);
                            setGroupChatDrawer('none');
                          }}
                          className="w-full rounded-xl bg-orange-50 hover:bg-orange-100 border border-orange-200 px-3 py-2.5 text-left text-xs font-black text-orange-950 cursor-pointer"
                        >
                          📝 എന്റെ ഇന്നത്തെ പഠന നേട്ടം കൂട്ടായ്മയിൽ പങ്കുവെക്കാം
                        </button>
                      ) : (
                        userWallPosts.map((post) => (
                          <button
                            key={post.id}
                            type="button"
                            onClick={() => {
                              sound.playPop();
                              const r = sendStudyGroupActionMessage(
                                openCircle.id,
                                {
                                  userId: myUserId,
                                  displayName: playerDisplayName,
                                  avatarId: playerAvatarId,
                                  role: myMembership.role,
                                },
                                {
                                  actionBadgeMl: '📝 ഷെയർ ചെയ്ത പോസ്റ്റ്',
                                  phraseLabelMl: `"${post.headlineMl}" — ${post.sublineMl}`,
                                }
                              );
                              if (r.ok) setCirclesState(r.state);
                              setGroupChatDrawer('none');
                            }}
                            className="w-full rounded-xl bg-orange-50/70 hover:bg-orange-100 border border-orange-200 px-3 py-2 text-left cursor-pointer space-y-0.5"
                          >
                            <p className="text-[11px] font-black text-orange-950 line-clamp-1">
                              {post.headlineMl}
                            </p>
                            <p className="text-[10px] font-semibold text-slate-600 line-clamp-1">
                              {post.sublineMl}
                            </p>
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Slide-Up Categorized Safe Chat Keyboard */}
              {groupChatDrawer === 'keyboard' && myMembership && (
                <SafeChatPhraseKeyboard
                  mode="study_group"
                  disabled={!myMembership}
                  lastIncomingPresetId={(() => {
                    const last = [...openCircle.chatMessages]
                      .reverse()
                      .find((m) => !m.isSystemLog && m.authorUserId !== myUserId);
                    if (!last) return undefined;
                    const txt = `${last.arabicScript || ''} ${last.phraseLabelMl || ''}`;
                    if (txt.includes('السَّلَامُ عَلَيْكُمْ') || txt.includes('ٱلسَّلَامُ عَلَيْكُمْ')) {
                      return 'greet_salam_q';
                    }
                    const matched = STUDY_GROUP_CHAT_PHRASES.find(
                      (p) =>
                        p.labelMl === last.phraseLabelMl ||
                        (p.arabicScript && p.arabicScript === last.arabicScript)
                    );
                    return matched?.id;
                  })()}
                  headerLabelMl="സുരക്ഷിത കൂട്ടായ്മ കീബോർഡ് — അയക്കാൻ തൊടുക"
                  headerHintMl="പഠന കൂട്ടായ്മ"
                  onClose={() => setGroupChatDrawer('none')}
                  onSelectPhrase={(item) => {
                    if (!myMembership) return;
                    const res = sendStudyGroupPhraseMessage(openCircle.id, item.id, {
                      userId: myUserId,
                      displayName: playerDisplayName,
                      avatarId: playerAvatarId,
                      role: myMembership.role,
                    });
                    if (res.ok) setCirclesState(res.state);
                  }}
                />
              )}

              {/* Chat Settings Overlay (Themes: ഗ്രീൻ / പിങ്ക് / നീല + Disappearing Timer + Read Ticks) */}
              {groupChatSettingsOpen && (
                <ChatSettingsSheet
                  prefs={groupChatPrefs}
                  onChangePrefs={handleUpdateGroupChatPrefs}
                  onClose={() => setGroupChatSettingsOpen(false)}
                />
              )}
            </div>
          );
        })()}

        {/* SUB-TAB C: JOIN APPLICATIONS (APPROVE / REJECT) */}
        {circleTab === 'applications' && (
          <div className="space-y-2.5">
            {openCircle.pendingApplications.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-xs font-bold text-slate-500">
                ഇപ്പോൾ പുതിയ പ്രവേശന അപേക്ഷകൾ ഒന്നുമില്ല.
              </div>
            ) : (
              openCircle.pendingApplications.map((app) => (
                <div
                  key={app.id}
                  className="rounded-2xl border border-slate-200 bg-white p-3.5 flex flex-wrap items-center justify-between gap-2.5"
                >
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      const peer = buildDeterministicPeerFromSummary({
                        userId: app.userId,
                        displayName: app.displayName,
                        regionLabel: app.regionLabel,
                        xp: app.xp,
                        completedLessons: app.completedLessons,
                        avatarEmblemId: app.avatarEmblemId,
                      });
                      onInspectPeer(peer);
                    }}
                    className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer group"
                  >
                    <ProfileAvatarBadge
                      avatarEmblemId={app.avatarEmblemId}
                      displayName={app.displayName}
                      rankTier={computePlayerRank(app.xp, app.completedLessons).current.tier}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-black text-slate-900 group-hover:text-emerald-700 truncate">
                        {app.displayName}
                      </p>
                      <p className="text-[11px] font-semibold text-slate-500">
                        {app.regionLabel} · {app.completedLessons}/62 പാഠങ്ങൾ · {app.xp} XP
                      </p>
                    </div>
                  </button>

                  {canReviewApps ? (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          const r = reviewStudyCircleApplication(openCircle.id, app.id, 'approve', myUserId);
                          if (r.ok) {
                            sound.playSuccess(2);
                            setCirclesState(r.state);
                            onToast(`${app.displayName}-നെ കൂട്ടായ്മയിൽ അംഗീകരിച്ചു!`);
                          }
                        }}
                        className="min-h-[36px] px-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>അംഗീകരിക്കാം</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const r = reviewStudyCircleApplication(openCircle.id, app.id, 'reject', myUserId);
                          if (r.ok) {
                            sound.playClick();
                            setCirclesState(r.state);
                            onToast(`${app.displayName}-ന്റെ അപേക്ഷ നിരസിച്ചു.`);
                          }
                        }}
                        className="min-h-[36px] px-3 rounded-xl bg-slate-100 hover:bg-rose-100 text-slate-700 hover:text-rose-800 text-xs font-black inline-flex items-center gap-1 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>നിരസിക്കുക</span>
                      </button>
                    </div>
                  ) : (
                    <span className="text-[11px] font-bold text-amber-800">പരിശോധനയിലാണ്</span>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>
    );
  }

  // ==================== MAIN REGIONAL CHANNELS & STUDY GROUPS HUB ====================
  return (
    <div className="space-y-4">
      {/* 15 Regional District Channel Switcher Header */}
      <div className="rounded-2xl border border-emerald-200 bg-white p-4 space-y-3 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="min-w-0">
            <p className="text-[11px] font-extrabold text-emerald-700 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span>ജില്ലാ വേദികൾ · 14 ജില്ലകൾ + പ്രവാസി കൂട്ടായ്മ</span>
            </p>
            <h2 className="text-base sm:text-lg font-black text-slate-900 mt-0.5 truncate">
              {selectedChannel.nameMl}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setChannelPickerOpen((v) => !v);
              }}
              className="min-h-[40px] px-2.5 sm:px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
              <span>ജില്ല മാറ്റാം</span>
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                if (myActiveCircle) {
                  onToast(
                    `നിങ്ങൾ നിലവിൽ "${myActiveCircle.name}" പഠന കൂട്ടായ്മയിൽ അംഗമാണ് (1 കൂട്ടായ്മ നിയമം). പുതിയത് തുടങ്ങാൻ ആദ്യം അതിൽ നിന്ന് പുറത്തുകടക്കാം.`
                  );
                  return;
                }
                setCreateError(null);
                setCreateOpen(true);
              }}
              className="min-h-[40px] px-2.5 sm:px-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span>പുതിയ കൂട്ടായ്മ</span>
            </button>
          </div>
        </div>

        {/* Expandable 15 Regional District + General Kerala Channel Picker */}
        {channelPickerOpen && (
          <div className="pt-2 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {DISTRICT_CHANNELS.map((ch) => {
              const active = ch.id === selectedChannelId;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => handleSelectChannel(ch.id)}
                  className={`min-h-[38px] px-2.5 rounded-xl text-xs font-bold text-left transition-colors cursor-pointer truncate ${
                    active
                      ? 'bg-emerald-700 text-white font-black'
                      : 'bg-slate-50 hover:bg-emerald-50 text-slate-800 border border-slate-200'
                  }`}
                >
                  {ch.nameMl}
                </button>
              );
            })}
          </div>
        )}

        {/* 3 Clean Views: Exemplary Study Circles · Top District Learners · Inter-District Points Table */}
        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setViewMode('groups');
            }}
            className={`min-h-[40px] px-1.5 py-1.5 rounded-lg text-[10.5px] sm:text-xs font-black leading-tight cursor-pointer transition-colors ${
              viewMode === 'groups' ? 'bg-white text-emerald-950 shadow-2xs' : 'text-slate-600'
            }`}
          >
            മാതൃകാ കൂട്ടായ്മ
          </button>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setViewMode('district_ranks');
            }}
            className={`min-h-[40px] px-1.5 py-1.5 rounded-lg text-[10.5px] sm:text-xs font-black leading-tight cursor-pointer transition-colors ${
              viewMode === 'district_ranks' ? 'bg-white text-emerald-950 shadow-2xs' : 'text-slate-600'
            }`}
          >
            മികച്ച പഠിതാക്കൾ
          </button>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setViewMode('inter_district');
            }}
            className={`min-h-[40px] px-1.5 py-1.5 rounded-lg text-[10.5px] sm:text-xs font-black leading-tight cursor-pointer transition-colors ${
              viewMode === 'inter_district' ? 'bg-white text-emerald-950 shadow-2xs' : 'text-slate-600'
            }`}
          >
            ജില്ലാ പോയിന്റ്
          </button>
        </div>
      </div>

      {/* Pinned My Active Study Circle Banner (1-Group Rule) */}
      {myActiveCircle && (
        <div className="rounded-2xl border-2 border-emerald-400 bg-gradient-to-r from-emerald-950 to-teal-900 text-white p-3.5 flex flex-wrap items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <ProfileAvatarBadge
              avatarEmblemId={myActiveCircle.emblemId}
              displayName={myActiveCircle.name}
              rankTier={5}
              size="sm"
            />
            <div className="min-w-0">
              <p className="text-[10px] font-black text-amber-300">
                എന്റെ പഠന കൂട്ടായ്മ · 1 കൂട്ടായ്മ നിയമം
              </p>
              <p className="text-sm font-black truncate">{myActiveCircle.name}</p>
              <p className="text-[11px] font-semibold text-emerald-100 tabular-nums">
                🤝 കൂട്ടായ പഠന ലക്ഷ്യം: {myActiveCircle.weeklyGoal?.completedLessons ?? 0}/
                {myActiveCircle.weeklyGoal?.targetLessons ?? WEEKLY_SHARED_GOAL_TARGET_LESSONS} പാഠങ്ങൾ
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setCircleTab('members');
              setSelectedCircleId(myActiveCircle.id);
            }}
            className="min-h-[38px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer shrink-0"
          >
            തുറക്കുക
          </button>
        </div>
      )}

      {/* Progression Requirements Notice Bar */}
      <div className="rounded-2xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-amber-950">
        <span>
          1 കൂട്ടായ്മ നിയമം · ചേരാൻ: {MIN_LESSONS_TO_JOIN_STUDY_GROUP}+ പാഠങ്ങൾ · പുതിയത് തുടങ്ങാൻ: {MIN_LESSONS_TO_CREATE_STUDY_GROUP}+ പാഠങ്ങൾ &amp; {CREATE_STUDY_GROUP_DIAMOND_COST} ഡയമണ്ട്
        </span>
        <span className="font-black text-emerald-900 tabular-nums">
          നിങ്ങൾ: {completedSoloCount}/62 പാഠങ്ങൾ · {state.wallet.diamond} ഡയമണ്ട്
        </span>
      </div>

      {/* VIEW 1: 🌟 മാതൃകാ കൂട്ടായ്മ പട്ടിക (EXEMPLARY STUDY CIRCLES LEADERBOARD & DIRECTORY) */}
      {viewMode === 'groups' && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-xs sm:text-sm font-black text-emerald-950 inline-flex items-center gap-1.5">
              <Star className="w-4 h-4 text-amber-500 shrink-0" />
              <span>മാതൃകാ കൂട്ടായ്മ പട്ടിക</span>
            </h3>
            <span className="text-[11px] font-bold text-slate-500 tabular-nums">
              {exemplaryStandings.length} കൂട്ടായ്മകൾ
            </span>
          </div>
          {exemplaryStandings.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center space-y-2">
              <p className="text-sm font-black text-slate-900">
                {selectedChannel.nameMl} വേദിയിൽ ഇതുവരെ പഠന കൂട്ടായ്മകൾ ഇല്ല
              </p>
              <p className="text-xs font-semibold text-slate-600">
                30+ പാഠങ്ങളും 25 ഡയമണ്ടും ഉണ്ടെങ്കിൽ ഈ ജില്ലയിലെ ആദ്യ പഠന കൂട്ടായ്മ നിങ്ങൾക്ക് തുടങ്ങാം!
              </p>
            </div>
          ) : (
            exemplaryStandings.map((standing, idx) => {
              const { circle, districtNameMl, weeklyCompletedLessons, weeklyTargetLessons, goalPct } =
                standing;
              const privacy = STUDY_GROUP_PRIVACY_META[circle.privacy];
              const isMember = circle.members.some((m) => m.userId === myUserId);
              const leader = circle.members.find((m) => m.role === 'leader') || circle.members[0];
              const blockedByOneGroupRule = Boolean(myActiveCircle && myActiveCircle.id !== circle.id);

              return (
                <div
                  key={circle.id}
                  className={`rounded-2xl border p-3.5 space-y-2.5 shadow-2xs transition-colors ${
                    isMember
                      ? 'border-emerald-400 bg-emerald-50/40'
                      : idx < 3
                      ? 'border-amber-300 bg-amber-50/20'
                      : 'border-slate-200 bg-white hover:border-emerald-300'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setCircleTab('members');
                        setSelectedCircleId(circle.id);
                      }}
                      className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer group"
                    >
                      <span
                        className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black tabular-nums shrink-0 ${
                          idx === 0
                            ? 'bg-amber-400 text-slate-950'
                            : idx === 1
                            ? 'bg-slate-300 text-slate-900'
                            : idx === 2
                            ? 'bg-amber-700 text-white'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        #{idx + 1}
                      </span>
                      <ProfileAvatarBadge
                        avatarEmblemId={circle.emblemId}
                        displayName={circle.name}
                        rankTier={idx < 3 ? 6 : 4}
                        size="md"
                      />
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-black text-slate-900 truncate group-hover:text-emerald-800">
                          {circle.name}
                        </p>
                        <p className="text-[11px] font-semibold text-slate-600 truncate">
                          {districtNameMl} · {privacy.labelMl} · നേതാവ്: {leader?.displayName || 'നേതാവ്'}
                        </p>
                        <p className="text-[11px] font-bold text-emerald-800 mt-0.5 tabular-nums">
                          {circle.members.length} അംഗങ്ങൾ · {circle.weeklyPoints.toLocaleString()} പോയിന്റ് · {circle.minLessonsRequired}+ പാഠം
                        </p>
                      </div>
                    </button>

                    <div className="flex items-center gap-2 shrink-0">
                      {isMember ? (
                        <button
                          type="button"
                          onClick={() => {
                            sound.playClick();
                            setCircleTab('chat');
                            setSelectedCircleId(circle.id);
                          }}
                          className="min-h-[38px] px-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black cursor-pointer"
                        >
                          തുറക്കുക
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleJoinCircle(circle)}
                          disabled={circle.privacy === 'closed'}
                          title={
                            blockedByOneGroupRule
                              ? '1 കൂട്ടായ്മ നിയമം: ആദ്യം നിലവിലെ കൂട്ടായ്മയിൽ നിന്ന് പുറത്തുകടക്കുക'
                              : undefined
                          }
                          className={`min-h-[38px] px-3.5 rounded-xl text-xs font-black cursor-pointer ${
                            circle.privacy === 'closed'
                              ? 'bg-slate-200 text-slate-500'
                              : blockedByOneGroupRule
                              ? 'bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-300'
                              : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                          }`}
                        >
                          {circle.privacy === 'closed'
                            ? 'അടച്ചിട്ടു'
                            : circle.privacy === 'apply'
                            ? 'അപേക്ഷിക്കാം'
                            : 'ചേരാം'}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Cooperative Shared Weekly Goal Mini-Progress */}
                  <div className="pt-1 border-t border-slate-100 flex items-center gap-2.5">
                    <span className="text-[10px] font-black text-emerald-900 shrink-0 tabular-nums">
                      🤝 കൂട്ടായ പഠന ലക്ഷ്യം: {weeklyCompletedLessons}/{weeklyTargetLessons} പാഠം
                    </span>
                    <div className="flex-1 h-1.5 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          goalPct >= 100 ? 'bg-amber-500' : 'bg-emerald-600'
                        }`}
                        style={{ width: `${goalPct}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-black text-slate-600 tabular-nums shrink-0">
                      {goalPct}%
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* VIEW 2: TOP DISTRICT LEARNERS */}
      {viewMode === 'district_ranks' && (
        <div className="rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100 overflow-hidden shadow-2xs">
          <div className="px-4 py-3 bg-slate-50 flex items-center justify-between">
            <p className="text-xs font-black text-slate-900">
              {selectedChannel.nameMl} — മികച്ച പഠിതാക്കൾ
            </p>
            <Trophy className="w-4 h-4 text-amber-600" />
          </div>
          {districtTopLearners.map((peer, idx) => (
            <button
              key={peer.userId}
              type="button"
              onClick={() => {
                sound.playClick();
                onInspectPeer(peer);
              }}
              className="w-full px-4 py-3 flex items-center justify-between gap-3 hover:bg-emerald-50/50 text-left cursor-pointer transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-6 text-center text-xs font-black text-amber-700 tabular-nums shrink-0">
                  #{idx + 1}
                </span>
                <ProfileAvatarBadge
                  avatarEmblemId={peer.avatarEmblemId}
                  displayName={peer.displayName}
                  rankTier={peer.rankTier}
                  size="sm"
                />
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-black text-slate-900 truncate">
                    {peer.displayName}
                  </p>
                  <p className="text-[11px] font-semibold text-slate-500 truncate">
                    {peer.regionLabel} · {peer.completedLessons}/62 പാഠങ്ങൾ
                  </p>
                </div>
              </div>
              <span className="text-xs font-black text-emerald-800 tabular-nums shrink-0">
                {peer.xp} XP
              </span>
            </button>
          ))}
        </div>
      )}

      {/* VIEW 3: INTER-DISTRICT POINTS TABLE (അന്തർ-ജില്ലാ പോയിന്റ് പട്ടിക) */}
      {viewMode === 'inter_district' && (
        <div className="rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100 overflow-hidden shadow-2xs">
          <div className="px-4 py-3 bg-emerald-950 text-white flex items-center justify-between">
            <div>
              <p className="text-xs sm:text-sm font-black">അന്തർ-ജില്ലാ പോയിന്റ് പട്ടിക</p>
              <p className="text-[11px] font-semibold text-emerald-200">
                14 കേരള ജില്ലകളും പ്രവാസി കൂട്ടായ്മയും
              </p>
            </div>
            <Globe className="w-5 h-5 text-amber-300 shrink-0" />
          </div>
          {interDistrictStandings.map((row, idx) => (
            <button
              key={row.districtId}
              type="button"
              onClick={() => {
                handleSelectChannel(row.districtId);
                setViewMode('groups');
              }}
              className="w-full px-4 py-3 flex items-center justify-between gap-3 hover:bg-emerald-50/50 text-left cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black tabular-nums shrink-0 ${
                    idx === 0
                      ? 'bg-amber-400 text-slate-950'
                      : idx === 1
                      ? 'bg-slate-200 text-slate-900'
                      : idx === 2
                      ? 'bg-amber-200 text-amber-950'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {idx + 1}
                </span>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-black text-slate-900 truncate">
                    {row.nameMl}
                  </p>
                  <p className="text-[11px] font-semibold text-slate-500">
                    {row.activeGroupsCount} സജീവ പഠന കൂട്ടായ്മകൾ
                  </p>
                </div>
              </div>
              <span className="text-xs sm:text-sm font-black text-emerald-900 tabular-nums shrink-0">
                {row.totalPoints.toLocaleString()} പോയിന്റ്
              </span>
            </button>
          ))}
        </div>
      )}

      {/* CREATE NEW STUDY GROUP MODAL (STRICT 30+ LESSONS & 25 DIAMONDS GATE + ← തിരികെ) */}
      {createOpen && (
        <div
          className={`fixed inset-0 ${Z_CLASS.MODAL_BACKDROP} bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto`}
          role="dialog"
          aria-modal="true"
          aria-label="പുതിയ പഠന കൂട്ടായ്മ രൂപീകരിക്കുക"
          onClick={() => setCreateOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-3xl border border-emerald-200 bg-white shadow-2xl overflow-hidden my-auto"
          >
            <div className="bg-emerald-950 text-white px-4 py-3.5 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="min-h-[36px] px-3 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>തിരികെ</span>
              </button>
              <h3 className="text-sm font-black truncate">പുതിയ പഠന കൂട്ടായ്മ</h3>
              <span className="text-xs font-black text-amber-300 tabular-nums">
                {CREATE_STUDY_GROUP_DIAMOND_COST} ഡയമണ്ട്
              </span>
            </div>

            <form onSubmit={handleCreateSubmit} className="p-4 sm:p-5 space-y-3.5">
              {/* Strict Requirement Status Card */}
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs font-bold text-amber-950 space-y-1">
                <p className="font-black">നിബന്ധനകൾ (കൂട്ടായ്മ തുടങ്ങാൻ):</p>
                <p className="tabular-nums">
                  • കുറഞ്ഞത് {MIN_LESSONS_TO_CREATE_STUDY_GROUP} പാഠങ്ങൾ: {completedSoloCount}/{MIN_LESSONS_TO_CREATE_STUDY_GROUP}{' '}
                  {completedSoloCount >= MIN_LESSONS_TO_CREATE_STUDY_GROUP ? '(പൂർത്തിയായി)' : '(ബാക്കിയുണ്ട്)'}
                </p>
                <p className="tabular-nums">
                  • ഫീസ്: {CREATE_STUDY_GROUP_DIAMOND_COST} ഡയമണ്ട് (Wallet-ൽ: {state.wallet.diamond})
                </p>
              </div>

              {/* Emblem Preview + Randomize */}
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 p-3">
                <div className="flex items-center gap-3">
                  <ProfileAvatarBadge
                    avatarEmblemId={newEmblem}
                    displayName={newName || 'പഠന കൂട്ടായ്മ'}
                    rankTier={5}
                    size="md"
                  />
                  <div>
                    <p className="text-xs font-black text-slate-900">കൂട്ടായ്മയുടെ ചിഹ്നം</p>
                    <p className="text-[11px] font-semibold text-slate-500">ജ്യാമിതീയ കലാ ചിഹ്നം</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setNewEmblem(generateRandomProceduralAvatarId());
                  }}
                  className="min-h-[38px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Dices className="w-4 h-4" />
                  <span>മാറ്റുക</span>
                </button>
              </div>

              <div className="space-y-1">
                <label htmlFor="sg-create-name" className="block text-xs font-black text-slate-800">
                  പഠന കൂട്ടായ്മയുടെ പേര്
                </label>
                <input
                  id="sg-create-name"
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  maxLength={40}
                  placeholder="ഉദാ: നൂറുൽ ഇൽമ് വലയം"
                  className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="sg-create-motto" className="block text-xs font-black text-slate-800">
                  മുദ്രാവാക്യം
                </label>
                <input
                  id="sg-create-motto"
                  type="text"
                  value={newMotto}
                  onChange={(e) => setNewMotto(e.target.value)}
                  maxLength={60}
                  placeholder="ഉദാ: വിജ്ഞാനം · സൗഹൃദം · മുന്നേറ്റം"
                  className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="sg-create-district" className="block text-xs font-black text-slate-800">
                    സ്വന്തം ജില്ലാ വേദി
                  </label>
                  <select
                    id="sg-create-district"
                    value={newDistrict}
                    onChange={(e) => setNewDistrict(e.target.value as Exclude<DistrictChannelId, 'all_kerala'>)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-900"
                  >
                    {REGIONAL_15_DISTRICTS.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.nameMl}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label htmlFor="sg-create-min-lessons" className="block text-xs font-black text-slate-800">
                    പ്രവേശനത്തിന് വേണ്ട പാഠങ്ങൾ ({newMinLessons}+)
                  </label>
                  <input
                    id="sg-create-min-lessons"
                    type="number"
                    min={MIN_LESSONS_TO_JOIN_STUDY_GROUP}
                    max={62}
                    value={newMinLessons}
                    onChange={(e) =>
                      setNewMinLessons(
                        Math.max(MIN_LESSONS_TO_JOIN_STUDY_GROUP, Math.min(62, Number(e.target.value) || 20))
                      )
                    }
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-xs font-bold text-slate-900 tabular-nums"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-black text-slate-800">പ്രവേശന രീതി</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['open', 'apply', 'closed'] as StudyCirclePrivacy[]).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setNewPrivacy(p);
                      }}
                      className={`min-h-[40px] px-2 rounded-xl border text-[11px] font-black cursor-pointer ${
                        newPrivacy === p
                          ? 'bg-emerald-700 text-white border-emerald-800'
                          : 'bg-slate-50 text-slate-800 border-slate-200'
                      }`}
                    >
                      {STUDY_GROUP_PRIVACY_META[p].labelMl}
                    </button>
                  ))}
                </div>
              </div>

              {createError && (
                <p className="rounded-xl bg-rose-50 border border-rose-300 px-3 py-2 text-xs font-bold text-rose-900">
                  {createError}
                </p>
              )}

              <button
                type="submit"
                className="w-full min-h-[46px] rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-black inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>പഠന കൂട്ടായ്മ രൂപീകരിക്കാം ({CREATE_STUDY_GROUP_DIAMOND_COST} ഡയമണ്ട്)</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
