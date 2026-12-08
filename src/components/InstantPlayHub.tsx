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
  Sprout,
  Trophy,
  Users,
  Wifi,
  WifiOff,
  Zap,
} from 'lucide-react';
import { AlbirrGardenWateringGame } from './AlbirrGardenWateringGame';
import { KeralaCityVehicleFleet3D } from './KeralaCityVehicleFleet3D';
import type { KeralaCityVehicleId } from '../utils/featureUnlockStore';
import { LESSON_QUIZZES } from '../data/lessonQuizzes';
import {
  CRISIS_SCENARIOS,
  DETECTIVE_CASES,
  KERALA_14_DISTRICT_RALLY,
  TEAM_RELAY_LAPS,
  UNIT_BUILDER_STEPS,
} from '../data/instantPlayData';
import { getCommunityPeerPool } from '../utils/communityPeersEngine';
import { useEcosystem } from '../utils/ecosystemStore';
import { ALL_LESSONS } from '../utils/lessonTracker';
import { sound } from '../utils/sound';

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
  completedLessonIds: string[];
  playerDisplayName: string;
  initialMode?: InstantPlayModeId;
  initialVehicleId?: KeralaCityVehicleId;
  onClearInitialMode?: () => void;
  onLaunchStoryMode: () => void;
  onOpenClassicDuelModal?: () => void;
  onAwardXp: (amount: number, actionId: string) => void;
  onToast: (msg: string) => void;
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
  const items: BlitzQuizItem[] = Object.values(LESSON_QUIZZES).map((q) => ({
    id: q.lessonId,
    question: q.question,
    options: q.options,
    correctIdx: q.correctIdx,
    explanation: q.explanation,
    lessonTitle: titleById.get(q.lessonId) || 'SKSSF വിജ്ഞാന പാഠം',
  }));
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
  completedLessonIds,
  playerDisplayName,
  initialMode,
  initialVehicleId,
  onClearInitialMode,
  onLaunchStoryMode,
  onOpenClassicDuelModal,
  onAwardXp,
  onToast,
}) => {
  const { state: ecoState, transactCurrency } = useEcosystem();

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
  const [selectedCityVehicleId, setSelectedCityVehicleId] = useState<KeralaCityVehicleId | undefined>(
    initialVehicleId
  );

  useEffect(() => {
    if (initialMode) {
      setActiveMode(initialMode);
      if (initialVehicleId) setSelectedCityVehicleId(initialVehicleId);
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
  const [blitzSecondsLeft, setBlitzSecondsLeft] = useState(300);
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
  const [rallySecondsLeft, setRallySecondsLeft] = useState(300);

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
      setBlitzSecondsLeft(300);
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
      setBlitzSecondsLeft(300);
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
      setRallySecondsLeft(300);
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

  // 5-Minute Countdown Timer for Quick Blitz & 14-District Rally
  useEffect(() => {
    if (sessionDone) return;
    if (activeMode !== 'quick_blitz' && activeMode !== 'kerala_rally') return;
    const iv = window.setInterval(() => {
      if (activeMode === 'quick_blitz') {
        setBlitzSecondsLeft((prev) => {
          if (prev <= 1) {
            setSessionDone(true);
            grantModeCompletionReward('quick_blitz', 30, 10);
            return 0;
          }
          return prev - 1;
        });
      } else {
        setRallySecondsLeft((prev) => {
          if (prev <= 1) {
            setSessionDone(true);
            grantModeCompletionReward('kerala_rally', 35, 12);
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);
    return () => window.clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
      grantModeCompletionReward(
        activeMode === 'arena_multi' ? 'arena_multi' : 'quick_blitz',
        activeMode === 'arena_multi' ? 35 : 30,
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

  /* ==================== MENU VIEW: 5-MINUTE INSTANT PLAY LAUNCHER HUB ==================== */
  if (activeMode === 'menu') {
    const MODE_CARDS: {
      id: InstantPlayModeId | 'story';
      title: string;
      subtitle: string;
      duration: string;
      accentClass: string;
      Icon: React.FC<{ className?: string }>;
      onOpen: () => void;
      comingSoon?: boolean;
    }[] = [
      {
        id: 'kerala_city_fleet',
        title: '🛵 കേരള സിറ്റി സേവന യാത്ര (3D വാഹന ഗെയിം)',
        subtitle:
          'പഠനത്തിനിടയിൽ സൈക്കിൾ, സ്കൂട്ടർ, ആംബുലൻസ്, ഫയർഫോഴ്സ്, JCB, ഹെലികോപ്റ്റർ എന്നിവ ഓടിച്ച് സേവന മിഷനുകൾ പൂർത്തിയാക്കി അധിക XP-യും നാണയങ്ങളും നേടാം!',
        duration: '3D മിനി ഗെയിം',
        accentClass: 'bg-amber-400 text-slate-950',
        Icon: Compass,
        onOpen: () => {
          setSelectedCityVehicleId(undefined);
          launchMode('kerala_city_fleet');
        },
      },
      {
        id: 'albirr_garden',
        title: '🌿 അൽബിർ പൂന്തോട്ടം നനയ്ക്കൽ (3D Walk + 2D)',
        subtitle: 'മദ്രസ പൂന്തോട്ടത്തിൽ നടന്ന് 8 ചെടികളും നനയ്ക്കാം · പകൽ/രാത്രി & ഗേറ്റ് മിഷൻ',
        duration: 'പുതിയ മിഷൻ',
        accentClass: 'bg-emerald-600 text-amber-200',
        Icon: Sprout,
        onOpen: () => launchMode('albirr_garden'),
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
      {
        id: 'quick_blitz',
        title: '5-മിനിറ്റ് ക്വിക്ക് ബ്ലിറ്റ്‌സ്',
        subtitle: 'അതിവേഗ വിജ്ഞാന ചോദ്യങ്ങളും കോംബോ സ്ട്രീക്കും (x4 വരെ)',
        duration: '05:00',
        accentClass: 'bg-amber-400 text-slate-950',
        Icon: Zap,
        onOpen: () => launchMode('quick_blitz'),
      },
      {
        id: 'arena_multi',
        title: 'സോളോ / ഡ്യുവോ / 4-പ്ലെയർ അരീന',
        subtitle:
          connectionMode === 'offline'
            ? 'ഒരേ ഫോണിൽ 2 അല്ലെങ്കിൽ 4 കൂട്ടുകാർക്ക് Pass & Play'
            : 'Online പഠന കൂട്ടായ്മ അംഗങ്ങൾക്കൊപ്പം വേഗതാ അരീന',
        duration: `${playerCount === 1 ? '2P / 4P' : `${playerCount}P`}`,
        accentClass: 'bg-teal-700 text-white',
        Icon: Trophy,
        onOpen: () => launchMode('arena_multi'),
      },
      {
        id: 'crisis',
        title: 'ദുരന്ത നിവാരണം (Crisis Management)',
        subtitle: 'വിഖായ & സാമൂഹിക സേവന പ്രതിസന്ധികളിൽ വിവേകപൂർണ്ണ തീരുമാനങ്ങൾ',
        duration: '5 ഘട്ടങ്ങൾ',
        accentClass: 'bg-emerald-800 text-amber-200',
        Icon: HeartHandshake,
        onOpen: () => launchMode('crisis'),
      },
      {
        id: 'detective',
        title: 'ചരിത്ര അന്വേഷകൻ (Historical Detective)',
        subtitle: 'സൂചനകളിൽ നിന്ന് സമസ്ത-SKSSF ചരിത്ര സത്യങ്ങൾ കണ്ടെത്താം',
        duration: '5 കേസുകൾ',
        accentClass: 'bg-slate-800 text-amber-300',
        Icon: Search,
        onOpen: () => launchMode('detective'),
      },
      {
        id: 'unit_builder',
        title: 'യൂണിറ്റ് ബിൽഡർ (Unit Builder)',
        subtitle: 'വിജ്ഞാനവും സൗഹാർദ്ദവും സേവനവും വളർത്തി മാതൃകാ യൂണിറ്റ് നിർമ്മിക്കാം',
        duration: '5 പദ്ധതികൾ',
        accentClass: 'bg-emerald-600 text-white',
        Icon: Building2,
        onOpen: () => launchMode('unit_builder'),
      },
      {
        id: 'kerala_rally',
        title: '14 ജില്ലാ കേരള വിജ്ഞാന റാലി',
        subtitle: 'കാസർകോട് മുതൽ തിരുവനന്തപുരം വരെ 14 ജില്ലകളിലൂടെ വിജ്ഞാന യാത്ര',
        duration: '14 ജില്ലകൾ',
        accentClass: 'bg-amber-500 text-slate-950',
        Icon: MapPin,
        onOpen: () => launchMode('kerala_rally'),
      },
      {
        id: 'team_relay',
        title: 'ടീം റിലേ (Team Relay)',
        subtitle: '4 ലാപ്പുകളിൽ വിജ്ഞാന ദീപം കൈമാറി കൂട്ടായ്മ വിജയം നേടാം',
        duration: '4 ലാപ്പുകൾ',
        accentClass: 'bg-teal-800 text-amber-200',
        Icon: Compass,
        onOpen: () => launchMode('team_relay'),
      },
    ];

    return (
      <div className="space-y-4">
        {/* Clean Launcher Hero & Online / Offline Pass & Play Controls */}
        <div className="rounded-3xl bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-900 text-white p-4 sm:p-5 border-2 border-amber-400/70 space-y-3.5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 space-y-0.5">
              <p className="text-xs font-bold text-amber-300">
                5-മിനിറ്റ് ഇൻസ്റ്റന്റ് പ്ലേ · സമാധാനപരവും വിജ്ഞാനപ്രദവുമായ ഗെയിമുകൾ
              </p>
              <h2 className="text-lg sm:text-xl font-black leading-tight">
                ഇൻസ്റ്റന്റ് പ്ലേ ലോഞ്ചർ ഹബ്ബ്
              </h2>
            </div>
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-100 tabular-nums">
              <span>{connectionMode === 'online' ? 'Online' : 'Offline · Pass & Play'}</span>
              <span aria-hidden="true">·</span>
              <span>{playerCount} Players</span>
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

        {/* Playable Modes Grid — every active card is fully wired; future options render dimmed as Coming Soon */}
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

  /* ==================== PHASE 4: KERALA CITY 3D VEHICLE FLEET (8 VEHICLES) ==================== */
  if (activeMode === 'kerala_city_fleet') {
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
            <span>ഇൻസ്റ്റന്റ് പ്ലേ ഹബ്ബ്</span>
          </button>
          <span className="text-xs font-black text-emerald-800">
            🛵 കേരള സിറ്റി സേവന യാത്ര (3D)
          </span>
        </div>
        <KeralaCityVehicleFleet3D
          embedded
          initialVehicleId={selectedCityVehicleId}
          completedLessonsCount={completedCount}
          onAwardXp={onAwardXp}
          onMissionComplete={() =>
            onToast('🎉 കേരള സിറ്റി 3D വാഹന ദൗത്യം വിജയിച്ചു! പുതിയ റിവാർഡുകൾ വാലറ്റിൽ ചേർത്തു!')
          }
          onClose={() => setActiveMode('menu')}
        />
      </div>
    );
  }

  /* ==================== ALBIRR GARDEN WATERING MISSION (3D WALK + 2D) ==================== */
  if (activeMode === 'albirr_garden') {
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
            <span>ഇൻസ്റ്റന്റ് പ്ലേ ഹബ്ബ്</span>
          </button>
          <span className="text-xs font-black text-emerald-800">
            🌿 അൽബിർ പൂന്തോട്ടം നനയ്ക്കൽ · 3D / 2D
          </span>
        </div>
        <AlbirrGardenWateringGame
          embedded
          onAwardXp={onAwardXp}
          onOpenKeralaCityDrive={(vehId) => {
            setSelectedCityVehicleId(vehId || 'cycle');
            setActiveMode('kerala_city_fleet');
          }}
          onComplete={() => onToast('🌿 അൽബിർ പൂന്തോട്ടം നനയ്ക്കൽ വിജയം! +60 XP · +35 Silver · +1 Gold')}
          onClose={() => setActiveMode('menu')}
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
            : '5-മിനിറ്റ് ക്വിക്ക് ബ്ലിറ്റ്‌സ്',
          isArena
            ? `ചോദ്യം ${Math.min(quizIdx + 1, quizDeck.length)}/${quizDeck.length}`
            : formatMMSS(blitzSecondsLeft),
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
                <p className="text-xs font-bold text-amber-300">മത്സരം പൂർത്തിയായി!</p>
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
          `${formatMMSS(rallySecondsLeft)} · ${rallyScore} pts`,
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
                        grantModeCompletionReward('kerala_rally', 45, 15);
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
                <p className="text-xs font-bold text-amber-300">14 ജില്ലാ കേരള വിജ്ഞാന റാലി സമ്പൂർണ്ണം!</p>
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
