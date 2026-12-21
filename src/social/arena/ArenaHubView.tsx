import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Clock,
  Copy,
  Crown,
  Flame,
  Info,
  Lock,
  Plus,
  Radio,
  Sparkles,
  Trophy,
  UserCheck,
  Users,
  X,
  Zap,
} from 'lucide-react';
import {
  ARENA_PROGRESSION_TIERS,
  buildArenaBuzzerDeck,
  computeCompletedSoloLessonCount,
  getNextIncompleteSoloLesson,
  getOpenBookLessonBrief,
  isQuietMatchmakingHour,
  type ArenaBattleMode,
  type ArenaBuzzerQuestion,
  type ArenaProgressionTier,
  type OpenBookLessonBrief,
} from './arenaEngine';
import {
  buildDeterministicPeerFromSummary,
  getCommunityPeerPool,
  loadPlayerBattleStats,
  recordPlayerBattleOutcome,
  type CommunityPeerProfile,
} from '../../utils/communityPeersEngine';
import { useEcosystem } from '../../storage/ecosystemStore';
import { ALL_LESSONS } from '../../utils/lessonTracker';
import {
  ProfileAvatarBadge,
  sanitizeAvatarEmblemId,
} from '../../utils/profileAvatar';
import { computePlayerRank } from '../../utils/rankSystem';
import { copyTextToClipboard, getAppShareUrl, getWhatsAppShareHref } from '../../utils/shareLink';
import { sound } from '../../audio/ui-sfx/sound';
import { MIN_LESSONS_FOR_MULTIPLAYER } from '../study-circles/studyCirclesStore';
import { InstantPlayHub } from '../../education/minigames/instant-play/InstantPlayHub';
import { StudyGroupsView } from '../study-circles/StudyGroupsView';
import { useGameLives } from '../../utils/gameLivesContext';

export interface ArenaHubViewProps {
  completedLessonIds: string[];
  xp: number;
  playerDisplayName: string;
  playerAvatarId?: string;
  playerRegionLabel: string;
  initialOpponentPeer?: CommunityPeerProfile | null;
  onClearInitialOpponent?: () => void;
  onJumpToSoloLesson: (lessonId: string) => void;
  onInspectPeer: (peer: CommunityPeerProfile) => void;
  onOpenClassicDuelModal: () => void;
  onAwardXp: (amount: number, actionId: string) => void;
  onToast: (msg: string) => void;
}

interface ReviewedArenaQuestion {
  question: ArenaBuzzerQuestion;
  buzzedByMe: boolean;
  buzzedByName: string;
  myPickedIdx: number | null;
}

