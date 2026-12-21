import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Building2,
  CheckCircle2,
  Clock,
  Compass,
  Flame,
  HeartHandshake,
  MapPin,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Trophy,
  Users,
  Wifi,
  WifiOff,
  Zap,
} from 'lucide-react';
import { AnnouncementVehicleActivity } from '../../../components/LazyAnnouncementVehicleActivity';
import { GraphicsTierSelector } from '../../../ui/settings-hub/GraphicsTierSelector';
import {
  ALL_CITY_MISSION_IDS,
  VEHICLE_MISSIONS,
  type CityWorldMissionId,
} from '../../../data/cityVehicleMissions';
import type { KeralaCityVehicleId } from '../../../storage/passes-rewards/featureUnlockStore';
import { LESSON_QUIZZES } from '../../quizzes/lessonQuizzes';
import {
  CRISIS_SCENARIOS,
  DETECTIVE_CASES,
  KERALA_14_DISTRICT_RALLY,
  MOMENTUM_SAMASTHA_QUIZZES,
  TEAM_RELAY_LAPS,
  UNIT_BUILDER_STEPS,
} from './instantPlayData';
import { getCommunityPeerPool, type CommunityPeerProfile } from '../../../utils/communityPeersEngine';
import { ProfileAvatarBadge } from '../../../utils/profileAvatar';
import { useEcosystem } from '../../../storage/ecosystemStore';
import { ALL_LESSONS } from '../../../utils/lessonTracker';
import { useGameLives } from '../../../utils/gameLivesContext';
import { sound } from '../../../audio/ui-sfx/sound';

export type InstantPlayModeId =
  | 'menu'
  | 'kerala_city_fleet'
  | 'albirr_garden'
  | 'quick_blitz'
  | 'arena_multi'
  | 'crisis'
  | 'detective'
  | 'unit_builder'
  | 'kerala_rally'
  | 'team_relay';

export type InstantConnectionMode = 'online' | 'offline';
export type InstantPlayerCount = 1 | 2 | 4;

export interface InstantPlayHubProps {
  modeScope?: 'quick_3d' | 'quiz_only' | 'all';
  completedLessonIds: string[];
  playerDisplayName: string;
  playerDistrict?: string;
  initialMode?: InstantPlayModeId;
  initialVehicleId?: KeralaCityVehicleId;
  onClearInitialMode?: () => void;
  onLaunchStoryMode: () => void;
  onLaunchQuizHub?: () => void;
  onOpenClassicDuelModal?: () => void;
  onAwardXp: (amount: number, actionId: string) => void;
  onToast: (msg: string) => void;
  onInspectPeer?: (peer: CommunityPeerProfile) => void;
  onOpenChatPeer?: (peer: CommunityPeerProfile) => void;
}

interface Participant {
  id: string;
  name: string;
  isHuman: boolean;
  score: number;
  combo: number;
  maxCombo: number;
  correct: number;
}

interface BlitzQuizItem {
  id: string;
  question: string;
  options: [string, string, string];
  correctIdx: 0 | 1 | 2;
  explanation: string;
  lessonTitle: string;
}

function formatMMSS(sec: number): string {
  const safe = Math.max(0, sec);
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function buildShuffledQuizDeck(count: number): BlitzQuizItem[] {
  const titleById = new Map(ALL_LESSONS.map((l) => [l.id, l.title]));
  const lessonItems: BlitzQuizItem[] = Object.values(LESSON_QUIZZES).map((q) => ({
    id: q.lessonId,
    question: q.question,
    options: q.options,
    correctIdx: q.correctIdx,
    explanation: q.explanation,
    lessonTitle: titleById.get(q.lessonId) || 'SKSSF വിജ്ഞാന പാഠം',
  }));
  const momentumItems: BlitzQuizItem[] = MOMENTUM_SAMASTHA_QUIZZES.map((m) => ({
    id: m.id,
    question: m.question,
    options: m.options,
    correctIdx: m.correctIdx,
    explanation: m.explanation,
    lessonTitle: m.lessonTitle,
  }));
  const items = [...lessonItems, ...momentumItems];
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = items[i];
    items[i] = items[j];
    items[j] = tmp;
  }
  return items.slice(0, Math.min(count, items.length));
}

function comboMultiplier(streak: number): number {
  if (streak >= 8) return 4;
  if (streak >= 5) return 3;
  if (streak >= 3) return 2;
  return 1;
}

export const InstantPlayHub: React.FC<InstantPlayHubProps> = ({
  modeScope = 'all',
  completedLessonIds,
  playerDisplayName,
  playerDistrict,
  initialMode,
  initialVehicleId,
  onClearInitialMode,
  onLaunchStoryMode,
  onLaunchQuizHub,
  onOpenClassicDuelModal,
  onAwardXp,
  onToast,
  onInspectPeer,
  onOpenChatPeer,
}) => {
  const { state: ecoState, transactCurrency } = useEcosystem();
  const { lives, maxLives, openHeartRecovery } = useGameLives();

  // Launcher Settings
  const [connectionMode, setConnectionMode] = useState<InstantConnectionMode>('online');
  const [playerCount, setPlayerCount] = useState<InstantPlayerCount>(1);
  const [localNames, setLocalNames] = useState<[string, string, string, string]>([
    playerDisplayName || 'പഠിതാവ് 1',
    'പഠിതാവ് 2',
    'പഠിതാവ് 3',
    'പഠിതാവ് 4',
  ]);
  const [activeMode, setActiveMode] = useState<InstantPlayModeId>(initialMode || 'menu');
  const [selectedCityMissionId, setSelectedCityMissionId] = useState<CityWorldMissionId | undefined>(
    initialVehicleId
  );

  // Online 2P/4P 60-Second Matchmaking Waiting Lobby State
  const [quickLobbyMissionId, setQuickLobbyMissionId] = useState<CityWorldMissionId | null>(null);
  const [lobbySecondsLeft, setLobbySecondsLeft] = useState(60);
  const [lobbyTargetPeers, setLobbyTargetPeers] = useState<CommunityPeerProfile[]>([]);
  const [lobbyJoinedCount, setLobbyJoinedCount] = useState(0);
  const [lobbyLaunchCountdown, setLobbyLaunchCountdown] = useState<number | null>(null);
  const [activeMatchedPeers, setActiveMatchedPeers] = useState<CommunityPeerProfile[]>([]);
  const lobbyJoinTimersRef = useRef<number[]>([]);

  const clearLobbyJoinTimers = () => {
    lobbyJoinTimersRef.current.forEach((id) => window.clearTimeout(id));
    lobbyJoinTimersRef.current = [];
  };

  const cancelOnlineQuickLobby = () => {
    clearLobbyJoinTimers();
    setQuickLobbyMissionId(null);
    setLobbySecondsLeft(60);
    setLobbyTargetPeers([]);
    setLobbyJoinedCount(0);
    setLobbyLaunchCountdown(null);
  };

  const startOnlineQuickLobby = (mid: CityWorldMissionId) => {
    clearLobbyJoinTimers();
    const needed = Math.max(1, playerCount - 1);
    const seed = Math.floor(Math.random() * 97);
    const pool = getCommunityPeerPool(14, seed).filter(
      (p) =>
        p.userId !== ecoState.identity.userId &&
        p.displayName.trim() !== (playerDisplayName || '').trim()
    );
    const chosen = pool.slice(0, needed);
    setQuickLobbyMissionId(mid);
    setLobbyTargetPeers(chosen);
    setLobbyJoinedCount(0);
    setLobbySecondsLeft(60);
    setLobbyLaunchCountdown(null);

    // Random staggered join delays inside the 60-second waiting window
    const delaysMs: number[] =
      needed === 1
        ? [4500 + Math.floor(Math.random() * 11500)]
        : [
            3500 + Math.floor(Math.random() * 5500),
            10000 + Math.floor(Math.random() * 8500),
            19500 + Math.floor(Math.random() * 12500),
          ];

    delaysMs.forEach((delayMs, idx) => {
      const tid = window.setTimeout(() => {
        setLobbyJoinedCount((prev) => Math.max(prev, idx + 1));
        sound.playPop();
      }, delayMs);
      lobbyJoinTimersRef.current.push(tid);
    });
  };

  // Cleanup matchmaking timers on unmount
  useEffect(() => {
    return () => {
      lobbyJoinTimersRef.current.forEach((id) => window.clearTimeout(id));
      lobbyJoinTimersRef.current = [];
    };
  }, []);

  // 60-second countdown tick while waiting for online players
  useEffect(() => {
    if (!quickLobbyMissionId || lobbyLaunchCountdown !== null) return;
    const needed = Math.max(1, lobbyTargetPeers.length);
    if (lobbyJoinedCount >= needed) {
      setLobbyLaunchCountdown(3);
      return;
    }
    const iv = window.setInterval(() => {
      setLobbySecondsLeft((prev) => {
        if (prev <= 1) {
          setLobbyJoinedCount(needed);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(iv);
  }, [quickLobbyMissionId, lobbyJoinedCount, lobbyTargetPeers.length, lobbyLaunchCountdown]);

  // 3-2-1 automatic launch countdown once all online players have joined
  useEffect(() => {
    if (!quickLobbyMissionId || lobbyLaunchCountdown === null) return;
    if (lobbyLaunchCountdown <= 0) {
      const missionToStart = quickLobbyMissionId;
      const peersToUse = lobbyTargetPeers;
      clearLobbyJoinTimers();
      setActiveMatchedPeers(peersToUse);
      setSelectedCityMissionId(missionToStart);
      setQuickLobbyMissionId(null);
      setLobbyLaunchCountdown(null);
      sound.playPop();
      setActiveMode('kerala_city_fleet');
      return;
    }
    sound.playClick();
    const tid = window.setTimeout(() => {
      setLobbyLaunchCountdown((prev) => (prev === null ? null : prev - 1));
    }, 950);
    return () => window.clearTimeout(tid);
  }, [quickLobbyMissionId, lobbyLaunchCountdown, lobbyTargetPeers]);

  useEffect(() => {
    if (initialMode) {
      if (initialMode === 'albirr_garden') {
        setSelectedCityMissionId('garden');
        setActiveMode('kerala_city_fleet');
      } else {
        setActiveMode(initialMode);
      }
      if (initialVehicleId) {
        setSelectedCityMissionId(initialVehicleId);
      }
      onClearInitialMode?.();
    }
  }, [initialMode, initialVehicleId, onClearInitialMode]);

  // Shared Session State for Quiz-based Modes (Quick Blitz, Multi Arena, Kerala Rally, Team Relay)
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [activeTurnIdx, setActiveTurnIdx] = useState(0);
  const [awaitingPassHandoff, setAwaitingPassHandoff] = useState(false);

  // Quick Blitz & Arena Multi State
  const [quizDeck, setQuizDeck] = useState<BlitzQuizItem[]>([]);
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizPicked, setQuizPicked] = useState<number | null>(null);
  const [blitzElapsedSec, setBlitzElapsedSec] = useState(0);
  const [sessionDone, setSessionDone] = useState(false);

  // Crisis Management State
  const [crisisIdx, setCrisisIdx] = useState(0);
  const [crisisPicked, setCrisisPicked] = useState<number | null>(null);
  const [crisisHarmony, setCrisisHarmony] = useState(0);
  const [crisisCombo, setCrisisCombo] = useState(0);
  const [crisisMaxCombo, setCrisisMaxCombo] = useState(0);

  // Historical Detective State
  const [detIdx, setDetIdx] = useState(0);
  const [revealedClues, setRevealedClues] = useState(1);
  const [detPicked, setDetPicked] = useState<number | null>(null);
  const [detScore, setDetScore] = useState(0);
  const [detCombo, setDetCombo] = useState(0);
  const [detMaxCombo, setDetMaxCombo] = useState(0);

  // Unit Builder State
  const [ubIdx, setUbIdx] = useState(0);
  const [ubPicked, setUbPicked] = useState<number | null>(null);
  const [ubKnowledge, setUbKnowledge] = useState(20);
  const [ubHarmony, setUbHarmony] = useState(20);
  const [ubService, setUbService] = useState(20);

  // 14-District Kerala Rally State
  const [rallyIdx, setRallyIdx] = useState(0);
  const [rallyPicked, setRallyPicked] = useState<number | null>(null);
  const [rallyScore, setRallyScore] = useState(0);
  const [rallyCombo, setRallyCombo] = useState(0);
  const [rallyMaxCombo, setRallyMaxCombo] = useState(0);
  const [rallyElapsedSec, setRallyElapsedSec] = useState(0);

  // Team Relay State
  const [relayLapIdx, setRelayLapIdx] = useState(0);
  const [relayPicked, setRelayPicked] = useState<number | null>(null);
  const [relayScore, setRelayScore] = useState(0);
  const [relayCombo, setRelayCombo] = useState(0);

  const rewardGrantedRef = useRef(false);

  useEffect(() => {
    if (playerDisplayName) {
      setLocalNames((prev) => [playerDisplayName, prev[1], prev[2], prev[3]]);
    }
  }, [playerDisplayName]);

  const completedCount = useMemo(() => {
    const doneSet = new Set(completedLessonIds);
    return ALL_LESSONS.filter((l) => doneSet.has(l.id)).length;
  }, [completedLessonIds]);

  const nextLessonTitle = useMemo(() => {
    const doneSet = new Set(completedLessonIds);
    const next = ALL_LESSONS.find((l) => !doneSet.has(l.id)) || ALL_LESSONS[0];
    return next.title;
  }, [completedLessonIds]);

  const grantModeCompletionReward = (modeId: InstantPlayModeId, xpAmount: number, silverAmount: number) => {
    if (rewardGrantedRef.current) return;
    rewardGrantedRef.current = true;
    const todayKey = new Date().toISOString().slice(0, 10);
    const actionKey = `instant_play_${modeId}_${todayKey}`;
    onAwardXp(xpAmount, `${actionKey}_${Date.now()}`);
    if (!ecoState.ledger.some((e) => e.action === actionKey)) {
      transactCurrency({
        action: actionKey,
        deltaSilver: silverAmount,
        meta: modeId,
      });
      onToast(`അഭിനന്ദനങ്ങൾ! +${xpAmount} XP · +${silverAmount} വെള്ളി നാണയങ്ങൾ നേടി!`);
    } else {
      onToast(`മികച്ച കളി! +${xpAmount} XP നേടി!`);
    }
    sound.playRewardCelebration('normal');
  };

  const buildParticipants = (count: InstantPlayerCount, conn: InstantConnectionMode): Participant[] => {
    const firstName = localNames[0].trim() || playerDisplayName || 'പഠിതാവ് 1';
    if (count === 1) {
      return [{ id: 'p0', name: firstName, isHuman: true, score: 0, combo: 0, maxCombo: 0, correct: 0 }];
    }
    if (conn === 'offline') {
      return Array.from({ length: count }).map((_, idx) => ({
        id: `local_${idx}`,
        name: localNames[idx].trim() || `പഠിതാവ് ${idx + 1}`,
        isHuman: true,
        score: 0,
        combo: 0,
        maxCombo: 0,
        correct: 0,
      }));
    }
    // Online mode: real community learner roster
    const peers = getCommunityPeerPool(12, Math.floor(Date.now() / 60000) % 53).filter(
      (p) => p.userId !== ecoState.identity.userId
    );
    const list: Participant[] = [
      { id: 'me', name: firstName, isHuman: true, score: 0, combo: 0, maxCombo: 0, correct: 0 },
    ];
    for (let i = 0; i < count - 1; i++) {
      const peer = peers[i];
      list.push({
        id: peer?.userId || `peer_${i}`,
        name: peer?.displayName || `പഠന കൂട്ടായ്മ അംഗം ${i + 2}`,
        isHuman: false,
        score: 0,
        combo: 0,
        maxCombo: 0,
        correct: 0,
      });
    }
    return list;
  };

  const launchMode = (modeId: InstantPlayModeId) => {
    sound.unlockAudio();
    sound.playPop();
    rewardGrantedRef.current = false;
    setSessionDone(false);
    setAwaitingPassHandoff(false);
    setActiveTurnIdx(0);

    if (modeId === 'kerala_city_fleet') {
      setActiveMode('kerala_city_fleet');
      return;
    }

    if (modeId === 'albirr_garden') {
      setActiveMode('albirr_garden');
      return;
    }

    if (modeId === 'quick_blitz') {
      const roster = buildParticipants(playerCount, connectionMode);
      setParticipants(roster);
      setQuizDeck(buildShuffledQuizDeck(16));
      setQuizIdx(0);
      setQuizPicked(null);
      setBlitzElapsedSec(0);
      setActiveMode('quick_blitz');
      return;
    }

    if (modeId === 'arena_multi') {
      const effectiveCount: InstantPlayerCount = playerCount === 1 ? 2 : playerCount;
      setPlayerCount(effectiveCount);
      const roster = buildParticipants(effectiveCount, connectionMode);
      setParticipants(roster);
      setQuizDeck(buildShuffledQuizDeck(effectiveCount === 4 ? 12 : 8));
      setQuizIdx(0);
      setQuizPicked(null);
      setBlitzElapsedSec(0);
      setActiveMode('arena_multi');
      return;
    }

    if (modeId === 'crisis') {
      setCrisisIdx(0);
      setCrisisPicked(null);
      setCrisisHarmony(0);
      setCrisisCombo(0);
      setCrisisMaxCombo(0);
      setActiveMode('crisis');
      return;
    }

    if (modeId === 'detective') {
      setDetIdx(0);
      setRevealedClues(1);
      setDetPicked(null);
      setDetScore(0);
      setDetCombo(0);
      setDetMaxCombo(0);
      setActiveMode('detective');
      return;
    }

    if (modeId === 'unit_builder') {
      setUbIdx(0);
      setUbPicked(null);
      setUbKnowledge(20);
      setUbHarmony(20);
      setUbService(20);
      setActiveMode('unit_builder');
      return;
    }

    if (modeId === 'kerala_rally') {
      setRallyIdx(0);
      setRallyPicked(null);
      setRallyScore(0);
      setRallyCombo(0);
      setRallyMaxCombo(0);
      setRallyElapsedSec(0);
      setActiveMode('kerala_rally');
      return;
    }

    if (modeId === 'team_relay') {
      const relayCount: InstantPlayerCount = playerCount === 1 ? 2 : playerCount;
      const roster = buildParticipants(relayCount, connectionMode);
      setParticipants(roster);
      setRelayLapIdx(0);
      setRelayPicked(null);
      setRelayScore(0);
      setRelayCombo(0);
      setActiveMode('team_relay');
    }
  };

  // Up-Counting Elapsed Timer (00:00 -> 00:01 -> ...) for Quick Blitz, Arena Multi & 14-District Rally (Zero timeout lockout!)
  useEffect(() => {
    if (sessionDone) return;
    if (
      activeMode !== 'quick_blitz' &&
      activeMode !== 'arena_multi' &&
      activeMode !== 'kerala_rally'
    ) {
      return;
    }
    const iv = window.setInterval(() => {
      if (activeMode === 'kerala_rally') {
        setRallyElapsedSec((prev) => prev + 1);
      } else {
        setBlitzElapsedSec((prev) => prev + 1);
      }
    }, 1000);
    return () => window.clearInterval(iv);
  }, [activeMode, sessionDone]);

  // Handler for Quick Blitz & Multi Arena Answer
  const handleBlitzOrArenaAnswer = (optIdx: number) => {
    if (quizPicked !== null || sessionDone) return;
    const current = quizDeck[quizIdx];
    if (!current) return;
    sound.unlockAudio();
    setQuizPicked(optIdx);

    const isCorrect = optIdx === current.correctIdx;
    const turnOwnerIdx = connectionMode === 'offline' ? activeTurnIdx : 0;

    setParticipants((prev) =>
      prev.map((p, idx) => {
        if (idx === turnOwnerIdx) {
          if (isCorrect) {
            const nextCombo = p.combo + 1;
            const mult = comboMultiplier(nextCombo);
            const pts = 15 * mult;
            return {
              ...p,
              score: p.score + pts,
              combo: nextCombo,
              maxCombo: Math.max(p.maxCombo, nextCombo),
              correct: p.correct + 1,
            };
          }
          return { ...p, combo: 0 };
        }
        // In Online mode, other community peers answer alongside each round cleanly
        if (connectionMode === 'online' && !p.isHuman) {
          const peerHit = Math.random() < 0.72;
          if (peerHit) {
            const nextCombo = p.combo + 1;
            const mult = comboMultiplier(nextCombo);
            return {
              ...p,
              score: p.score + 15 * mult,
              combo: nextCombo,
              maxCombo: Math.max(p.maxCombo, nextCombo),
              correct: p.correct + 1,
            };
          }
          return { ...p, combo: 0 };
        }
        return p;
      })
    );

    if (isCorrect) {
      const currentCombo = (participants[turnOwnerIdx]?.combo ?? 0) + 1;
      sound.playSuccess(Math.min(3, comboMultiplier(currentCombo)));
    } else {
      sound.playError();
    }
  };

  const advanceBlitzOrArena = () => {
    sound.playClick();
    if (quizIdx + 1 >= quizDeck.length) {
      setSessionDone(true);
      const speedBonusXp = Math.max(5, 25 - Math.floor(blitzElapsedSec / 25));
      grantModeCompletionReward(
        activeMode === 'arena_multi' ? 'arena_multi' : 'quick_blitz',
        (activeMode === 'arena_multi' ? 35 : 30) + speedBonusXp,
        10
      );
      return;
    }
    const nextQ = quizIdx + 1;
    setQuizIdx(nextQ);
    setQuizPicked(null);
    if (connectionMode === 'offline' && participants.length > 1) {
      setActiveTurnIdx((prev) => (prev + 1) % participants.length);
      setAwaitingPassHandoff(true);
    }
  };

  /* ==================== ONLINE 2P / 4P 60-SECOND MATCHMAKING WAITING LOBBY ==================== */
  if (activeMode === 'menu' && quickLobbyMissionId) {
    const vm = VEHICLE_MISSIONS[quickLobbyMissionId];
    const totalSlots = playerCount;
    const neededRivals = Math.max(1, totalSlots - 1);
    const allReady = lobbyJoinedCount >= neededRivals;

    return (
      <div className="space-y-4">
        <div className="rounded-3xl bg-gradient-to-br from-emerald-950 via-slate-900 to-teal-950 text-white p-5 border-2 border-amber-400/75 space-y-4 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-12 h-12 rounded-2xl bg-emerald-900/90 border border-amber-400/60 text-2xl flex items-center justify-center shrink-0">
                {vm.emoji}
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-black text-emerald-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Wifi className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>ഓൺലൈൻ {playerCount}P മാച്ച് മേക്കിംഗ്</span>
                </p>
                <h2 className="text-base sm:text-lg font-black text-white truncate">
                  {vm.nameMl} · എല്ലാവർക്കും ഒരേ വാഹനം
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="rounded-xl bg-black/45 border border-amber-400/50 px-3 py-1.5 text-center">
                <div className="text-[10px] font-bold text-amber-200/80">
                  {allReady ? 'തുടങ്ങുന്നു' : 'കാത്തിരിപ്പ്'}
                </div>
                <div className="text-lg font-black font-mono tabular-nums text-amber-300 leading-tight">
                  {lobbyLaunchCountdown !== null ? `${lobbyLaunchCountdown}s` : formatMMSS(lobbySecondsLeft)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  cancelOnlineQuickLobby();
                }}
                className="min-h-[40px] px-3 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-black cursor-pointer"
              >
                തിരികെ
              </button>
            </div>
          </div>

          <div className="rounded-2xl bg-black/30 border border-white/10 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
            <span className="font-bold text-emerald-100">
              {allReady
                ? '🎉 എല്ലാ കളിക്കാരും എത്തി! ഗെയിം ആരംഭിക്കുന്നു...'
                : `ഓൺലൈൻ കളിക്കാർക്കായി തിരയുന്നു (${lobbyJoinedCount + 1}/${totalSlots} എത്തി)...`}
            </span>
            <span className="font-black text-amber-300 tabular-nums shrink-0">
              {lobbyJoinedCount + 1} / {totalSlots}
            </span>
          </div>

          {/* Player Slots Grid */}
          <div className={`grid gap-2.5 ${playerCount === 2 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2'}`}>
            {/* Slot 1: Local Player */}
            <div className="rounded-2xl bg-emerald-900/55 border-2 border-emerald-400/75 p-3 flex items-center gap-3">
              <ProfileAvatarBadge
                avatarEmblemId="monogram"
                displayName={playerDisplayName || 'പഠിതാവ്'}
                size="md"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-black text-white truncate">
                    {playerDisplayName || 'പഠിതാവ്'}
                  </span>
                  <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-emerald-500/30 text-emerald-200 shrink-0">
                    നിങ്ങൾ
                  </span>
                </div>
                <p className="text-[11px] font-semibold text-emerald-200/85 truncate">
                  {playerDistrict || 'മലപ്പുറം'} · {vm.nameMl}
                </p>
              </div>
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            </div>

            {/* Opponent Slots */}
            {lobbyTargetPeers.map((peer, idx) => {
              const joined = idx < lobbyJoinedCount;
              return (
                <div
                  key={peer.userId}
                  className={`rounded-2xl p-3 flex items-center gap-3 border-2 transition-all ${
                    joined
                      ? 'bg-slate-800/80 border-amber-400/70'
                      : 'bg-slate-950/60 border-dashed border-slate-600/80'
                  }`}
                >
                  {joined ? (
                    <>
                      <ProfileAvatarBadge
                        avatarEmblemId={peer.avatarEmblemId}
                        displayName={peer.displayName}
                        rankTier={peer.rankTier}
                        size="md"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-black text-white truncate">
                            {peer.displayName}
                          </span>
                          <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                        </div>
                        <p className="text-[11px] font-semibold text-amber-200/85 truncate">
                          {peer.district} · {peer.villageName}
                        </p>
                      </div>
                      <CheckCircle2 className="w-5 h-5 text-amber-400 shrink-0" />
                    </>
                  ) : (
                    <>
                      <div className="w-11 h-11 rounded-full bg-slate-800 border border-slate-600 flex items-center justify-center shrink-0 animate-pulse">
                        <Search className="w-4 h-4 text-slate-400" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-black text-slate-300">
                          കളിക്കാരനെ കാത്തിരിക്കുന്നു...
                        </div>
                        <p className="text-[11px] font-semibold text-slate-400">
                          ഓൺലൈൻ കമ്മ്യൂണിറ്റിയിൽ നിന്ന് ജോയിൻ ചെയ്യുന്നു
                        </p>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  /* ==================== MENU VIEW: QUICK GAME (3D WORLD) OR QUIZ HUB ==================== */
  if (activeMode === 'menu' && modeScope === 'quick_3d') {
    const dist = playerDistrict?.trim();
    const mapHeading = dist ? `${dist} · ഗ്രാമം & സിറ്റി (3D വേൾഡ്)` : 'ഗ്രാമം & സിറ്റി (3D ഓപ്പൺ വേൾഡ്)';

    return (
      <div className="space-y-4">
        {/* Unified Village & City 3D Quick Game Hero */}
        <div className="rounded-3xl bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-900 text-white p-4 sm:p-5 border-2 border-amber-400/70 space-y-3.5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 space-y-0.5">
              <p className="text-xs font-bold text-amber-300">
                ⚡ ക്വിക്ക് ഗെയിം · ലോക്കില്ലാതെ നേരിട്ട് കളിക്കാം
              </p>
              <h2 className="text-lg sm:text-xl font-black leading-tight">{mapHeading}</h2>
              <p className="text-xs font-semibold text-emerald-100/90 leading-snug">
                ഒരൊറ്റ 3D മാപ്പിൽ അൽബിർ പൂന്തോട്ടവും എല്ലാ വാഹനങ്ങളും ഓടിക്കാം · ബോട്ട് ജെട്ടിയും എയർപോർട്ടും ദൂരെ കാണാം!
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {onLaunchQuizHub && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    onLaunchQuizHub();
                  }}
                  className="min-h-[36px] px-3 rounded-xl bg-white/15 hover:bg-white/25 text-amber-200 text-xs font-black inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trophy className="w-3.5 h-3.5" />
                  <span>ക്വിസ് ഗെയിം →</span>
                </button>
              )}
            </div>
          </div>

          {/* Online vs Offline Mode Switch */}
          <div className="rounded-2xl bg-black/30 p-1 grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setConnectionMode('online');
              }}
              className={`min-h-[38px] px-3 rounded-xl text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                connectionMode === 'online'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'text-emerald-100 hover:bg-white/10'
              }`}
            >
              <Wifi className="w-3.5 h-3.5 shrink-0" />
              <span>ഓൺലൈൻ (യഥാർത്ഥ കളിക്കാർ)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setConnectionMode('offline');
              }}
              className={`min-h-[38px] px-3 rounded-xl text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                connectionMode === 'offline'
                  ? 'bg-sky-400 text-slate-950'
                  : 'text-emerald-100 hover:bg-white/10'
              }`}
            >
              <WifiOff className="w-3.5 h-3.5 shrink-0" />
              <span>ഓഫ്‌ലൈൻ (മത്സരാർത്ഥി 1-3)</span>
            </button>
          </div>

          {/* 1P Solo / 2P / 4P Selector */}
          <div className="rounded-2xl bg-black/25 p-1.5 grid grid-cols-3 gap-1.5">
            {(
              [
                { n: 1 as const, label: '1P · സോളോ' },
                {
                  n: 2 as const,
                  label: connectionMode === 'online' ? '2P · ഓൺലൈൻ' : '2P · മത്സരാർത്ഥി 1',
                },
                {
                  n: 4 as const,
                  label: connectionMode === 'online' ? '4P · ഓൺലൈൻ' : '4P · മത്സരാർത്ഥി 1-3',
                },
              ] as const
            ).map(({ n, label }) => (
              <button
                key={n}
                type="button"
                onClick={() => {
                  sound.playClick();
                  setPlayerCount(n);
                }}
                className={`min-h-[40px] px-2 rounded-xl text-[11px] sm:text-xs font-black cursor-pointer transition-colors ${
                  playerCount === n
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-emerald-100 hover:bg-white/10'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <GraphicsTierSelector compact onSelectToast={onToast} />

        {/* All 9 Unified 3D Village & City Missions (Directly Playable Open Hook!) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {ALL_CITY_MISSION_IDS.map((mid) => {
            const vm = VEHICLE_MISSIONS[mid];
            return (
              <button
                key={mid}
                type="button"
                onClick={() => {
                  sound.playPop();
                  if (connectionMode === 'online' && playerCount > 1 && mid !== 'garden') {
                    startOnlineQuickLobby(mid);
                  } else {
                    setActiveMatchedPeers([]);
                    setSelectedCityMissionId(mid);
                    launchMode('kerala_city_fleet');
                  }
                }}
                className="group rounded-2xl border border-slate-200 hover:border-emerald-500 bg-white p-4 text-left transition-all flex items-start gap-3 cursor-pointer shadow-2xs hover:shadow-sm"
              >
                <span className="w-12 h-12 rounded-xl bg-emerald-950 text-2xl flex items-center justify-center shrink-0 border border-amber-400/50">
                  {vm.emoji}
                </span>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-black text-slate-900 leading-snug truncate">
                      {vm.nameMl}
                    </h3>
                    <span className="text-[11px] font-extrabold text-emerald-700 shrink-0 whitespace-nowrap">
                      +{vm.rewardXp} XP
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-slate-600 leading-snug">
                    {vm.missionTitleMl}
                  </p>
                </div>
              </button>
            );
          })}

          {/* Future Locked Perimeter Zones (Visible in 3D map, dimmed Coming Soon here) */}
          {[
            {
              id: 'future_boat_jetty',
              emoji: '⛵',
              title: 'ബോട്ട് ജെട്ടി & കായൽ യാത്ര',
              subtitle: 'മാപ്പിന്റെ തെക്കേ അറ്റത്തെ കായലും ബോട്ട് ജെട്ടിയും — വരും ഘട്ടത്തിൽ തുറക്കും',
            },
            {
              id: 'future_airport_runway',
              emoji: '✈️',
              title: 'എയർപോർട്ട് റൺവേ മിഷൻ',
              subtitle: 'മാപ്പിന്റെ വടക്കേ അറ്റത്തെ എയർപോർട്ട് — വരും ഘട്ടത്തിൽ തുറക്കും',
            },
          ].map((future) => (
            <div
              key={future.id}
              aria-disabled="true"
              className="rounded-2xl border border-slate-200 bg-slate-100/80 opacity-55 grayscale-[45%] p-4 text-left flex items-start gap-3 cursor-not-allowed select-none"
            >
              <span className="w-12 h-12 rounded-xl bg-slate-300 text-2xl flex items-center justify-center shrink-0">
                {future.emoji}
              </span>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-black text-slate-700 leading-snug truncate">
                    {future.title}
                  </h3>
                  <span className="text-[10.5px] font-black text-slate-500 shrink-0 whitespace-nowrap">
                    🔒
                  </span>
                </div>
                <p className="text-xs font-semibold text-slate-500 leading-snug">
                  {future.subtitle}
                </p>
                <p className="pt-0.5 text-[11px] font-black text-slate-500">
                  കമിങ് സൂൺ (Coming Soon)
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Gentle Story Mode Invitation Footer */}
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-emerald-950">
            📖 ഈ മിഷനുകളുടെ മുഴുവൻ ചരിത്രവും കഥയും അറിയണോ? ({completedCount}/62 പാഠങ്ങൾ)
          </span>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onLaunchStoryMode();
            }}
            className="font-black text-emerald-800 hover:underline cursor-pointer whitespace-nowrap"
          >
            സ്റ്റോറി മോഡിൽ വായിക്കാം →
          </button>
        </div>
      </div>
    );
  }

  if (activeMode === 'menu') {
    const ALL_MODE_CARDS: {
      id: InstantPlayModeId | 'story';
      title: string;
      subtitle: string;
      duration: string;
      accentClass: string;
      Icon: React.FC<{ className?: string }>;
      onOpen: () => void;
      comingSoon?: boolean;
      isQuiz?: boolean;
    }[] = [
      {
        id: 'kerala_city_fleet',
        title: '🚙 ഗ്രാമം & സിറ്റി (3D ഓപ്പൺ വേൾഡ്)',
        subtitle:
          'അൽബിർ പൂന്തോട്ടം, കാർ/ജീപ്പ്, ആംബുലൻസ്, ഫയർഫോഴ്സ്, JCB, ഹെലികോപ്റ്റർ, എയർപോർട്ട് & റെയിൽവേ എല്ലാം ഒരൊറ്റ 3D മാപ്പിൽ!',
        duration: '3D ഗെയിം',
        accentClass: 'bg-amber-400 text-slate-950',
        Icon: Compass,
        onOpen: () => {
          setSelectedCityMissionId('car');
          launchMode('kerala_city_fleet');
        },
      },
      {
        id: 'quick_blitz',
        title: '5-മിനിറ്റ് ഇൻസ്റ്റന്റ് പ്ലേ',
        subtitle: 'അതിവേഗ വിജ്ഞാന ചോദ്യങ്ങളും കോംബോ സ്ട്രീക്കും (വേഗത്തിൽ പൂർത്തിയാക്കൂ, ഉയർന്ന ബോണസ് നേടൂ!)',
        duration: '~5 മിനിറ്റ്',
        accentClass: 'bg-amber-400 text-slate-950',
        Icon: Zap,
        isQuiz: true,
        onOpen: () => launchMode('quick_blitz'),
      },
      {
        id: 'arena_multi',
        title: 'സോളോ / ഡ്യുവോ / 4-പ്ലെയർ ക്വിസ്',
        subtitle:
          connectionMode === 'offline'
            ? 'ഒരേ ഫോണിൽ 2 അല്ലെങ്കിൽ 4 കൂട്ടുകാർക്ക് Pass & Play'
            : 'Online പഠന കൂട്ടായ്മ അംഗങ്ങൾക്കൊപ്പം വേഗതാ ക്വിസ്',
        duration: `${playerCount === 1 ? '2P / 4P' : `${playerCount}P`}`,
        accentClass: 'bg-teal-700 text-white',
        Icon: Trophy,
        isQuiz: true,
        onOpen: () => launchMode('arena_multi'),
      },
      {
        id: 'kerala_rally',
        title: '14 ജില്ലാ കേരള വിജ്ഞാന റാലി',
        subtitle: 'കാസർകോട് മുതൽ തിരുവനന്തപുരം വരെ 14 ജില്ലകളിലൂടെ വിജ്ഞാന യാത്ര',
        duration: '14 ജില്ലകൾ',
        accentClass: 'bg-amber-500 text-slate-950',
        Icon: MapPin,
        isQuiz: true,
        onOpen: () => launchMode('kerala_rally'),
      },
      {
        id: 'crisis',
        title: 'ദുരന്ത നിവാരണം (Crisis Management)',
        subtitle: 'വിഖായ & സാമൂഹിക സേവന പ്രതിസന്ധികളിൽ വിവേകപൂർണ്ണ തീരുമാനങ്ങൾ',
        duration: '5 ഘട്ടങ്ങൾ',
        accentClass: 'bg-emerald-800 text-amber-200',
        Icon: HeartHandshake,
        isQuiz: true,
        onOpen: () => launchMode('crisis'),
      },
      {
        id: 'detective',
        title: 'ചരിത്ര അന്വേഷകൻ (Historical Detective)',
        subtitle: 'സൂചനകളിൽ നിന്ന് സമസ്ത-SKSSF ചരിത്ര സത്യങ്ങൾ കണ്ടെത്താം',
        duration: '5 കേസുകൾ',
        accentClass: 'bg-slate-800 text-amber-300',
        Icon: Search,
        isQuiz: true,
        onOpen: () => launchMode('detective'),
      },
      {
        id: 'unit_builder',
        title: 'യൂണിറ്റ് ബിൽഡർ (Unit Builder)',
        subtitle: 'വിജ്ഞാനവും സൗഹാർദ്ദവും സേവനവും വളർത്തി മാതൃകാ യൂണിറ്റ് നിർമ്മിക്കാം',
        duration: '5 പദ്ധതികൾ',
        accentClass: 'bg-emerald-600 text-white',
        Icon: Building2,
        isQuiz: true,
        onOpen: () => launchMode('unit_builder'),
      },
      {
        id: 'team_relay',
        title: 'ടീം റിലേ (Team Relay)',
        subtitle: '4 ലാപ്പുകളിൽ വിജ്ഞാന ദീപം കൈമാറി കൂട്ടായ്മ വിജയം നേടാം',
        duration: '4 ലാപ്പുകൾ',
        accentClass: 'bg-teal-800 text-amber-200',
        Icon: Compass,
        isQuiz: true,
        onOpen: () => launchMode('team_relay'),
      },
      {
        id: 'story',
        title: 'സ്റ്റോറി മോഡ്',
        subtitle: `62 പാഠങ്ങൾ · അടുത്തത്: ${nextLessonTitle}`,
        duration: `${completedCount}/62`,
        accentClass: 'bg-emerald-700 text-white',
        Icon: BookOpen,
        onOpen: () => {
          sound.playClick();
          onLaunchStoryMode();
        },
      },
    ];

    const MODE_CARDS =
      modeScope === 'quiz_only' ? ALL_MODE_CARDS.filter((c) => c.isQuiz) : ALL_MODE_CARDS;

    return (
      <div className="space-y-4">
        {/* Clean Quiz Hub & Online / Offline Pass & Play Controls */}
        <div className="rounded-3xl bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-900 text-white p-4 sm:p-5 border-2 border-amber-400/70 space-y-3.5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 space-y-0.5">
              <p className="text-xs font-bold text-amber-300">
                🏆 വിജ്ഞാന ക്വിസ് ഗെയിമുകൾ · Online &amp; Offline Pass &amp; Play
              </p>
              <h2 className="text-lg sm:text-xl font-black leading-tight">
                ക്വിസ് ഗെയിം സെന്റർ
              </h2>
            </div>
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-100 tabular-nums">
              <span>{connectionMode === 'online' ? 'Online' : 'Offline · Pass & Play'}</span>
              <span aria-hidden="true">·</span>
              <span>{playerCount} Players</span>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  openHeartRecovery();
                }}
                className={`ml-1 px-2.5 py-1 rounded-xl text-[11px] font-black cursor-pointer transition-colors ${
                  lives <= 0
                    ? 'bg-rose-500 hover:bg-rose-400 text-white animate-pulse'
                    : 'bg-white/15 hover:bg-white/25 text-rose-200'
                }`}
              >
                {lives <= 0 ? '❤️‍🩹 ഹൃദയം തിരിച്ചുപിടിക്കാം' : `❤️ ${lives}/${maxLives}`}
              </button>
            </div>
          </div>

          {/* Connection Mode (Online vs Offline Pass & Play) + Player Count (Solo / Duo / 4-Player) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            <div className="rounded-2xl bg-black/25 p-1.5 flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setConnectionMode('online');
                }}
                className={`flex-1 min-h-[40px] px-3 rounded-xl text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                  connectionMode === 'online'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-emerald-100 hover:bg-white/10'
                }`}
              >
                <Wifi className="w-4 h-4 shrink-0" />
                <span>Online</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setConnectionMode('offline');
                  if (playerCount === 1) setPlayerCount(2);
                }}
                className={`flex-1 min-h-[40px] px-3 rounded-xl text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                  connectionMode === 'offline'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-emerald-100 hover:bg-white/10'
                }`}
              >
                <WifiOff className="w-4 h-4 shrink-0" />
                <span>Offline · Pass &amp; Play</span>
              </button>
            </div>

            <div className="rounded-2xl bg-black/25 p-1.5 grid grid-cols-3 gap-1">
              {(
                [
                  { n: 1 as const, label: 'Solo (1P)' },
                  { n: 2 as const, label: 'Duo (2P)' },
                  { n: 4 as const, label: '4-Player' },
                ] as const
              ).map(({ n, label }) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setPlayerCount(n);
                  }}
                  className={`min-h-[40px] px-2 rounded-xl text-xs font-black cursor-pointer transition-colors whitespace-nowrap ${
                    playerCount === n
                      ? 'bg-emerald-400 text-slate-950'
                      : 'text-emerald-100 hover:bg-white/10'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Local Pass & Play Player Name Setup (Only when Offline + Multi-Player) */}
          {connectionMode === 'offline' && playerCount > 1 && (
            <div className="rounded-2xl bg-slate-950/55 border border-emerald-400/35 p-3 space-y-2">
              <p className="text-[11px] font-extrabold text-amber-200">
                ഒരേ ഫോണിൽ മാറി മാറി കളിക്കുന്ന Players പേരുകൾ:
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {Array.from({ length: playerCount }).map((_, idx) => (
                  <input
                    key={idx}
                    type="text"
                    maxLength={18}
                    value={localNames[idx]}
                    onChange={(e) => {
                      const val = e.target.value;
                      setLocalNames((prev) => {
                        const next = [...prev] as [string, string, string, string];
                        next[idx] = val;
                        return next;
                      });
                    }}
                    placeholder={`പഠിതാവ് ${idx + 1}`}
                    aria-label={`പഠിതാവ് ${idx + 1} പേര്`}
                    className="min-h-[38px] px-2.5 rounded-xl bg-slate-900 border border-emerald-500/40 text-white text-xs font-bold focus:outline-none focus:border-amber-300"
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Playable Quiz Modes Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {MODE_CARDS.map(({ id, title, subtitle, duration, accentClass, Icon, onOpen, comingSoon }) => (
            <button
              key={id}
              type="button"
              disabled={comingSoon}
              onClick={comingSoon ? undefined : onOpen}
              className={`group rounded-2xl border p-4 text-left transition-all flex items-start gap-3 ${
                comingSoon
                  ? 'border-slate-200 bg-slate-100/80 opacity-55 cursor-not-allowed grayscale-[45%]'
                  : 'border-slate-200 hover:border-emerald-500 bg-white cursor-pointer shadow-2xs hover:shadow-sm'
              }`}
            >
              <span
                className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                  comingSoon ? 'bg-slate-300 text-slate-600' : accentClass
                }`}
              >
                <Icon className="w-5 h-5" />
              </span>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-black text-slate-900 leading-snug truncate">
                    {title}
                  </h3>
                  <span className="text-[11px] font-extrabold text-emerald-700 tabular-nums shrink-0 whitespace-nowrap">
                    {comingSoon ? 'ഉടൻ വരുന്നു' : duration}
                  </span>
                </div>
                <p className="text-xs font-semibold text-slate-600 leading-snug">
                  {subtitle}
                </p>
                {comingSoon && (
                  <p className="pt-0.5 text-[11px] font-black text-slate-500">
                    കമിങ് സൂൺ (Coming Soon)
                  </p>
                )}
              </div>
            </button>
          ))}
        </div>

        {onOpenClassicDuelModal && (
          <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-600">
              വാട്സാപ്പ് വഴി സുഹൃത്തിന് നേരിട്ട് ക്വിസ് ലിങ്ക് അയക്കണോ?
            </span>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onOpenClassicDuelModal();
              }}
              className="font-black text-emerald-700 hover:underline cursor-pointer whitespace-nowrap"
            >
              വാട്സാപ്പ് ചലഞ്ച് തുറക്കാം →
            </button>
          </div>
        )}
      </div>
    );
  }

  /* ==================== UNIFIED MAHALLU 3D OPEN-WORLD QUICK GAME (ALL VEHICLES + AL-BIRR GARDEN) ==================== */
  if (activeMode === 'kerala_city_fleet' || activeMode === 'albirr_garden') {
    const launchMissionId: CityWorldMissionId =
      activeMode === 'albirr_garden' ? 'garden' : selectedCityMissionId || 'car';
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setActiveMode('menu');
            }}
            className="min-h-[38px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-black inline-flex items-center gap-1 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>ക്വിക്ക് ഗെയിം ഹബ്ബ്</span>
          </button>
          <span className="text-xs font-black text-emerald-800">
            🗺️ {playerDistrict ? `${playerDistrict} മഹല്ല്` : 'മഹല്ല് & സിറ്റി'} (3D വേൾഡ്)
          </span>
        </div>
        <AnnouncementVehicleActivity
          quickModeMissionId={launchMissionId}
          quickPlayerCount={playerCount}
          quickConnectionMode={connectionMode}
          matchedRacePeers={connectionMode === 'online' ? activeMatchedPeers : []}
          playerDisplayName={playerDisplayName}
          onInspectPeer={onInspectPeer}
          onOpenChatPeer={onOpenChatPeer}
          onLaunchStoryMode={onLaunchStoryMode}
          onExitQuickMode={() => setActiveMode('menu')}
          onAwardXp={onAwardXp}
          onComplete={() =>
            onToast('🎉 മഹല്ല് 3D മിഷൻ വിജയിച്ചു! പുതിയ റിവാർഡുകൾ വാലറ്റിൽ ചേർത്തു!')
          }
        />
      </div>
    );
  }

  /* ==================== SHARED TOP BAR FOR ACTIVE INSTANT PLAY MODE ==================== */
  const renderModeHeader = (title: string, rightText: string, comboCount?: number) => (
    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            setActiveMode('menu');
          }}
          className="min-h-[38px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-black inline-flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span>ഹബ്ബ്</span>
        </button>
        <h3 className="text-sm sm:text-base font-black text-slate-900 truncate">{title}</h3>
      </div>

      <div className="flex items-center gap-2 text-xs font-black tabular-nums shrink-0">
        {typeof comboCount === 'number' && comboCount >= 2 && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-100 text-amber-900">
            <Flame className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <span>
              {comboCount} സ്ട്രീക്ക് · x{comboMultiplier(comboCount)}
            </span>
          </span>
        )}
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            openHeartRecovery();
          }}
          title="ഹൃദയം തിരിച്ചുപിടിക്കൽ (2 റിവിഷൻ ചോദ്യങ്ങൾ)"
          className={`px-2 py-1 rounded-lg text-[11px] font-black cursor-pointer ${
            lives <= 0
              ? 'bg-rose-600 hover:bg-rose-700 text-white animate-pulse'
              : 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200'
          }`}
        >
          {lives <= 0 ? '❤️‍🩹 തിരിച്ചുപിടിക്കാം' : `❤️ ${lives}/${maxLives}`}
        </button>
        <span className="text-emerald-800">{rightText}</span>
      </div>
    </div>
  );

  /* ==================== 1 & 2. QUICK BLITZ & SOLO/DUO/4-PLAYER ARENA ==================== */
  if (activeMode === 'quick_blitz' || activeMode === 'arena_multi') {
    const isArena = activeMode === 'arena_multi';
    const turnOwner = participants[connectionMode === 'offline' ? activeTurnIdx : 0];
    const currentQ = quizDeck[quizIdx];
    const sortedStandings = [...participants].sort((a, b) => b.score - a.score);

    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4 shadow-xs">
        {renderModeHeader(
          isArena
            ? `അരീന (${participants.length}P · ${connectionMode === 'online' ? 'Online' : 'Offline'})`
            : '5-മിനിറ്റ് ഇൻസ്റ്റന്റ് പ്ലേ',
          isArena
            ? `⏱️ ${formatMMSS(blitzElapsedSec)} · ചോദ്യം ${Math.min(quizIdx + 1, quizDeck.length)}/${quizDeck.length}`
            : `⏱️ ${formatMMSS(blitzElapsedSec)}`,
          turnOwner?.combo ?? 0
        )}

        {/* Live Participants Score Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {participants.map((p, idx) => {
            const isActiveTurn =
              !sessionDone &&
              ((connectionMode === 'offline' && idx === activeTurnIdx) ||
                (connectionMode === 'online' && idx === 0));
            return (
              <div
                key={p.id}
                className={`rounded-xl border px-3 py-2 flex items-center justify-between gap-2 text-xs ${
                  isActiveTurn
                    ? 'border-emerald-600 bg-emerald-50 font-black text-emerald-950'
                    : 'border-slate-200 bg-slate-50 font-bold text-slate-700'
                }`}
              >
                <span className="truncate">{p.name}</span>
                <span className="tabular-nums shrink-0">{p.score}</span>
              </div>
            );
          })}
        </div>

        {/* Offline Pass & Play Privacy Handoff Screen */}
        {!sessionDone && awaitingPassHandoff && turnOwner ? (
          <div className="rounded-2xl border-2 border-amber-400 bg-amber-50 p-6 text-center space-y-3">
            <Users className="w-9 h-9 text-emerald-800 mx-auto" />
            <h4 className="text-lg font-black text-slate-900">
              ഇനി {turnOwner.name}-ന്റെ ഊഴം!
            </h4>
            <p className="text-xs font-semibold text-slate-600">
              ഫോൺ {turnOwner.name}-ന് കൈമാറിയ ശേഷം താഴെ അമർത്താം.
            </p>
            <button
              type="button"
              onClick={() => {
                sound.playPop();
                setAwaitingPassHandoff(false);
              }}
              className="min-h-[44px] px-6 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-black inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4 shrink-0" />
              <span>ചോദ്യം തുറക്കാം</span>
            </button>
          </div>
        ) : !sessionDone && currentQ ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-500">
              <span className="truncate">{currentQ.lessonTitle}</span>
              <span className="tabular-nums shrink-0">
                ചോദ്യം {quizIdx + 1}/{quizDeck.length}
              </span>
            </div>

            <p className="text-sm sm:text-base font-black text-slate-900 leading-relaxed">
              {currentQ.question}
            </p>

            <div className="space-y-2">
              {currentQ.options.map((opt, idx) => {
                const answered = quizPicked !== null;
                const isCorrect = idx === currentQ.correctIdx;
                const isPicked = quizPicked === idx;
                let cls =
                  'border-slate-200 bg-white hover:border-emerald-400 text-slate-800';
                if (answered) {
                  if (isCorrect) {
                    cls = 'border-emerald-600 bg-emerald-50 text-emerald-950 font-black';
                  } else if (isPicked) {
                    cls = 'border-rose-400 bg-rose-50 text-rose-900';
                  } else {
                    cls = 'border-slate-200 bg-slate-50 text-slate-400';
                  }
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={answered}
                    onClick={() => handleBlitzOrArenaAnswer(idx)}
                    className={`w-full min-h-[46px] px-4 py-2.5 rounded-xl border text-left text-xs sm:text-sm font-bold transition-colors cursor-pointer disabled:cursor-default ${cls}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>

            {quizPicked !== null && (
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5 space-y-2.5">
                <p className="text-xs font-bold text-emerald-950 leading-relaxed">
                  {currentQ.explanation}
                </p>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={advanceBlitzOrArena}
                    className="min-h-[40px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>
                      {quizIdx + 1 >= quizDeck.length ? 'ഫലം കാണാം' : 'അടുത്ത ചോദ്യം'}
                    </span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          /* Podium & Summary */
          <div className="rounded-2xl bg-gradient-to-br from-emerald-950 to-teal-900 text-white p-5 space-y-4">
            <div className="flex items-center gap-3">
              <Trophy className="w-9 h-9 text-amber-300 shrink-0" />
              <div>
                <p className="text-xs font-bold text-amber-300">
                  മത്സരം പൂർത്തിയായി! · ⏱️ {formatMMSS(blitzElapsedSec)} · ⚡ സ്പീഡ് ബോണസ് +{Math.max(5, 25 - Math.floor(blitzElapsedSec / 25))} XP
                </p>
                <h4 className="text-lg font-black">
                  വിജയി: {sortedStandings[0]?.name} ({sortedStandings[0]?.score} പോയിന്റ്)
                </h4>
              </div>
            </div>

            <div className="space-y-1.5">
              {sortedStandings.map((p, rank) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/10 text-xs font-bold tabular-nums"
                >
                  <span>
                    #{rank + 1} · {p.name}
                  </span>
                  <span>
                    ശരി: {p.correct} · ഉയർന്ന സ്ട്രീക്ക്: {p.maxCombo} · {p.score} pts
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => launchMode(activeMode)}
                className="min-h-[42px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 shrink-0" />
                <span>വീണ്ടും കളിക്കാം</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveMode('menu')}
                className="min-h-[42px] px-4 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-black cursor-pointer"
              >
                മറ്റ് ഗെയിമുകൾ
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  /* ==================== 3. CRISIS MANAGEMENT (VIQAYA & CIVIC LEADERSHIP) ==================== */
  if (activeMode === 'crisis') {
    const scenario = CRISIS_SCENARIOS[crisisIdx];
    const selectedOpt = crisisPicked !== null ? scenario?.options[crisisPicked] : null;

    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4 shadow-xs">
        {renderModeHeader(
          'ദുരന്ത നിവാരണം (Crisis Management)',
          `സൗഹാർദ്ദ സ്കോർ: ${crisisHarmony}`,
          crisisCombo
        )}

        {!sessionDone && scenario ? (
          <div className="space-y-3">
            <div className="text-xs font-bold text-emerald-700 flex items-center justify-between">
              <span>{scenario.wingLabel}</span>
              <span className="tabular-nums">
                സാഹചര്യം {crisisIdx + 1}/{CRISIS_SCENARIOS.length}
              </span>
            </div>
            <h4 className="text-base font-black text-slate-900">{scenario.title}</h4>
            <p className="text-xs sm:text-sm font-semibold text-slate-700 leading-relaxed bg-slate-50 rounded-2xl p-3.5 border border-slate-200">
              {scenario.situation}
            </p>

            <div className="space-y-2">
              {scenario.options.map((opt, idx) => {
                const answered = crisisPicked !== null;
                let cls = 'border-slate-200 bg-white hover:border-emerald-400 text-slate-800';
                if (answered) {
                  if (opt.ideal) cls = 'border-emerald-600 bg-emerald-50 text-emerald-950 font-black';
                  else if (crisisPicked === idx) cls = 'border-amber-400 bg-amber-50 text-amber-950';
                  else cls = 'border-slate-200 bg-slate-50 text-slate-400';
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={answered}
                    onClick={() => {
                      sound.unlockAudio();
                      setCrisisPicked(idx);
                      if (opt.ideal) {
                        const nextC = crisisCombo + 1;
                        setCrisisCombo(nextC);
                        setCrisisMaxCombo((m) => Math.max(m, nextC));
                        setCrisisHarmony((h) => h + opt.harmonyDelta * comboMultiplier(nextC));
                        sound.playSuccess(Math.min(3, nextC));
                      } else {
                        setCrisisCombo(0);
                        setCrisisHarmony((h) => h + opt.harmonyDelta);
                        sound.playError();
                      }
                    }}
                    className={`w-full min-h-[46px] px-4 py-2.5 rounded-xl border text-left text-xs sm:text-sm font-bold transition-colors cursor-pointer disabled:cursor-default ${cls}`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {selectedOpt && (
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5 space-y-2.5">
                <p className="text-xs font-bold text-emerald-950 leading-relaxed">
                  {selectedOpt.feedback}
                </p>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      if (crisisIdx + 1 >= CRISIS_SCENARIOS.length) {
                        setSessionDone(true);
                        grantModeCompletionReward('crisis', 35, 10);
                      } else {
                        setCrisisIdx((i) => i + 1);
                        setCrisisPicked(null);
                      }
                    }}
                    className="min-h-[40px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>
                      {crisisIdx + 1 >= CRISIS_SCENARIOS.length ? 'ദൗത്യം പൂർത്തിയാക്കാം' : 'അടുത്ത സാഹചര്യം'}
                    </span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-2xl bg-gradient-to-br from-emerald-950 to-teal-900 text-white p-5 space-y-3">
            <div className="flex items-center gap-3">
              <HeartHandshake className="w-9 h-9 text-amber-300 shrink-0" />
              <div>
                <p className="text-xs font-bold text-amber-300">വിഖായ നേതൃത്വ ദൗത്യം വിജയകരം!</p>
                <h4 className="text-lg font-black tabular-nums">
                  സൗഹാർദ്ദ സ്കോർ: {crisisHarmony} · ഉയർന്ന സ്ട്രീക്ക്: {crisisMaxCombo}
                </h4>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => launchMode('crisis')}
                className="min-h-[42px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 shrink-0" />
                <span>വീണ്ടും കളിക്കാം</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveMode('menu')}
                className="min-h-[42px] px-4 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-black cursor-pointer"
              >
                ഹബ്ബിലേക്ക്
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  /* ==================== 4. HISTORICAL DETECTIVE ==================== */
  if (activeMode === 'detective') {
    const activeCase = DETECTIVE_CASES[detIdx];
    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4 shadow-xs">
        {renderModeHeader(
          'ചരിത്ര അന്വേഷകൻ (Historical Detective)',
          `സ്കോർ: ${detScore}`,
          detCombo
        )}

        {!sessionDone && activeCase ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500">
              <span className="text-emerald-800 font-black">{activeCase.caseTitle}</span>
              <span className="tabular-nums">
                കേസ് {detIdx + 1}/{DETECTIVE_CASES.length}
              </span>
            </div>

            {/* Progressive Clue Cards */}
            <div className="space-y-2">
              {activeCase.clues.slice(0, revealedClues).map((clue, i) => (
                <div
                  key={i}
                  className="rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-xs font-bold text-amber-950 leading-relaxed"
                >
                  {clue}
                </div>
              ))}
              {revealedClues < 3 && detPicked === null && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playPop();
                    setRevealedClues((c) => Math.min(3, c + 1));
                  }}
                  className="min-h-[38px] px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Search className="w-3.5 h-3.5 shrink-0" />
                  <span>അടുത്ത സൂചന തുറക്കാം ({revealedClues}/3)</span>
                </button>
              )}
            </div>

            <p className="text-sm sm:text-base font-black text-slate-900">{activeCase.question}</p>

            <div className="space-y-2">
              {activeCase.options.map((opt, idx) => {
                const answered = detPicked !== null;
                const isCorrect = idx === activeCase.correctIdx;
                let cls = 'border-slate-200 bg-white hover:border-emerald-400 text-slate-800';
                if (answered) {
                  if (isCorrect) cls = 'border-emerald-600 bg-emerald-50 text-emerald-950 font-black';
                  else if (detPicked === idx) cls = 'border-rose-400 bg-rose-50 text-rose-900';
                  else cls = 'border-slate-200 bg-slate-50 text-slate-400';
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={answered}
                    onClick={() => {
                      sound.unlockAudio();
                      setDetPicked(idx);
                      if (isCorrect) {
                        const clueBonus = revealedClues === 1 ? 30 : revealedClues === 2 ? 20 : 15;
                        const nextC = detCombo + 1;
                        setDetCombo(nextC);
                        setDetMaxCombo((m) => Math.max(m, nextC));
                        setDetScore((s) => s + clueBonus * comboMultiplier(nextC));
                        sound.playSuccess(Math.min(3, nextC));
                      } else {
                        setDetCombo(0);
                        sound.playError();
                      }
                    }}
                    className={`w-full min-h-[46px] px-4 py-2.5 rounded-xl border text-left text-xs sm:text-sm font-bold transition-colors cursor-pointer disabled:cursor-default ${cls}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>

            {detPicked !== null && (
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5 space-y-2.5">
                <p className="text-xs font-bold text-emerald-950 leading-relaxed">
                  {activeCase.explanation}
                </p>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      if (detIdx + 1 >= DETECTIVE_CASES.length) {
                        setSessionDone(true);
                        grantModeCompletionReward('detective', 35, 10);
                      } else {
                        setDetIdx((i) => i + 1);
                        setRevealedClues(1);
                        setDetPicked(null);
                      }
                    }}
                    className="min-h-[40px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>{detIdx + 1 >= DETECTIVE_CASES.length ? 'റിപ്പോർട്ട് കാണാം' : 'അടുത്ത കേസ്'}</span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-2xl bg-gradient-to-br from-slate-900 to-emerald-950 text-white p-5 space-y-3">
            <div className="flex items-center gap-3">
              <Search className="w-9 h-9 text-amber-300 shrink-0" />
              <div>
                <p className="text-xs font-bold text-amber-300">എല്ലാ ചരിത്ര കേസുകളും തെളിയിച്ചു!</p>
                <h4 className="text-lg font-black tabular-nums">
                  അന്വേഷണ സ്കോർ: {detScore} · ഉയർന്ന സ്ട്രീക്ക്: {detMaxCombo}
                </h4>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => launchMode('detective')}
                className="min-h-[42px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 shrink-0" />
                <span>വീണ്ടും കളിക്കാം</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveMode('menu')}
                className="min-h-[42px] px-4 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-black cursor-pointer"
              >
                ഹബ്ബിലേക്ക്
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  /* ==================== 5. UNIT BUILDER ==================== */
  if (activeMode === 'unit_builder') {
    const step = UNIT_BUILDER_STEPS[ubIdx];
    const pickedChoice = ubPicked !== null ? step?.choices[ubPicked] : null;
    const totalStrength = Math.min(100, Math.round((ubKnowledge + ubHarmony + ubService) / 3));

    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4 shadow-xs">
        {renderModeHeader('യൂണിറ്റ് ബിൽഡർ (Unit Builder)', `യൂണിറ്റ് വളർച്ച: ${totalStrength}%`)}

        {/* Three Peaceful Pillars Meter */}
        <div className="grid grid-cols-3 gap-2">
          {[
            { label: 'വിജ്ഞാനം', value: Math.min(100, ubKnowledge), bar: 'bg-emerald-600' },
            { label: 'സൗഹാർദ്ദം', value: Math.min(100, ubHarmony), bar: 'bg-teal-600' },
            { label: 'സേവനം', value: Math.min(100, ubService), bar: 'bg-amber-500' },
          ].map((m) => (
            <div key={m.label} className="rounded-xl border border-slate-200 bg-slate-50 p-2.5 space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-black text-slate-800 tabular-nums">
                <span>{m.label}</span>
                <span>{m.value}%</span>
              </div>
              <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                <div className={`h-full rounded-full transition-all ${m.bar}`} style={{ width: `${m.value}%` }} />
              </div>
            </div>
          ))}
        </div>

        {!sessionDone && step ? (
          <div className="space-y-3">
            <p className="text-xs font-bold text-emerald-700">{step.monthLabel}</p>
            <h4 className="text-sm sm:text-base font-black text-slate-900">{step.prompt}</h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {step.choices.map((ch, idx) => {
                const isPicked = ubPicked === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={ubPicked !== null}
                    onClick={() => {
                      sound.unlockAudio();
                      sound.playSuccess(2);
                      setUbPicked(idx);
                      setUbKnowledge((v) => Math.min(100, v + ch.knowledgeDelta));
                      setUbHarmony((v) => Math.min(100, v + ch.harmonyDelta));
                      setUbService((v) => Math.min(100, v + ch.serviceDelta));
                    }}
                    className={`rounded-2xl border p-4 text-left space-y-1.5 transition-colors cursor-pointer disabled:cursor-default ${
                      isPicked
                        ? 'border-emerald-600 bg-emerald-50 ring-2 ring-emerald-500/20'
                        : ubPicked !== null
                        ? 'border-slate-200 bg-slate-50 opacity-55'
                        : 'border-slate-200 bg-white hover:border-emerald-400'
                    }`}
                  >
                    <p className="text-sm font-black text-slate-900">{ch.title}</p>
                    <p className="text-xs font-semibold text-slate-600 leading-snug">{ch.desc}</p>
                    <p className="text-[11px] font-extrabold text-emerald-700 pt-1 tabular-nums">
                      +{ch.knowledgeDelta} വിജ്ഞാനം · +{ch.harmonyDelta} സൗഹാർദ്ദം · +{ch.serviceDelta} സേവനം
                    </p>
                  </button>
                );
              })}
            </div>

            {pickedChoice && (
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5 flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-emerald-950">{pickedChoice.resultNote}</p>
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    if (ubIdx + 1 >= UNIT_BUILDER_STEPS.length) {
                      setSessionDone(true);
                      grantModeCompletionReward('unit_builder', 35, 10);
                    } else {
                      setUbIdx((i) => i + 1);
                      setUbPicked(null);
                    }
                  }}
                  className="min-h-[40px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <span>{ubIdx + 1 >= UNIT_BUILDER_STEPS.length ? 'യൂണിറ്റ് പൂർത്തിയാക്കാം' : 'അടുത്ത ഘട്ടം'}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-2xl bg-gradient-to-br from-emerald-950 to-teal-900 text-white p-5 space-y-3">
            <div className="flex items-center gap-3">
              <Building2 className="w-9 h-9 text-amber-300 shrink-0" />
              <div>
                <p className="text-xs font-bold text-amber-300">മാതൃകാ SKSSF യൂണിറ്റ് തയ്യാർ!</p>
                <h4 className="text-lg font-black tabular-nums">
                  മൊത്തം യൂണിറ്റ് മികവ്: {totalStrength}%
                </h4>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => launchMode('unit_builder')}
                className="min-h-[42px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 shrink-0" />
                <span>വീണ്ടും നിർമ്മിക്കാം</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveMode('menu')}
                className="min-h-[42px] px-4 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-black cursor-pointer"
              >
                ഹബ്ബിലേക്ക്
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  /* ==================== 6. 14-DISTRICT KERALA TREASURE HUNT RALLY ==================== */
  if (activeMode === 'kerala_rally') {
    const stop = KERALA_14_DISTRICT_RALLY[rallyIdx];
    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4 shadow-xs">
        {renderModeHeader(
          '14 ജില്ലാ കേരള വിജ്ഞാന റാലി',
          `⏱️ ${formatMMSS(rallyElapsedSec)} · ${rallyScore} pts`,
          rallyCombo
        )}

        {/* 14-District Visual Checkpoint Map Strip */}
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3 space-y-2">
          <div className="flex items-center justify-between text-[11px] font-black text-emerald-900 tabular-nums">
            <span>കാസർകോട് → തിരുവനന്തപുരം</span>
            <span>ജില്ല {Math.min(rallyIdx + 1, 14)}/14</span>
          </div>
          <div className="grid grid-cols-7 gap-1">
            {KERALA_14_DISTRICT_RALLY.map((d, idx) => {
              const cleared = idx < rallyIdx || sessionDone;
              const current = idx === rallyIdx && !sessionDone;
              return (
                <div
                  key={d.order}
                  title={`${d.order}. ${d.districtMl}`}
                  className={`px-1 py-1 rounded-lg text-center text-[9.5px] font-black truncate transition-colors ${
                    current
                      ? 'bg-amber-400 text-slate-950 ring-2 ring-emerald-700'
                      : cleared
                      ? 'bg-emerald-700 text-white'
                      : 'bg-white text-slate-500 border border-slate-200'
                  }`}
                >
                  {d.districtMl}
                </div>
              );
            })}
          </div>
        </div>

        {!sessionDone && stop ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-emerald-800">
              <span>
                ജില്ല #{stop.order}: {stop.districtMl} · {stop.clueTitle}
              </span>
            </div>
            <p className="text-sm sm:text-base font-black text-slate-900 leading-relaxed">
              {stop.question}
            </p>

            <div className="space-y-2">
              {stop.options.map((opt, idx) => {
                const answered = rallyPicked !== null;
                const isCorrect = idx === stop.correctIdx;
                let cls = 'border-slate-200 bg-white hover:border-emerald-400 text-slate-800';
                if (answered) {
                  if (isCorrect) cls = 'border-emerald-600 bg-emerald-50 text-emerald-950 font-black';
                  else if (rallyPicked === idx) cls = 'border-rose-400 bg-rose-50 text-rose-900';
                  else cls = 'border-slate-200 bg-slate-50 text-slate-400';
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={answered}
                    onClick={() => {
                      sound.unlockAudio();
                      setRallyPicked(idx);
                      if (isCorrect) {
                        const nextC = rallyCombo + 1;
                        setRallyCombo(nextC);
                        setRallyMaxCombo((m) => Math.max(m, nextC));
                        setRallyScore((s) => s + 15 * comboMultiplier(nextC));
                        sound.playSuccess(Math.min(3, nextC));
                      } else {
                        setRallyCombo(0);
                        sound.playError();
                      }
                    }}
                    className={`w-full min-h-[46px] px-4 py-2.5 rounded-xl border text-left text-xs sm:text-sm font-bold transition-colors cursor-pointer disabled:cursor-default ${cls}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>

            {rallyPicked !== null && (
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5 space-y-2.5">
                <p className="text-xs font-bold text-emerald-950 leading-relaxed">{stop.fact}</p>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      if (rallyIdx + 1 >= KERALA_14_DISTRICT_RALLY.length) {
                        setSessionDone(true);
                        const speedBonusXp = Math.max(5, 25 - Math.floor(rallyElapsedSec / 25));
                        grantModeCompletionReward('kerala_rally', 45 + speedBonusXp, 15);
                      } else {
                        setRallyIdx((i) => i + 1);
                        setRallyPicked(null);
                      }
                    }}
                    className="min-h-[40px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>
                      {rallyIdx + 1 >= KERALA_14_DISTRICT_RALLY.length
                        ? 'റാലി സമാപനം കാണാം'
                        : `അടുത്ത ജില്ല: ${KERALA_14_DISTRICT_RALLY[rallyIdx + 1].districtMl}`}
                    </span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-2xl bg-gradient-to-br from-emerald-950 to-teal-900 text-white p-5 space-y-3">
            <div className="flex items-center gap-3">
              <MapPin className="w-9 h-9 text-amber-300 shrink-0" />
              <div>
                <p className="text-xs font-bold text-amber-300">
                  14 ജില്ലാ കേരള വിജ്ഞാന റാലി സമ്പൂർണ്ണം! · ⏱️ {formatMMSS(rallyElapsedSec)}
                </p>
                <h4 className="text-lg font-black tabular-nums">
                  ആകെ സ്കോർ: {rallyScore} · ഉയർന്ന സ്ട്രീക്ക്: {rallyMaxCombo}
                </h4>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => launchMode('kerala_rally')}
                className="min-h-[42px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 shrink-0" />
                <span>വീണ്ടും റാലി തുടങ്ങാം</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveMode('menu')}
                className="min-h-[42px] px-4 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-black cursor-pointer"
              >
                ഹബ്ബിലേക്ക്
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  /* ==================== 7. TEAM RELAY (4-LAP BATON PASSING) ==================== */
  const activeLap = TEAM_RELAY_LAPS[relayLapIdx];
  const activeRunner = participants[relayLapIdx % Math.max(1, participants.length)];

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4 shadow-xs">
      {renderModeHeader(
        `ടീം റിലേ (${connectionMode === 'online' ? 'Online' : 'Offline Pass & Play'})`,
        `കൂട്ടായ്മ സ്കോർ: ${relayScore}`,
        relayCombo
      )}

      {/* 4-Lap Baton Progress Bar */}
      <div className="grid grid-cols-4 gap-1.5">
        {TEAM_RELAY_LAPS.map((lap, idx) => {
          const done = idx < relayLapIdx || sessionDone;
          const active = idx === relayLapIdx && !sessionDone;
          return (
            <div
              key={lap.lapNumber}
              className={`rounded-xl px-2 py-2 text-center text-[11px] font-black transition-colors ${
                active
                  ? 'bg-amber-400 text-slate-950'
                  : done
                  ? 'bg-emerald-700 text-white'
                  : 'bg-slate-100 text-slate-500'
              }`}
            >
              ലാപ് {lap.lapNumber}
            </div>
          );
        })}
      </div>

      {!sessionDone && awaitingPassHandoff && activeRunner ? (
        <div className="rounded-2xl border-2 border-amber-400 bg-amber-50 p-6 text-center space-y-3">
          <Sparkles className="w-9 h-9 text-emerald-800 mx-auto" />
          <h4 className="text-lg font-black text-slate-900">
            വിജ്ഞാന ദീപം കൈമാറുന്നു → {activeRunner.name}
          </h4>
          <p className="text-xs font-semibold text-slate-600">
            ലാപ് {activeLap?.lapNumber} പൂർത്തിയാക്കാൻ ഫോൺ {activeRunner.name}-ന് നൽകാം.
          </p>
          <button
            type="button"
            onClick={() => {
              sound.playPop();
              setAwaitingPassHandoff(false);
            }}
            className="min-h-[44px] px-6 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-black inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Play className="w-4 h-4 shrink-0" />
            <span>ലാപ് {activeLap?.lapNumber} തുടങ്ങാം</span>
          </button>
        </div>
      ) : !sessionDone && activeLap ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs font-bold text-emerald-800">
            <span>{activeLap.lapTitle}</span>
            <span>റണ്ണർ: {activeRunner?.name || playerDisplayName}</span>
          </div>

          <p className="text-sm sm:text-base font-black text-slate-900 leading-relaxed">
            {activeLap.question}
          </p>

          <div className="space-y-2">
            {activeLap.options.map((opt, idx) => {
              const answered = relayPicked !== null;
              const isCorrect = idx === activeLap.correctIdx;
              let cls = 'border-slate-200 bg-white hover:border-emerald-400 text-slate-800';
              if (answered) {
                if (isCorrect) cls = 'border-emerald-600 bg-emerald-50 text-emerald-950 font-black';
                else if (relayPicked === idx) cls = 'border-rose-400 bg-rose-50 text-rose-900';
                else cls = 'border-slate-200 bg-slate-50 text-slate-400';
              }
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={answered}
                  onClick={() => {
                    sound.unlockAudio();
                    setRelayPicked(idx);
                    if (isCorrect) {
                      const nextC = relayCombo + 1;
                      setRelayCombo(nextC);
                      setRelayScore((s) => s + 25 * comboMultiplier(nextC));
                      sound.playSuccess(Math.min(3, nextC));
                    } else {
                      setRelayCombo(0);
                      sound.playError();
                    }
                  }}
                  className={`w-full min-h-[46px] px-4 py-2.5 rounded-xl border text-left text-xs sm:text-sm font-bold transition-colors cursor-pointer disabled:cursor-default ${cls}`}
                >
                  {opt}
                </button>
              );
            })}
          </div>

          {relayPicked !== null && (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5 space-y-2.5">
              <p className="text-xs font-bold text-emerald-950 leading-relaxed">{activeLap.fact}</p>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    if (relayLapIdx + 1 >= TEAM_RELAY_LAPS.length) {
                      setSessionDone(true);
                      grantModeCompletionReward('team_relay', 40, 12);
                    } else {
                      setRelayLapIdx((i) => i + 1);
                      setRelayPicked(null);
                      if (connectionMode === 'offline' && participants.length > 1) {
                        setAwaitingPassHandoff(true);
                      }
                    }
                  }}
                  className="min-h-[40px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>
                    {relayLapIdx + 1 >= TEAM_RELAY_LAPS.length
                      ? 'റിലേ ഫലം കാണാം'
                      : 'അടുത്ത ലാപ്പിലേക്ക് കൈമാറാം'}
                  </span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-2xl bg-gradient-to-br from-emerald-950 to-teal-900 text-white p-5 space-y-3">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-9 h-9 text-amber-300 shrink-0" />
            <div>
              <p className="text-xs font-bold text-amber-300">ടീം റിലേ വിജയകരമായി പൂർത്തിയാക്കി!</p>
              <h4 className="text-lg font-black tabular-nums">
                കൂട്ടായ്മ സ്കോർ: {relayScore} · കൂട്ടായ വിജയം!
              </h4>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => launchMode('team_relay')}
              className="min-h-[42px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
              <span>വീണ്ടും കളിക്കാം</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveMode('menu')}
              className="min-h-[42px] px-4 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-black cursor-pointer"
            >
              ഹബ്ബിലേക്ക്
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