function formatTimerMMSS(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/** Illustrated Trophy & Crescent Stadium SVG for മത്സര വേദി */
const ArenaStadiumBannerSvg: React.FC = () => (
  <svg viewBox="0 0 88 64" className="w-16 h-12 shrink-0" aria-hidden="true">
    <defs>
      <linearGradient id="stadiumGold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#fde68a" />
        <stop offset="100%" stopColor="#f59e0b" />
      </linearGradient>
    </defs>
    <rect x="4" y="6" width="80" height="52" rx="14" fill="#064e3b" stroke="#fbbf24" strokeOpacity="0.55" strokeWidth="1.5" />
    <path d="M16 48 Q44 38 72 48" stroke="#34d399" strokeWidth="2" fill="none" strokeLinecap="round" />
    <path d="M35 19 H53 V28 C53 33 49 37 44 37 C39 37 35 33 35 28 Z" fill="url(#stadiumGold)" />
    <path d="M35 22 H29 C29 28 32 31 35 31 M53 22 H59 C59 28 56 31 53 31" stroke="#fde68a" strokeWidth="2" fill="none" />
    <rect x="41" y="37" width="6" height="6" fill="#fbbf24" />
    <rect x="36" y="43" width="16" height="4" rx="2" fill="#fde68a" />
    <path d="M68 13 A6 6 0 1 0 74 21 A4.6 4.6 0 1 1 68 13 Z" fill="#fde68a" />
  </svg>
);

/** Pure-Geometric Paired Knowledge Lanterns SVG for നേർക്കുനേർ വിജ്ഞാന ക്വിസ് */
const DualLanternIllustrationSvg: React.FC = () => (
  <svg viewBox="0 0 64 48" className="w-14 h-11 shrink-0" aria-hidden="true">
    <rect x="2" y="2" width="60" height="44" rx="12" fill="#ecfdf5" stroke="#a7f3d0" strokeWidth="1.5" />
    {/* Left Emerald Geometric Lantern */}
    <path d="M16 12 H24 L26 24 L20 35 L14 24 Z" fill="#047857" stroke="#fbbf24" strokeWidth="1.4" strokeLinejoin="round" />
    <circle cx="20" cy="23" r="2.2" fill="#fef08a" />
    {/* Right Teal Geometric Lantern */}
    <path d="M40 12 H48 L50 24 L44 35 L38 24 Z" fill="#0f766e" stroke="#fde68a" strokeWidth="1.4" strokeLinejoin="round" />
    <circle cx="44" cy="23" r="2.2" fill="#fef08a" />
    {/* Central Star Medallion */}
    <polygon points="32,17 34.4,22 39.5,24 34.4,26 32,31 29.6,26 24.5,24 29.6,22" fill="#fbbf24" />
  </svg>
);

/** Illustrated Team-Circle SVG for കൂട്ടായ്മ ക്വിസ് */
const TeamCircleIllustrationSvg: React.FC = () => (
  <svg viewBox="0 0 64 48" className="w-14 h-11 shrink-0" aria-hidden="true">
    <rect x="2" y="2" width="60" height="44" rx="12" fill="#f0fdfa" stroke="#99f6e4" strokeWidth="1.5" />
    <circle cx="32" cy="24" r="14" fill="none" stroke="#0d9488" strokeWidth="2" strokeDasharray="4 2" />
    <polygon points="32,12 42,24 32,36 22,24" fill="#065f46" fillOpacity="0.18" stroke="#047857" strokeWidth="1.4" />
    <circle cx="32" cy="11" r="4" fill="#047857" stroke="#fbbf24" strokeWidth="1.2" />
    <circle cx="45" cy="24" r="4" fill="#0f766e" stroke="#fbbf24" strokeWidth="1.2" />
    <circle cx="32" cy="37" r="4" fill="#047857" stroke="#fbbf24" strokeWidth="1.2" />
    <circle cx="19" cy="24" r="4" fill="#0f766e" stroke="#fbbf24" strokeWidth="1.2" />
  </svg>
);

/** Illustrated Hourglass & Lightning SVG for വേഗത മത്സരം */
const HourglassLightningIllustrationSvg: React.FC = () => (
  <svg viewBox="0 0 64 48" className="w-14 h-11 shrink-0" aria-hidden="true">
    <rect x="2" y="2" width="60" height="44" rx="12" fill="#fffbeb" stroke="#fde68a" strokeWidth="1.5" />
    <path d="M16 12 H34 L25 24 L34 36 H16 L25 24 Z" fill="#fef3c7" stroke="#b45309" strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M43 11 L36 24 H42 L39 37 L50 22 H44 Z" fill="#f59e0b" stroke="#92400e" strokeWidth="1.1" strokeLinejoin="round" />
  </svg>
);

export const ArenaHubView: React.FC<ArenaHubViewProps> = ({
  completedLessonIds,
  xp,
  playerDisplayName,
  playerAvatarId,
  playerRegionLabel,
  initialOpponentPeer,
  onClearInitialOpponent,
  onJumpToSoloLesson,
  onInspectPeer,
  onOpenClassicDuelModal,
  onAwardXp,
  onToast,
}) => {
  const { state, recordMultiplayerDuelReward, triggerMysteryPackNow } = useEcosystem();
  const { lives, maxLives, openHeartRecovery } = useGameLives();

  const [subTab, setSubTab] = useState<'instant' | 'arena' | 'circles'>('arena');
  const completedSoloCount = useMemo(
    () => computeCompletedSoloLessonCount(completedLessonIds),
    [completedLessonIds]
  );
  const nextIncomplete = useMemo(
    () => getNextIncompleteSoloLesson(completedLessonIds),
    [completedLessonIds]
  );
  const myRank = useMemo(
    () => computePlayerRank(xp, completedSoloCount),
    [xp, completedSoloCount]
  );
  const myAvatar = sanitizeAvatarEmblemId(playerAvatarId);

  // ==================== PROGRESSION TIER & CUSTOM RANGE STATE ====================
  const [selectedMode, setSelectedMode] = useState<ArenaBattleMode>('lone_wolf_1v1');
  const [questionCount, setQuestionCount] = useState<10 | 20>(10);
  const [selectedRange, setSelectedRange] = useState<{ from: number; to: number; label: string }>({
    from: 1,
    to: Math.max(1, Math.min(5, completedSoloCount || 1)),
    label: 'പാഠം 1–5',
  });
  const [customFrom, setCustomFrom] = useState<number>(1);
  const [customTo, setCustomTo] = useState<number>(Math.max(1, Math.min(5, completedSoloCount || 1)));
  const [lockedPromptTier, setLockedPromptTier] = useState<ArenaProgressionTier | null>(null);

  // ==================== MATCHMAKING LOBBY STATE ====================
  const [phase, setPhase] = useState<'select' | 'lobby' | 'playing' | 'result'>('select');
  const [lobbyKind, setLobbyKind] = useState<'auto' | 'friends_room'>('auto');
  const [lobbyElapsedSec, setLobbyElapsedSec] = useState(0);
  const [lobbyJoinedPeers, setLobbyJoinedPeers] = useState<CommunityPeerProfile[]>([]);
  const [lobbyTargetCount, setLobbyTargetCount] = useState(1);
  const [roomCode, setRoomCode] = useState('SK-4829');
  const [copiedRoom, setCopiedRoom] = useState(false);
  const lobbyTimersRef = useRef<number[]>([]);

  // ==================== OPEN-QUESTIONS LIVE RACE & KILL-FEED STATE ====================
  const [deck, setDeck] = useState<ArenaBuzzerQuestion[]>([]);
  const [qIdx, setQIdx] = useState(0);
  const [myAnswers, setMyAnswers] = useState<Record<number, number>>({});
  const [myScore, setMyScore] = useState(0);
  const [rivalScore, setRivalScore] = useState(0);
  const [myCombo, setMyCombo] = useState(0);
  const [myCorrectCount, setMyCorrectCount] = useState(0);
  const [matchElapsedSec, setMatchElapsedSec] = useState(0);
  const [earnedSpeedBonus, setEarnedSpeedBonus] = useState(0);
  const [killFeed, setKillFeed] = useState<Array<{ id: string; text: string; isMe: boolean }>>([]);
  const [openBookBrief, setOpenBookBrief] = useState<OpenBookLessonBrief | null>(null);
  const [reviewedList, setReviewedList] = useState<ReviewedArenaQuestion[]>([]);
  const [battleStats, setBattleStats] = useState(() => loadPlayerBattleStats());
  const buzzerAdvanceRef = useRef<number | null>(null);
  const peerBuzzTimeoutRef = useRef<number | null>(null);
  const myScoreRef = useRef(0);
  const rivalScoreRef = useRef(0);
  const matchElapsedRef = useRef(0);
  const myAnswersRef = useRef<Record<number, number>>({});
  const matchFinishedRef = useRef(false);

  useEffect(() => {
    myScoreRef.current = myScore;
  }, [myScore]);
  useEffect(() => {
    rivalScoreRef.current = rivalScore;
  }, [rivalScore]);
  useEffect(() => {
    matchElapsedRef.current = matchElapsedSec;
  }, [matchElapsedSec]);
  useEffect(() => {
    myAnswersRef.current = myAnswers;
  }, [myAnswers]);

  const [multiplayerGateNotice, setMultiplayerGateNotice] = useState(false);

  const quietSlot = isQuietMatchmakingHour();

  // Keep customTo strictly capped at player's highest completed solo lesson
  useEffect(() => {
    const cap = Math.max(1, completedSoloCount);
    setCustomTo((prev) => Math.min(prev, cap));
    setCustomFrom((prev) => Math.min(prev, cap));
  }, [completedSoloCount]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      lobbyTimersRef.current.forEach((id) => window.clearTimeout(id));
      if (buzzerAdvanceRef.current) window.clearTimeout(buzzerAdvanceRef.current);
      if (peerBuzzTimeoutRef.current) window.clearTimeout(peerBuzzTimeoutRef.current);
    };
  }, []);

  // If launched directly against a specific opponent peer from Community/Notifications
  useEffect(() => {
    if (initialOpponentPeer) {
      if (completedSoloCount >= MIN_LESSONS_FOR_MULTIPLAYER) {
        setSubTab('arena');
        setSelectedMode('lone_wolf_1v1');
        const rangeMax = Math.max(1, Math.min(10, completedSoloCount));
        setSelectedRange({ from: 1, to: rangeMax, label: `പാഠം 1–${rangeMax}` });
        startMatchmakingLobby('lone_wolf_1v1', 'auto', initialOpponentPeer);
      } else {
        setMultiplayerGateNotice(true);
        onToast(
          `മത്സര വേദിയിൽ പ്രവേശിക്കാൻ കുറഞ്ഞത് ${MIN_LESSONS_FOR_MULTIPLAYER} പാഠങ്ങൾ പൂർത്തിയാക്കണം (${completedSoloCount}/${MIN_LESSONS_FOR_MULTIPLAYER}).`
        );
      }
      onClearInitialOpponent?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialOpponentPeer]);

  const clearLobbyTimers = () => {
    lobbyTimersRef.current.forEach((id) => window.clearTimeout(id));
    lobbyTimersRef.current = [];
  };

  const clearBuzzerTimers = () => {
    if (buzzerAdvanceRef.current) {
      window.clearTimeout(buzzerAdvanceRef.current);
      buzzerAdvanceRef.current = null;
    }
    if (peerBuzzTimeoutRef.current) {
      window.clearTimeout(peerBuzzTimeoutRef.current);
      peerBuzzTimeoutRef.current = null;
    }
  };

  const startMatchmakingLobby = (
    mode: ArenaBattleMode,
    kind: 'auto' | 'friends_room',
    pinnedOpponent?: CommunityPeerProfile
  ) => {
    // STRICT PROGRESSION GATE: >= 10 Completed Lessons required for peer-to-peer multiplayer
    if (completedSoloCount < MIN_LESSONS_FOR_MULTIPLAYER) {
      sound.playError();
      setMultiplayerGateNotice(true);
      onToast(
        `മത്സര വേദിയിൽ പ്രവേശിക്കാൻ കുറഞ്ഞത് ${MIN_LESSONS_FOR_MULTIPLAYER} പാഠങ്ങൾ പൂർത്തിയാക്കണം (നിങ്ങളുടെ പുരോഗതി: ${completedSoloCount}/${MIN_LESSONS_FOR_MULTIPLAYER}).`
      );
      return;
    }
    setMultiplayerGateNotice(false);
    clearLobbyTimers();
    sound.unlockAudio();
    sound.playClick();

    const neededPeers = mode === 'squad_4v4' ? 7 : mode === 'speed_sprint' ? 3 : 1;
    setSelectedMode(mode);
    setLobbyKind(kind);
    setLobbyTargetCount(neededPeers);
    setLobbyElapsedSec(0);
    setLobbyJoinedPeers([]);
    setRoomCode(`SK-${Math.floor(1000 + Math.random() * 9000)}`);
    setPhase('lobby');

    if (kind === 'friends_room') {
      if (pinnedOpponent) {
        setLobbyJoinedPeers([pinnedOpponent]);
      }
      return;
    }

    // Auto Matchmaking: NEVER instant! Realistic staggered arrival:
    // First competitor joins after 8-15 seconds, subsequent peers staggered 2-5s apart.
    const pool = getCommunityPeerPool(24, Math.floor(Date.now() / 60000) % 97).filter(
      (p) => p.userId !== state.identity.userId
    );
    const chosen: CommunityPeerProfile[] = [];
    if (pinnedOpponent) chosen.push(pinnedOpponent);
    for (const p of pool) {
      if (chosen.length >= neededPeers) break;
      if (!chosen.some((c) => c.userId === p.userId)) chosen.push(p);
    }

    const firstDelayMs = quietSlot
      ? 11000 + Math.floor(Math.random() * 6000)
      : 8000 + Math.floor(Math.random() * 7000);

    let cumulative = firstDelayMs;
    chosen.forEach((peer, idx) => {
      if (idx > 0) {
        cumulative += 2000 + Math.floor(Math.random() * 2800);
      }
      const tid = window.setTimeout(() => {
        sound.playPop();
        setLobbyJoinedPeers((prev) =>
          prev.some((x) => x.userId === peer.userId) ? prev : [...prev, peer]
        );
      }, cumulative);
      lobbyTimersRef.current.push(tid);
    });
  };

  // Live lobby elapsed timer
  useEffect(() => {
    if (phase !== 'lobby') return;
    const iv = window.setInterval(() => {
      setLobbyElapsedSec((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(iv);
  }, [phase]);

  // Auto-launch buzzer quiz 1.5s after lobby fills in Auto Matchmaking
  useEffect(() => {
    if (phase !== 'lobby' || lobbyKind !== 'auto') return;
    if (lobbyJoinedPeers.length >= lobbyTargetCount && lobbyTargetCount > 0) {
      const tid = window.setTimeout(() => {
        beginFastestFingerMatch(lobbyJoinedPeers);
      }, 1500);
      return () => window.clearTimeout(tid);
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, lobbyKind, lobbyJoinedPeers.length, lobbyTargetCount]);

  const beginFastestFingerMatch = (peers: CommunityPeerProfile[]) => {
    clearLobbyTimers();
    clearBuzzerTimers();
    const built = buildArenaBuzzerDeck(selectedRange.from, selectedRange.to, questionCount);
    matchFinishedRef.current = false;
    setDeck(built);
    setQIdx(0);
    setMyAnswers({});
    myAnswersRef.current = {};
    setMyScore(0);
    myScoreRef.current = 0;
    setRivalScore(0);
    rivalScoreRef.current = 0;
    setMyCombo(0);
    setMyCorrectCount(0);
    setReviewedList([]);
    setOpenBookBrief(null);
    setLobbyJoinedPeers(peers);
    setMatchElapsedSec(0);
    matchElapsedRef.current = 0;
    setEarnedSpeedBonus(0);
    setKillFeed([
      {
        id: `start_${Date.now()}`,
        text: `മത്സരം തുടങ്ങി! ${built.length} ചോദ്യങ്ങളും തുറന്നിരിക്കുന്നു — വേഗത്തിൽ പൂർത്തിയാക്കൂ, ഉയർന്ന സ്പീഡ് ബോണസ് നേടൂ!`,
        isMe: true,
      },
    ]);
    setPhase('playing');
    sound.playUnlock();
  };

  const currentQuestion = deck[qIdx] || null;
  const primaryRival = lobbyJoinedPeers[0] || null;

  // Global Match Up-Counting Elapsed Timer (00:00 -> 00:01 -> ...) + Live Race Kill-Feed Ticker (Zero timeout lockout!)
  useEffect(() => {
    if (phase !== 'playing' || deck.length === 0) return;

    const timerIv = window.setInterval(() => {
      setMatchElapsedSec((sec) => sec + 1);
    }, 1000);

    let rivalQCounter = 0;
    const feedIv = window.setInterval(() => {
      if (matchFinishedRef.current) return;
      rivalQCounter += 1;
      const qNum = ((rivalQCounter - 1) % deck.length) + 1;
      const actor =
        lobbyJoinedPeers.length > 0
          ? lobbyJoinedPeers[(rivalQCounter - 1) % lobbyJoinedPeers.length]
          : null;
      const actorName = actor?.displayName || 'മത്സരാർത്ഥി';
      const rivalGotCorrect = Math.random() < 0.72;
      if (rivalGotCorrect) {
        const pts = selectedMode === 'squad_4v4' ? 16 : 14;
        setRivalScore((s) => s + pts);
        setKillFeed((prev) => [
          {
            id: `kf_${Date.now()}_${rivalQCounter}`,
            text: `${actorName} ചോദ്യം #${qNum} ശരിയായി ഉത്തരം നൽകി (+${pts})`,
            isMe: false,
          },
          ...prev.slice(0, 5),
        ]);
      } else {
        setKillFeed((prev) => [
          {
            id: `kf_${Date.now()}_${rivalQCounter}`,
            text: `${actorName} ചോദ്യം #${qNum} വായിച്ചു പരിശോധിക്കുന്നു...`,
            isMe: false,
          },
          ...prev.slice(0, 5),
        ]);
      }
    }, selectedMode === 'speed_sprint' ? 5200 : 7400);

    return () => {
      window.clearInterval(timerIv);
      window.clearInterval(feedIv);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, deck.length, selectedMode]);

  const finishArenaMatch = () => {
    if (matchFinishedRef.current) return;
    matchFinishedRef.current = true;
    clearBuzzerTimers();
    setOpenBookBrief(null);

    // Collect any unanswered or wrongly answered questions for post-match study links
    const answersSnap = myAnswersRef.current;
    let correctSoFar = 0;
    const missed: ReviewedArenaQuestion[] = [];
    deck.forEach((q, idx) => {
      const picked = answersSnap[idx];
      if (picked === q.correctIdx) {
        correctSoFar += 1;
      } else {
        missed.push({
          question: q,
          buzzedByMe: false,
          buzzedByName: primaryRival?.displayName || 'എതിരാളി',
          myPickedIdx: picked !== undefined ? picked : null,
        });
      }
    });
    const speedBonusPts =
      correctSoFar >= Math.max(1, Math.floor(deck.length / 3))
        ? Math.max(5, Math.round((selectedMode === 'speed_sprint' ? 35 : 25) - matchElapsedRef.current / 14))
        : 0;
    if (speedBonusPts > 0) {
      setMyScore((s) => s + speedBonusPts);
      myScoreRef.current += speedBonusPts;
    }
    setEarnedSpeedBonus(speedBonusPts);
    setReviewedList(missed);
    setPhase('result');

    const won = myScoreRef.current >= rivalScoreRef.current;
    const outcome = recordPlayerBattleOutcome(won, won ? 40 : 15);
    setBattleStats(outcome.stats);
    const rewardRes = recordMultiplayerDuelReward(
      won ? 30 : 10,
      won ? 5 : 1,
      `arena_${selectedMode}_${questionCount}q`
    );
    onAwardXp((won ? 45 : 20) + Math.min(20, speedBonusPts), `arena_match_${Date.now()}`);
    sound.playRewardCelebration(won ? 'big' : 'normal');
    if (outcome.unlockedMysteryPack) {
      triggerMysteryPackNow();
      onToast('3 മത്സരങ്ങൾ പൂർത്തിയായി! 3 വലിയ മിസ്റ്ററി കാർഡുകൾ തുറക്കാം!');
    } else if (rewardRes.message) {
      onToast(rewardRes.message);
    }
  };

  const handlePlayerAnswerOption = (optionIdx: number) => {
    if (!currentQuestion || myAnswers[qIdx] !== undefined) return;
    sound.unlockAudio();

    const nextAnswers = { ...myAnswers, [qIdx]: optionIdx };
    setMyAnswers(nextAnswers);
    myAnswersRef.current = nextAnswers;

    if (optionIdx === currentQuestion.correctIdx) {
      const nextCombo = myCombo + 1;
      const mult = nextCombo >= 5 ? 3 : nextCombo >= 3 ? 2 : 1;
      const squadBonus = selectedMode === 'squad_4v4' ? 4 : 0;
      const gained = (15 + squadBonus) * mult;
      sound.playSuccess(Math.min(3, mult));
      setMyScore((s) => s + gained);
      setMyCombo(nextCombo);
      setMyCorrectCount((c) => c + 1);
      setKillFeed((prev) => [
        {
          id: `me_${Date.now()}_${qIdx}`,
          text: `നിങ്ങൾ ചോദ്യം #${qIdx + 1} ശരിയായി ഉത്തരം നൽകി (+${gained})`,
          isMe: true,
        },
        ...prev.slice(0, 5),
      ]);
    } else {
      sound.playError();
      setMyCombo(0);
      setKillFeed((prev) => [
        {
          id: `me_w_${Date.now()}_${qIdx}`,
          text: `ചോദ്യം #${qIdx + 1} — ശരിയായ ഉത്തരം പാഠം #${currentQuestion.lessonNumber}-ൽ നോക്കാം`,
          isMe: true,
        },
        ...prev.slice(0, 5),
      ]);
    }

    // Auto-advance to the next unanswered question smoothly, or finish when all answered
    const nextOpenIdx = deck.findIndex((_, idx) => idx > qIdx && nextAnswers[idx] === undefined);
    const firstOpenIdx = deck.findIndex((_, idx) => nextAnswers[idx] === undefined);
    const targetIdx = nextOpenIdx >= 0 ? nextOpenIdx : firstOpenIdx;
    if (buzzerAdvanceRef.current) window.clearTimeout(buzzerAdvanceRef.current);
    buzzerAdvanceRef.current = window.setTimeout(() => {
      if (targetIdx >= 0) {
        setQIdx(targetIdx);
      } else {
        finishArenaMatch();
      }
    }, 900);
  };

  const maxUnlockedCustomLesson = Math.max(1, completedSoloCount);

  return (
    <div className="space-y-4">
      {/* Illustrated മത്സര വേദി Header & Sub-Navigation */}
      <div className="rounded-3xl bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-900 text-white p-4 sm:p-5 border-2 border-amber-400/70 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <ArenaStadiumBannerSvg />
            <div className="min-w-0">
              <p className="text-xs font-bold text-amber-300">
                വൈജ്ഞാനിക മത്സര വേദി · പാഠ പുരോഗതി: {completedSoloCount}/{ALL_LESSONS.length}
              </p>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight mt-0.5">
                മത്സര വേദി &amp; പഠന കൂട്ടായ്മകൾ
              </h1>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-emerald-100 tabular-nums">
            <span>വിജയം: {battleStats.wins}/{battleStats.gamesPlayed}</span>
            <span aria-hidden="true">·</span>
            <span>ഭാഗ്യ സമ്മാനപ്പൊതി: {battleStats.mysteryPackProgress}/3</span>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                openHeartRecovery();
              }}
              className={`px-2.5 py-1 rounded-xl text-[11px] font-black cursor-pointer transition-colors ${
                lives <= 0
                  ? 'bg-rose-500 hover:bg-rose-400 text-white animate-pulse'
                  : 'bg-white/15 hover:bg-white/25 text-rose-200'
              }`}
            >
              {lives <= 0 ? '❤️‍🩹 ഹൃദയം തിരിച്ചുപിടിക്കാം' : `❤️ ${lives}/${maxLives}`}
            </button>
          </div>
        </div>

        {/* Sub-Tabs */}
        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-black/25">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setSubTab('instant');
            }}
            className={`min-h-[42px] px-2 rounded-xl text-[11px] sm:text-sm font-black inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
              subTab === 'instant'
                ? 'bg-amber-400 text-slate-950 shadow-xs'
                : 'text-emerald-100 hover:bg-white/10'
            }`}
          >
            <Zap className="w-4 h-4 shrink-0" />
            <span>ക്വിസ് ഗെയിമുകൾ</span>
          </button>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setSubTab('arena');
            }}
            className={`min-h-[42px] px-2 rounded-xl text-[11px] sm:text-sm font-black inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
              subTab === 'arena'
                ? 'bg-amber-400 text-slate-950 shadow-xs'
                : 'text-emerald-100 hover:bg-white/10'
            }`}
          >
            <Trophy className="w-4 h-4 shrink-0" />
            <span>മത്സര വേദി</span>
          </button>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setSubTab('circles');
            }}
            className={`min-h-[42px] px-2 rounded-xl text-[11px] sm:text-sm font-black inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
              subTab === 'circles'
                ? 'bg-amber-400 text-slate-950 shadow-xs'
                : 'text-emerald-100 hover:bg-white/10'
            }`}
          >
            <Users className="w-4 h-4 shrink-0" />
            <span>കൂട്ടായ്മകൾ</span>
          </button>
        </div>
      </div>

      {/* ==================== SUB-TAB 0: ALL QUIZ GAMES HUB ==================== */}
      {subTab === 'instant' && (
        <InstantPlayHub
          modeScope="quiz_only"
          completedLessonIds={completedLessonIds}
          playerDisplayName={playerDisplayName}
          onLaunchStoryMode={() => onJumpToSoloLesson(nextIncomplete.lessonId)}
          onOpenClassicDuelModal={onOpenClassicDuelModal}
          onAwardXp={onAwardXp}
          onToast={onToast}
        />
      )}

      {/* ==================== SUB-TAB 1: PROGRESSION-LOCKED ARENA & BUZZER ==================== */}
      {subTab === 'arena' && (
        <>
          {phase === 'select' && (
            <div className="space-y-4">
              {/* Strict 10+ Completed Lessons Gate Banner for Multiplayer */}
              {(completedSoloCount < MIN_LESSONS_FOR_MULTIPLAYER || multiplayerGateNotice) &&
                completedSoloCount < MIN_LESSONS_FOR_MULTIPLAYER && (
                  <div className="rounded-2xl border-2 border-amber-400 bg-amber-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <p className="text-xs sm:text-sm font-black text-amber-950 flex items-center gap-1.5">
                        <Lock className="w-4 h-4 text-amber-700 shrink-0" />
                        <span>
                          മത്സര വേദി തുറക്കാൻ കുറഞ്ഞത് {MIN_LESSONS_FOR_MULTIPLAYER} പാഠങ്ങൾ പൂർത്തിയാക്കണം ({completedSoloCount}/{MIN_LESSONS_FOR_MULTIPLAYER})
                        </span>
                      </p>
                      <p className="text-[11px] font-semibold text-amber-900">
                        അടുത്ത പാഠം: പാഠം #{nextIncomplete.lessonNumber} — {nextIncomplete.title}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        onJumpToSoloLesson(nextIncomplete.lessonId);
                      }}
                      className="min-h-[42px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
                    >
                      <BookOpen className="w-4 h-4 shrink-0" />
                      <span>പാഠം പഠിക്കാം</span>
                    </button>
                  </div>
                )}

              {/* Locked Tier Motivation Modal/Banner */}
              {lockedPromptTier && (
                <div className="rounded-2xl border-2 border-amber-400 bg-amber-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-xs sm:text-sm font-black text-amber-950">
                      🔒 ഈ മത്സരം തുറക്കാൻ ലോക്കൽ മോഡിൽ പാഠം {lockedPromptTier.requiredCompletedSolo} വരെ പൂർത്തിയാക്കുക (നിങ്ങളുടെ പുരോഗതി: {completedSoloCount}/{lockedPromptTier.requiredCompletedSolo})
                    </p>
                    <p className="text-[11px] font-semibold text-amber-900">
                      അടുത്ത പാഠം: പാഠം #{nextIncomplete.lessonNumber} — {nextIncomplete.title}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setLockedPromptTier(null);
                      onJumpToSoloLesson(nextIncomplete.lessonId);
                    }}
                    className="min-h-[44px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    <span>ഇപ്പോൾ പഠിക്കാം</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Progression-Locked Lesson Tiers */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm sm:text-base font-black text-slate-900">
                      1. പാഠ ശ്രേണി തിരഞ്ഞെടുക്കുക (സോളോ പുരോഗതി അനുസരിച്ച്)
                    </h2>
                    <p className="text-xs font-semibold text-slate-500">
                      ലോക്കൽ മോഡിൽ പൂർത്തിയാക്കിയ പാഠങ്ങൾ വരെ മാത്രമേ മത്സര വേദി തുറക്കൂ.
                    </p>
                  </div>
                  <span className="text-xs font-black text-emerald-800 tabular-nums">
                    പൂർത്തിയായത്: {completedSoloCount}/62
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {ARENA_PROGRESSION_TIERS.map((tier) => {
                    const isUnlocked = completedSoloCount >= tier.requiredCompletedSolo;
                    const isSelected =
                      isUnlocked &&
                      selectedRange.from === tier.fromLesson &&
                      selectedRange.to === tier.toLesson;

                    return (
                      <div
                        key={tier.id}
                        className={`rounded-2xl border p-3.5 transition-colors flex flex-col justify-between gap-2.5 ${
                          isSelected
                            ? 'border-emerald-600 bg-emerald-50/80 ring-2 ring-emerald-500/20'
                            : isUnlocked
                            ? 'border-slate-200 bg-white hover:border-emerald-300'
                            : 'border-slate-200 bg-slate-50/90'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                              {!isUnlocked && <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />}
                              <span>{tier.labelMl}</span>
                            </p>
                            <p className="text-[11px] font-semibold text-slate-500 mt-0.5">
                              {tier.subtitleMl}
                            </p>
                          </div>
                          <span className="text-[11px] font-bold text-amber-800 tabular-nums shrink-0">
                            +{tier.rewardGoldWin} 🥇
                          </span>
                        </div>

                        {isUnlocked ? (
                          <button
                            type="button"
                            onClick={() => {
                              sound.playClick();
                              setLockedPromptTier(null);
                              setSelectedRange({
                                from: tier.fromLesson,
                                to: tier.toLesson,
                                label: tier.labelMl,
                              });
                            }}
                            className={`w-full min-h-[40px] px-3 rounded-xl text-xs font-black cursor-pointer transition-colors ${
                              isSelected
                                ? 'bg-emerald-700 text-white'
                                : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200'
                            }`}
                          >
                            {isSelected ? '✓ തിരഞ്ഞെടുത്തു' : 'ഈ ശ്രേണി തിരഞ്ഞെടുക്കാം'}
                          </button>
                        ) : (
                          <div className="space-y-2">
                            <p className="text-[11px] font-bold text-slate-600 leading-snug">
                              🔒 ലോക്കൽ മോഡിൽ പാഠം {tier.requiredCompletedSolo} വരെ പൂർത്തിയാക്കുക (നിങ്ങളുടെ പുരോഗതി: {completedSoloCount}/{tier.requiredCompletedSolo})
                            </p>
                            <button
                              type="button"
                              onClick={() => {
                                sound.playClick();
                                onJumpToSoloLesson(nextIncomplete.lessonId);
                              }}
                              className="w-full min-h-[38px] px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black inline-flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <span>ഇപ്പോൾ പഠിക്കാം →</span>
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Custom Lesson Range Picker (Strictly capped at completedSoloCount) */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-black text-slate-900">
                      🎯 കസ്റ്റം പാഠ ശ്രേണി (പാഠം X മുതൽ Y വരെ — പരമാവധി: പാഠം {completedSoloCount})
                    </p>
                    {completedSoloCount < 1 && (
                      <span className="text-[11px] font-bold text-amber-800">
                        🔒 ആദ്യം പാഠം 1 പൂർത്തിയാക്കുക
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700">
                      <span>മുതൽ:</span>
                      <input
                        type="number"
                        min={1}
                        max={maxUnlockedCustomLesson}
                        disabled={completedSoloCount < 1}
                        value={customFrom}
                        onChange={(e) => {
                          const v = Math.max(1, Math.min(maxUnlockedCustomLesson, Number(e.target.value) || 1));
                          setCustomFrom(v);
                          if (v > customTo) setCustomTo(v);
                        }}
                        className="w-16 min-h-[40px] px-2 rounded-xl border border-slate-300 bg-white text-center font-mono text-xs font-black disabled:opacity-50"
                      />
                    </label>
                    <label className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700">
                      <span>വരെ:</span>
                      <input
                        type="number"
                        min={customFrom}
                        max={maxUnlockedCustomLesson}
                        disabled={completedSoloCount < 1}
                        value={customTo}
                        onChange={(e) => {
                          const v = Math.max(
                            customFrom,
                            Math.min(maxUnlockedCustomLesson, Number(e.target.value) || customFrom)
                          );
                          setCustomTo(v);
                        }}
                        className="w-16 min-h-[40px] px-2 rounded-xl border border-slate-300 bg-white text-center font-mono text-xs font-black disabled:opacity-50"
                      />
                    </label>
                    <button
                      type="button"
                      disabled={completedSoloCount < 1}
                      onClick={() => {
                        sound.playClick();
                        setSelectedRange({
                          from: customFrom,
                          to: customTo,
                          label: `കസ്റ്റം (പാഠം ${customFrom}–${customTo})`,
                        });
                        onToast(`✅ കസ്റ്റം ശ്രേണി തിരഞ്ഞെടുത്തു: പാഠം ${customFrom}–${customTo}`);
                      }}
                      className="min-h-[40px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black cursor-pointer disabled:opacity-40 whitespace-nowrap"
                    >
                      കസ്റ്റം ശ്രേണി ഉപയോഗിക്കുക
                    </button>
                  </div>
                </div>
              </div>

              {/* Battle Mode & 10/20 Open-Questions Selector */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm sm:text-base font-black text-slate-900">
                      2. മത്സര രീതി &amp; ഓപ്പൺ-ബുക്ക് ക്വിസ് (10 / 20 ചോദ്യങ്ങൾ)
                    </h2>
                    <p className="text-xs font-semibold text-slate-500">
                      തിരഞ്ഞെടുത്ത ശ്രേണി: <strong className="text-emerald-800">{selectedRange.label}</strong>
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200">
                    {([10, 20] as const).map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          setQuestionCount(cnt);
                        }}
                        className={`min-h-[36px] px-3 rounded-lg text-xs font-black cursor-pointer whitespace-nowrap ${
                          questionCount === cnt
                            ? 'bg-emerald-700 text-white'
                            : 'text-slate-700 hover:bg-white'
                        }`}
                      >
                        {cnt} ചോദ്യങ്ങൾ
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  {(
                    [
                      {
                        id: 'lone_wolf_1v1' as const,
                        title: 'നേർക്കുനേർ മത്സരം',
                        desc: 'രണ്ടു പേർ തമ്മിലുള്ള ഓപ്പൺ-ബുക്ക് വൈജ്ഞാനിക മത്സരം',
                        Illustration: DualLanternIllustrationSvg,
                      },
                      {
                        id: 'squad_4v4' as const,
                        title: 'കൂട്ടായ്മ മത്സരം',
                        desc: '4 അംഗ ടീമുകൾ തമ്മിലുള്ള കൂട്ടായ വേഗതാ മത്സരം',
                        Illustration: TeamCircleIllustrationSvg,
                      },
                      {
                        id: 'speed_sprint' as const,
                        title: 'വേഗത മത്സരം',
                        desc: 'അതിവേഗ വൈജ്ഞാനിക റൗണ്ട് — വേഗത്തിൽ പൂർത്തിയാക്കൂ, ഉയർന്ന സ്പീഡ് ബോണസ് നേടൂ!',
                        Illustration: HourglassLightningIllustrationSvg,
                      },
                    ] as const
                  ).map(({ id, title, desc, Illustration }) => {
                    const active = selectedMode === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          setSelectedMode(id);
                        }}
                        className={`rounded-2xl border p-3.5 text-left transition-colors cursor-pointer space-y-2 ${
                          active
                            ? 'border-emerald-600 bg-emerald-50/80 ring-2 ring-emerald-500/20'
                            : 'border-slate-200 bg-white hover:border-emerald-300'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <Illustration />
                          <span className="text-sm font-black text-slate-900 leading-tight">{title}</span>
                        </div>
                        <p className="text-xs font-semibold text-slate-600 leading-snug">{desc}</p>
                      </button>
                    );
                  })}
                </div>

                {/* Launch Matchmaking Lobby Buttons */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => startMatchmakingLobby(selectedMode, 'auto')}
                    className="min-h-[48px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-black inline-flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                  >
                    <Trophy className="w-4 h-4 shrink-0" />
                    <span>മത്സരം തുടങ്ങാം</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => startMatchmakingLobby(selectedMode, 'friends_room')}
                    className="min-h-[48px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-black inline-flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                  >
                    <Users className="w-4 h-4 shrink-0" />
                    <span>സുഹൃത്തുക്കളോടൊപ്പം റൂം</span>
                  </button>
                </div>

                <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-500">
                    ഒരേ ഫോണിൽ 2 പേർക്ക് കളിക്കണോ അല്ലെങ്കിൽ വാട്സാപ്പ് മത്സരം അയക്കണോ?
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      onOpenClassicDuelModal();
                    }}
                    className="font-black text-emerald-700 hover:underline cursor-pointer"
                  >
                    ഒരേ ഫോൺ / വാട്സാപ്പ് മത്സരം തുറക്കാം →
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ==================== REALISTIC MATCHMAKING LOBBY ==================== */}
          {phase === 'lobby' && (
            <div className="rounded-3xl border-2 border-emerald-300 bg-white p-5 space-y-4 shadow-sm">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    clearLobbyTimers();
                    sound.playClick();
                    setPhase('select');
                  }}
                  className="min-h-[36px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4 shrink-0" />
                  <span>തിരികെ</span>
                </button>
                <div className="inline-flex items-center gap-1.5 font-mono text-sm font-black text-emerald-900 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-xl tabular-nums">
                  <Clock className="w-4 h-4 text-emerald-700" />
                  <span>{formatTimerMMSS(lobbyElapsedSec)}</span>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base sm:text-lg font-black text-emerald-950">
                    മത്സരാർത്ഥികളെ കാത്തിരിക്കുന്നു
                  </h2>
                  <p className="text-xs font-semibold text-slate-600 mt-0.5">
                    {selectedMode === 'squad_4v4'
                      ? 'കൂട്ടായ്മ മത്സരം'
                      : selectedMode === 'speed_sprint'
                      ? 'വേഗത മത്സരം'
                      : 'നേർക്കുനേർ മത്സരം'}{' '}
                    · {selectedRange.label} · {questionCount} ചോദ്യങ്ങൾ
                  </p>
                </div>
              </div>

              {lobbyKind === 'auto' ? (
                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 text-xs font-semibold text-slate-700 space-y-1">
                  <p>
                    🔍 {lobbyJoinedPeers.length}/{lobbyTargetCount} മത്സരാർത്ഥികൾ ലോബിയിൽ ചേർന്നു...
                    {lobbyJoinedPeers.length >= lobbyTargetCount
                      ? ' എല്ലാവരും തയ്യാർ! മത്സരം ഉടൻ തുടങ്ങുന്നു!'
                      : ' ആദ്യ മത്സരാർത്ഥി ചേരാൻ 8–15 സെക്കൻഡ് വരെ എടുക്കാം.'}
                  </p>
                  {quietSlot && (
                    <p className="text-[11px] font-bold text-amber-800">
                      🌙 രാത്രി / പുലർച്ചെ സമയമായതിനാൽ മത്സരാർത്ഥികൾ ചേരാൻ 1–3 മിനിറ്റ് വരെ സമയമെടുക്കാം.
                    </p>
                  )}
                </div>
              ) : (
                <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-black text-amber-950">
                      🤝 സുഹൃത്ത് റൂം കോഡ്: <span className="font-mono text-sm">{roomCode}</span>
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          sound.playClick();
                          const ok = await copyTextToClipboard(
                            `SKSSF മത്സര വേദി റൂം കോഡ്: ${roomCode} (${selectedRange.label}, ${questionCount} ചോദ്യങ്ങൾ)`
                          );
                          if (ok) {
                            setCopiedRoom(true);
                            window.setTimeout(() => setCopiedRoom(false), 1800);
                          }
                        }}
                        className="min-h-[36px] px-3 rounded-xl bg-slate-900 text-white text-xs font-black inline-flex items-center gap-1 cursor-pointer"
                      >
                        {copiedRoom ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedRoom ? 'കോപ്പി!' : 'കോപ്പി'}</span>
                      </button>
                      <a
                        href={getWhatsAppShareHref(
                          `SKSSF മത്സര വേദിയിൽ എന്റെ കൂടെ കളിക്കാൻ റൂം കോഡ് ${roomCode} ഉപയോഗിക്കൂ! (${selectedRange.label})`,
                          getAppShareUrl()
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[36px] px-3 rounded-xl bg-emerald-700 text-white text-xs font-black inline-flex items-center cursor-pointer"
                      >
                        വാട്സാപ്പ് ക്ഷണം
                      </a>
                    </div>
                  </div>
                  {state.social.friends.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-bold text-amber-900">
                        നിങ്ങളുടെ സുഹൃത്തുക്കളെ റൂമിലേക്ക് ചേർക്കാം:
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {state.social.friends.slice(0, 6).map((fr) => {
                          const already = lobbyJoinedPeers.some((p) => p.userId === fr.userId);
                          return (
                            <button
                              key={fr.userId}
                              type="button"
                              disabled={already}
                              onClick={() => {
                                sound.playPop();
                                const peer = buildDeterministicPeerFromSummary({
                                  userId: fr.userId,
                                  displayName: fr.displayName,
                                  xp: fr.xp,
                                  completedLessons: fr.completedLessons,
                                  gold: fr.gold,
                                });
                                setLobbyJoinedPeers((prev) => [...prev, peer]);
                              }}
                              className="px-2.5 py-1.5 rounded-xl bg-white border border-amber-300 text-xs font-bold text-slate-900 cursor-pointer disabled:opacity-50"
                            >
                              {already ? `✓ ${fr.displayName}` : `+ ${fr.displayName}`}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Joined Players Grid (Universal Tap-to-Open Profiles!) */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {/* Player Self Slot */}
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    onInspectPeer(
                      buildDeterministicPeerFromSummary({
                        userId: state.identity.userId,
                        displayName: playerDisplayName,
                        regionLabel: playerRegionLabel,
                        xp,
                        completedLessons: completedLessonIds.length,
                        avatarEmblemId: myAvatar,
                      })
                    );
                  }}
                  className="rounded-2xl border-2 border-emerald-500 bg-emerald-50/70 hover:bg-emerald-100/70 p-3 flex flex-col items-center text-center gap-1.5 cursor-pointer transition-colors"
                >
                  <ProfileAvatarBadge
                    avatarEmblemId={myAvatar}
                    displayName={playerDisplayName}
                    rankTier={myRank.current.tier}
                    size="md"
                  />
                  <p className="text-xs font-black text-emerald-950 truncate w-full">
                    {playerDisplayName} (നിങ്ങൾ)
                  </p>
                  <span className="text-[10px] font-bold text-emerald-700">✓ തയ്യാർ</span>
                </button>

                {/* Competitor / Ally Slots */}
                {Array.from({ length: lobbyTargetCount }).map((_, idx) => {
                  const joined = lobbyJoinedPeers[idx];
                  if (!joined) {
                    return (
                      <div
                        key={`slot_${idx}`}
                        className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-3 flex flex-col items-center justify-center text-center gap-1.5 min-h-[108px]"
                      >
                        <span className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center text-slate-400">
                          <Clock className="w-4 h-4" />
                        </span>
                        <p className="text-[11px] font-bold text-slate-500">കാത്തിരിക്കുന്നു...</p>
                      </div>
                    );
                  }
                  return (
                    <button
                      key={joined.userId}
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        onInspectPeer(joined);
                      }}
                      className="rounded-2xl border border-emerald-200 bg-white hover:border-amber-400 p-3 flex flex-col items-center text-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <ProfileAvatarBadge
                        avatarEmblemId={joined.avatarEmblemId}
                        displayName={joined.displayName}
                        rankTier={joined.rankTier}
                        size="md"
                      />
                      <p className="text-xs font-black text-slate-900 truncate w-full hover:text-emerald-700">
                        {joined.displayName}
                      </p>
                      <span className="text-[10px] font-semibold text-slate-500 truncate w-full">
                        {joined.regionLabel}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    clearLobbyTimers();
                    sound.playClick();
                    setPhase('select');
                  }}
                  className="min-h-[42px] px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-black cursor-pointer"
                >
                  ← പിൻവാങ്ങുക
                </button>
                {lobbyKind === 'friends_room' && (
                  <button
                    type="button"
                    onClick={() => {
                      const peersToUse =
                        lobbyJoinedPeers.length > 0
                          ? lobbyJoinedPeers
                          : getCommunityPeerPool(6).slice(0, lobbyTargetCount);
                      beginFastestFingerMatch(peersToUse);
                    }}
                    className="min-h-[42px] px-5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black cursor-pointer"
                  >
                    മത്സരം തുടങ്ങാം →
                  </button>
                )}
              </div>
            </div>
          )}

          {/* ==================== ALL 10-20 QUESTIONS OPEN + LIVE RACE KILL-FEED + OPEN-BOOK DRAWER ==================== */}
          {phase === 'playing' && currentQuestion && (
            <div className="relative rounded-3xl border-2 border-emerald-400 bg-white p-4 sm:p-5 space-y-4 shadow-sm">
              {/* Top Back Navigation Row inside Active Match */}
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    clearBuzzerTimers();
                    sound.playClick();
                    setPhase('select');
                  }}
                  className="min-h-[34px] px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-black inline-flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                  <span>തിരികെ</span>
                </button>
                <span className="text-xs font-black text-emerald-900">
                  {selectedMode === 'squad_4v4'
                    ? 'കൂട്ടായ്മ മത്സരം'
                    : selectedMode === 'speed_sprint'
                    ? 'വേഗത മത്സരം'
                    : 'നേർക്കുനേർ മത്സരം'}
                </span>
              </div>

              {/* Top Live Race 'Kill-Feed' Ticker */}
              {killFeed.length > 0 && (
                <div className="rounded-2xl bg-emerald-950 text-emerald-50 px-3.5 py-2 flex items-center gap-2 text-[11px] sm:text-xs font-bold overflow-hidden">
                  <Radio className="w-3.5 h-3.5 text-amber-400 shrink-0 animate-pulse" />
                  <p className="truncate flex-1">
                    {killFeed[0].text}
                  </p>
                  <span className="text-[10px] font-mono text-amber-300 shrink-0 tabular-nums">
                    {Object.keys(myAnswers).length}/{deck.length}
                  </span>
                </div>
              )}

              {/* Live Scoreboard & Global Match Timer */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 tabular-nums">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-black text-emerald-900">
                    ചോദ്യം {qIdx + 1}/{deck.length}
                  </span>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span className="text-xs font-bold text-slate-600">
                    പാഠം #{currentQuestion.lessonNumber}
                  </span>
                  {myCombo >= 3 && (
                    <span className="text-xs font-black text-orange-600 inline-flex items-center gap-0.5">
                      <Flame className="w-3.5 h-3.5" /> {myCombo >= 5 ? '3x' : '2x'} കോംബോ
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3 text-xs font-black">
                  <span className="text-emerald-800">നിങ്ങൾ: {myScore}</span>
                  <span className="text-slate-400">vs</span>
                  <span className="text-amber-700">
                    {selectedMode === 'squad_4v4' ? 'എതിർ കൂട്ടായ്മ' : primaryRival?.displayName?.split(' ')[0] || 'എതിരാളി'}:{' '}
                    {rivalScore}
                  </span>
                  <span className="font-mono px-2.5 py-1 rounded-lg inline-flex items-center gap-1 bg-emerald-50 text-emerald-900 border border-emerald-200">
                    <Clock className="w-3.5 h-3.5 shrink-0" />
                    <span>⏱️ {formatTimerMMSS(matchElapsedSec)}</span>
                  </span>
                </div>
              </div>

              {/* Open Questions Navigator (All 10–20 questions remain open until timer ends!) */}
              <div className="flex flex-wrap gap-1.5">
                {deck.map((q, idx) => {
                  const picked = myAnswers[idx];
                  const isAnswered = picked !== undefined;
                  const isCorrect = isAnswered && picked === q.correctIdx;
                  const isCurrent = idx === qIdx;
                  return (
                    <button
                      key={q.uid}
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setQIdx(idx);
                      }}
                      className={`w-8 h-8 rounded-xl text-xs font-black tabular-nums transition-all cursor-pointer ${
                        isCurrent
                          ? 'bg-slate-900 text-amber-300 ring-2 ring-amber-400'
                          : isAnswered
                          ? isCorrect
                            ? 'bg-emerald-600 text-white'
                            : 'bg-rose-500 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-emerald-50 border border-slate-200'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              {/* Question Card + In-Match Open-Book Lesson Lookup Trigger */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h3 className="text-base sm:text-lg font-black text-slate-900 leading-snug flex-1 min-w-[200px]">
                    {currentQuestion.question}
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      const brief = getOpenBookLessonBrief(currentQuestion.lessonId);
                      setOpenBookBrief(brief);
                    }}
                    className="min-h-[40px] px-3 rounded-xl bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <BookOpen className="w-4 h-4 text-amber-800 shrink-0" />
                    <span>പാഠം #{currentQuestion.lessonNumber} നോക്കി ഉത്തരം കണ്ടെത്താം</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {currentQuestion.options.map((opt, idx) => {
                    const myPicked = myAnswers[qIdx];
                    const answered = myPicked !== undefined;
                    const isCorrectOpt = idx === currentQuestion.correctIdx;
                    const isMyWrong = answered && myPicked === idx && !isCorrectOpt;
                    return (
                      <button
                        key={`${currentQuestion.uid}_opt_${idx}`}
                        type="button"
                        disabled={answered}
                        onClick={() => handlePlayerAnswerOption(idx)}
                        className={`w-full min-h-[50px] px-4 py-3 rounded-2xl border-2 text-left text-xs sm:text-sm font-bold transition-all cursor-pointer disabled:cursor-default ${
                          answered && isCorrectOpt
                            ? 'border-emerald-600 bg-emerald-50 text-emerald-950'
                            : isMyWrong
                            ? 'border-rose-500 bg-rose-50 text-rose-950'
                            : 'border-slate-200 bg-white hover:border-emerald-400 hover:bg-emerald-50/40 text-slate-900'
                        }`}
                      >
                        <span className="font-black text-emerald-700 mr-2">
                          {['A', 'B', 'C'][idx]}.
                        </span>
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Match Controls: Previous / Next / Submit */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={qIdx === 0}
                    onClick={() => {
                      sound.playClick();
                      setQIdx((i) => Math.max(0, i - 1));
                    }}
                    className="min-h-[40px] px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-black cursor-pointer disabled:opacity-40"
                  >
                    മുമ്പത്തേത്
                  </button>
                  <button
                    type="button"
                    disabled={qIdx >= deck.length - 1}
                    onClick={() => {
                      sound.playClick();
                      setQIdx((i) => Math.min(deck.length - 1, i + 1));
                    }}
                    className="min-h-[40px] px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-black cursor-pointer disabled:opacity-40"
                  >
                    അടുത്തത്
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    finishArenaMatch();
                  }}
                  className="min-h-[40px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black cursor-pointer"
                >
                  മത്സരം സമർപ്പിക്കാം ({Object.keys(myAnswers).length}/{deck.length})
                </button>
              </div>

              {/* In-Match Slide-Over Open-Book Lesson Reader Drawer */}
              {openBookBrief && (
                <div
                  className="fixed inset-0 z-[135] bg-slate-950/60 flex justify-end"
                  role="dialog"
                  aria-modal="true"
                  aria-label={`പാഠം #${openBookBrief.lessonNumber} റീഡർ`}
                  onClick={() => setOpenBookBrief(null)}
                >
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="w-full max-w-md h-full bg-white shadow-2xl border-l-2 border-amber-400 flex flex-col overflow-hidden"
                  >
                    <div className="bg-gradient-to-r from-emerald-950 to-teal-900 text-white px-4 py-3.5 flex items-center justify-between gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setOpenBookBrief(null)}
                        className="min-h-[34px] px-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-black inline-flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <ArrowLeft className="w-4 h-4 shrink-0" />
                        <span>തിരികെ</span>
                      </button>
                      <div className="min-w-0 flex-1 text-right">
                        <p className="text-[11px] font-bold text-amber-300 truncate">
                          ഓപ്പൺ-ബുക്ക് റീഡർ · {openBookBrief.groupLabel}
                        </p>
                        <h4 className="text-sm font-black truncate">
                          പാഠം #{openBookBrief.lessonNumber}: {openBookBrief.title}
                        </h4>
                      </div>
                    </div>
                    <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
                      <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50/70 p-3.5 space-y-1.5">
                        <p className="text-[11px] font-black text-emerald-800">
                          പ്രധാന പാഠക്കുറിപ്പ്
                        </p>
                        <p className="text-xs sm:text-sm font-bold text-slate-900 leading-relaxed">
                          {openBookBrief.keyFact}
                        </p>
                      </div>
                      <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-3.5 space-y-1">
                        <p className="text-[11px] font-black text-amber-900">പഠന സൂചന</p>
                        <p className="text-xs font-semibold text-amber-950 leading-relaxed">
                          {openBookBrief.contextHint}
                        </p>
                      </div>
                      {openBookBrief.relatedFacts.length > 0 && (
                        <div className="space-y-2">
                          <p className="text-xs font-black text-slate-700">
                            അനുബന്ധ അധ്യായ കുറിപ്പുകൾ
                          </p>
                          {openBookBrief.relatedFacts.map((rf) => (
                            <div
                              key={rf.lessonNumber}
                              className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1"
                            >
                              <p className="text-xs font-black text-emerald-900">
                                പാഠം #{rf.lessonNumber}: {rf.title}
                              </p>
                              <p className="text-[11px] font-semibold text-slate-600 leading-relaxed">
                                {rf.summary}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="p-3 border-t border-slate-200 bg-slate-50 shrink-0">
                      <button
                        type="button"
                        onClick={() => setOpenBookBrief(null)}
                        className="w-full min-h-[44px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black cursor-pointer"
                      >
                        ചോദ്യത്തിലേക്ക് മടങ്ങാം
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ==================== POST-MATCH RESULT & DIRECT LESSON STUDY LINKS ==================== */}
          {phase === 'result' && (
            <div className="rounded-3xl border-2 border-amber-400 bg-white p-5 space-y-4 shadow-sm">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setPhase('select');
                  }}
                  className="min-h-[36px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4 shrink-0" />
                  <span>തിരികെ</span>
                </button>
              </div>
              <div className="text-center space-y-1.5">
                <span className="w-14 h-14 mx-auto rounded-2xl bg-amber-100 border border-amber-300 flex items-center justify-center text-amber-700">
                  <Trophy className="w-7 h-7" />
                </span>
                <h2 className="text-xl font-black text-emerald-950">
                  {myScore >= rivalScore
                    ? 'ഗംഭീര വിജയം!'
                    : 'മികച്ച പരിശീലനം! വീണ്ടും ശ്രമിക്കാം'}
                </h2>
                <p className="text-xs font-bold text-slate-600 tabular-nums">
                  നിങ്ങളുടെ സ്കോർ: <strong className="text-emerald-800">{myScore}</strong> · എതിരാളി:{' '}
                  <strong className="text-amber-700">{rivalScore}</strong> · ശരിയുത്തരം:{' '}
                  <strong>{myCorrectCount}/{deck.length}</strong> · ⏱️ സമയം:{' '}
                  <strong>{formatTimerMMSS(matchElapsedSec)}</strong>
                  {earnedSpeedBonus > 0 ? ` · ⚡ സ്പീഡ് ബോണസ്: +${earnedSpeedBonus}` : ''}
                </p>
              </div>

              {/* Competitors Row (Tap to open Profile!) */}
              {lobbyJoinedPeers.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-xs font-black text-slate-700">മത്സരിച്ച പഠിതാക്കൾ (Profile കാണാൻ തൊടുക):</p>
                  <div className="flex flex-wrap gap-2">
                    {lobbyJoinedPeers.map((peer) => (
                      <button
                        key={peer.userId}
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          onInspectPeer(peer);
                        }}
                        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 cursor-pointer"
                      >
                        <ProfileAvatarBadge
                          avatarEmblemId={peer.avatarEmblemId}
                          displayName={peer.displayName}
                          rankTier={peer.rankTier}
                          size="xs"
                        />
                        <span className="text-xs font-black text-slate-900">{peer.displayName}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Missed / Reviewed Questions with 1-Tap Solo Lesson Study Links */}
              {reviewedList.length > 0 && (
                <div className="space-y-2.5 pt-2 border-t border-slate-200">
                  <h3 className="text-xs sm:text-sm font-black text-slate-900 flex items-center gap-1.5">
                    <BookOpen className="w-4 h-4 text-emerald-700" />
                    <span>പഠിക്കാനും മെച്ചപ്പെടുത്താനുമുള്ള ചോദ്യങ്ങൾ ({reviewedList.length})</span>
                  </h3>
                  <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                    {reviewedList.map((item, idx) => (
                      <div
                        key={`${item.question.uid}_rev_${idx}`}
                        className="rounded-2xl border border-slate-200 bg-slate-50 p-3 space-y-1.5"
                      >
                        <p className="text-xs font-black text-slate-900 leading-snug">
                          {item.question.question}
                        </p>
                        <p className="text-[11px] font-bold text-emerald-800">
                          ✅ ശരിയായ ഉത്തരം: {item.question.options[item.question.correctIdx]}
                        </p>
                        <p className="text-[11px] font-semibold text-slate-600 leading-relaxed">
                          {item.question.explanation}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            sound.playClick();
                            setPhase('select');
                            onJumpToSoloLesson(item.question.lessonId);
                          }}
                          className="min-h-[38px] px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <BookOpen className="w-3.5 h-3.5 shrink-0" />
                          <span>ഈ ഉത്തരം പഠിക്കാൻ: പാഠം #{item.question.lessonNumber}-ലേക്ക് പോകുക</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => startMatchmakingLobby(selectedMode, 'auto')}
                  className="flex-1 min-h-[44px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Trophy className="w-4 h-4 shrink-0" />
                  <span>വീണ്ടും മത്സരിക്കാം</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setPhase('select');
                  }}
                  className="min-h-[44px] px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs sm:text-sm font-black cursor-pointer"
                >
                  മത്സര വേദി മെനു
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* ==================== SUB-TAB 2: 15 REGIONAL DISTRICT CHANNELS & CLASH-OF-CLANS STUDY GROUPS ==================== */}
      {subTab === 'circles' && (
        <StudyGroupsView
          completedSoloCount={completedSoloCount}
          xp={xp}
          playerDisplayName={playerDisplayName}
          playerAvatarId={myAvatar}
          playerRegionLabel={playerRegionLabel}
          onInspectPeer={onInspectPeer}
          onToast={onToast}
        />
      )}
    </div>
  );
};
