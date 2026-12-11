import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  Award,
  Ban,
  Check,
  Copy,
  Flame,
  Send,
  Share2,
  Trophy,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { LESSON_QUIZZES } from '../../education/quizzes/lessonQuizzes';
import {
  createSignedDuelLink,
  SignedDuelChallenge,
  verifySignedDuelPayload,
} from '../../storage/backup-skbkp/ecosystemCrypto';
import { ANTI_INFLATION_CAPS, useEcosystem } from '../../storage/ecosystemStore';
import { containsAbusiveLanguage, sanitizeFinalPlayerText } from '../../utils/sanitize';
import { copyTextToClipboard, getWhatsAppShareHref } from '../../utils/shareLink';
import { sound } from '../../audio/ui-sfx/sound';
import { ProfileAvatarBadge } from '../../utils/profileAvatar';
import {
  type CommunityPeerProfile,
  enqueueOutgoingSocialRequest,
  getSessionCommunityPeers,
  loadPlayerBattleStats,
  type PlayerBattleStats,
  recordBattleOutcome,
  setPlayerJoinedClan,
  UNIT_CLANS,
  type UnitClanId,
} from '../../utils/communityPeersEngine';

interface MultiplayerDuelModalProps {
  isOpen: boolean;
  onClose: () => void;
  incomingDuelCode?: string | null;
  onClearIncomingDuel?: () => void;
  initialOpponentPeer?: CommunityPeerProfile | null;
  onClearInitialOpponent?: () => void;
}

const ALL_QUIZ_KEYS = Object.keys(LESSON_QUIZZES);

function pickFiveQuestionIds(seed?: string[]): string[] {
  if (seed && seed.length === 5 && seed.every((k) => Boolean(LESSON_QUIZZES[k]))) {
    return seed;
  }
  const pool = [...ALL_QUIZ_KEYS];
  const chosen: string[] = [];
  for (let i = 0; i < 5 && pool.length > 0; i++) {
    const idx = Math.floor(Math.random() * pool.length);
    chosen.push(pool.splice(idx, 1)[0]);
  }
  return chosen;
}

/** Realistic 60%..85% accuracy roll for paced rival / squad teammates */
function rollPeerAnswerCorrect(accuracyPct: number): boolean {
  const clamped = Math.max(60, Math.min(85, accuracyPct)) / 100;
  return Math.random() < clamped;
}

export const MultiplayerDuelModal: React.FC<MultiplayerDuelModalProps> = ({
  isOpen,
  onClose,
  incomingDuelCode,
  onClearIncomingDuel,
  initialOpponentPeer,
  onClearInitialOpponent,
}) => {
  const {
    state,
    markHubVisited,
    recordMultiplayerDuelReward,
    consumeDuelChallengeQuota,
    blockAndRemoveUser,
    triggerMysteryPackNow,
  } = useEcosystem();

  const [mode, setMode] = useState<'arena_1v1' | 'squad_4v4' | 'unit_clans' | 'pass_whatsapp'>(
    'arena_1v1'
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [battleStats, setBattleStats] = useState<PlayerBattleStats>(() => loadPlayerBattleStats());

  const sessionPeers = useMemo(() => (isOpen ? getSessionCommunityPeers() : []), [isOpen]);

  // ==================== 1v1 ARENA STATE ====================
  const [selectedOpponent, setSelectedOpponent] = useState<CommunityPeerProfile | null>(null);
  const [arena1v1Phase, setArena1v1Phase] = useState<'pick' | 'playing' | 'result'>('pick');
  const [arena1v1Questions, setArena1v1Questions] = useState<string[]>(() => pickFiveQuestionIds());
  const [arena1v1Idx, setArena1v1Idx] = useState(0);
  const [arena1v1MyScore, setArena1v1MyScore] = useState(0);
  const [arena1v1OppScore, setArena1v1OppScore] = useState(0);
  const [arena1v1Combo, setArena1v1Combo] = useState(0);
  const [arena1v1QStartTs, setArena1v1QStartTs] = useState(Date.now());
  const [arena1v1SpeedBonusTotal, setArena1v1SpeedBonusTotal] = useState(0);
  const [arena1v1AsyncSent, setArena1v1AsyncSent] = useState(false);

  // ==================== 4v4 SQUAD STATE ====================
  const [squadPhase, setSquadPhase] = useState<'lobby' | 'playing' | 'result'>('lobby');
  const [mySquadAllies, setMySquadAllies] = useState<CommunityPeerProfile[]>([]);
  const [rivalSquad, setRivalSquad] = useState<CommunityPeerProfile[]>([]);
  const [squadQuestions, setSquadQuestions] = useState<string[]>(() => pickFiveQuestionIds());
  const [squadIdx, setSquadIdx] = useState(0);
  const [mySquadScore, setMySquadScore] = useState(0);
  const [rivalSquadScore, setRivalSquadScore] = useState(0);
  const [squadCombo, setSquadCombo] = useState(0);
  const [squadMyCorrect, setSquadMyCorrect] = useState(0);
  const [squadRoundLog, setSquadRoundLog] = useState<string | null>(null);

  // ==================== PASS & PLAY + WHATSAPP DUEL STATE ====================
  const [classicSub, setClassicSub] = useState<'pass_play' | 'whatsapp'>('pass_play');
  const [ppRewardNotice, setPpRewardNotice] = useState<string | null>(null);
  const [p1Name, setP1Name] = useState(state.identity.displayName || 'കളിക്കാരൻ 1');
  const [p2Name, setP2Name] = useState('കളിക്കാരൻ 2');
  const [ppPhase, setPpPhase] = useState<'setup' | 'p1' | 'handoff' | 'p2' | 'result'>('setup');
  const [ppQuestions, setPpQuestions] = useState<string[]>(() => pickFiveQuestionIds());
  const [ppIdx, setPpIdx] = useState(0);
  const [p1Score, setP1Score] = useState(0);
  const [p2Score, setP2Score] = useState(0);

  const [duelPhase, setDuelPhase] = useState<'menu' | 'playing' | 'done'>('menu');
  const [duelQuestions, setDuelQuestions] = useState<string[]>(() => pickFiveQuestionIds());
  const [duelIdx, setDuelIdx] = useState(0);
  const [duelScore, setDuelScore] = useState(0);
  const [duelStartTs, setDuelStartTs] = useState<number>(Date.now());
  const [duelElapsedSec, setDuelElapsedSec] = useState<number>(0);
  const [incomingDuel, setIncomingDuel] = useState<SignedDuelChallenge | null>(null);
  const [pasteDuelInput, setPasteDuelInput] = useState('');
  const [generatedDuel, setGeneratedDuel] = useState<{ code: string; url: string; qr?: string } | null>(
    null
  );
  const [copiedDuel, setCopiedDuel] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setBattleStats(loadPlayerBattleStats());
    const visit = markHubVisited('multiplayer');
    if (visit.rewardText) setNotice(`🎉 സന്ദർശന സമ്മാനം: ${visit.rewardText}`);
  }, [isOpen, markHubVisited]);

  // Auto-select opponent if launched from Handshake Hub
  useEffect(() => {
    if (isOpen && initialOpponentPeer) {
      setMode('arena_1v1');
      setSelectedOpponent(initialOpponentPeer);
      setArena1v1Phase('pick');
      onClearInitialOpponent?.();
    } else if (isOpen && !selectedOpponent && sessionPeers.length > 0) {
      setSelectedOpponent(sessionPeers[0]);
    }
  }, [isOpen, initialOpponentPeer, onClearInitialOpponent, selectedOpponent, sessionPeers]);

  // Handle incoming WhatsApp SKDUEL1: deep link
  useEffect(() => {
    if (isOpen && incomingDuelCode) {
      const check = verifySignedDuelPayload(incomingDuelCode);
      if (check.valid && check.duel) {
        if (state.social.blockedUserIds.includes(check.duel.challengerId)) {
          setNotice('🚫 ബ്ലോക്ക് ചെയ്ത ഉപയോക്താവിൽ നിന്നുള്ള ഡ്യുവൽ ചലഞ്ച് തടഞ്ഞു.');
          onClearIncomingDuel?.();
          return;
        }
        setMode('pass_whatsapp');
        setClassicSub('whatsapp');
        setIncomingDuel(check.duel);
        setDuelQuestions(pickFiveQuestionIds(check.duel.questionIds));
        setDuelIdx(0);
        setDuelScore(0);
        setDuelStartTs(Date.now());
        setDuelPhase('playing');
        onClearIncomingDuel?.();
      }
    }
  }, [isOpen, incomingDuelCode, onClearIncomingDuel, state.social.blockedUserIds]);

  const active1v1Quiz = useMemo(
    () => LESSON_QUIZZES[arena1v1Questions[arena1v1Idx]],
    [arena1v1Questions, arena1v1Idx]
  );
  const activeSquadQuiz = useMemo(
    () => LESSON_QUIZZES[squadQuestions[squadIdx]],
    [squadQuestions, squadIdx]
  );
  const activePpQuiz = useMemo(() => LESSON_QUIZZES[ppQuestions[ppIdx]], [ppQuestions, ppIdx]);
  const activeDuelQuiz = useMemo(
    () => LESSON_QUIZZES[duelQuestions[duelIdx]],
    [duelQuestions, duelIdx]
  );

  // Live Clan Leaderboard computing baseXp + active community members + player's clan bonus XP
  const rankedClans = useMemo(() => {
    return UNIT_CLANS.map((clan) => {
      const members = sessionPeers.filter((p) => p.clanId === clan.id);
      const membersXp = members.reduce((sum, m) => sum + m.xp, 0);
      const playerBonus = battleStats.clanBonusXp[clan.id] || 0;
      const totalXp = clan.baseXp + membersXp + playerBonus;
      const topMembers = [...members].sort((a, b) => b.xp - a.xp).slice(0, 3);
      return {
        ...clan,
        totalXp,
        memberCount: members.length + (battleStats.joinedClanId === clan.id ? 1 : 0),
        topMembers,
      };
    }).sort((a, b) => b.totalXp - a.totalXp);
  }, [sessionPeers, battleStats]);

  if (!isOpen) return null;

  const finalizeArenaBattle = (won: boolean, silverReward: number, goldReward: number, meta: string) => {
    const nextStats = recordBattleOutcome(won, won ? 40 : 18);
    setBattleStats(nextStats);
    const rewardRes = recordMultiplayerDuelReward(silverReward, goldReward, meta);
    if (nextStats.gamesPlayed > 0 && nextStats.gamesPlayed % 3 === 0) {
      triggerMysteryPackNow();
      setNotice(
        `${rewardRes.message} 🎁 3 മത്സരങ്ങൾ പൂർത്തിയാക്കി! സർപ്രൈസ് ഭാഗ്യ സമ്മാനപ്പൊതി (സ്പിൻ / സ്ക്രാച്ച് / കത്രിക കവർ) അൺലോക്ക് ആയി!`
      );
    } else {
      setNotice(rewardRes.message);
    }
  };

  // ==================== 1v1 HANDLERS ====================
  const startLive1v1Battle = (opp: CommunityPeerProfile) => {
    sound.unlockAudio();
    sound.playPop();
    setSelectedOpponent(opp);
    setArena1v1Questions(pickFiveQuestionIds());
    setArena1v1Idx(0);
    setArena1v1MyScore(0);
    setArena1v1OppScore(0);
    setArena1v1Combo(0);
    setArena1v1SpeedBonusTotal(0);
    setArena1v1AsyncSent(false);
    setArena1v1QStartTs(Date.now());
    setNotice(null);
    setArena1v1Phase('playing');
  };

  const handle1v1Answer = (optIdx: number) => {
    if (!active1v1Quiz || !selectedOpponent) return;
    const isCorrect = optIdx === active1v1Quiz.correctIdx;
    const secTaken = Math.max(1, Math.round((Date.now() - arena1v1QStartTs) / 1000));
    const oppCorrect = rollPeerAnswerCorrect(selectedOpponent.accuracyPct);

    const nextCombo = isCorrect ? arena1v1Combo + 1 : 0;
    const speedBonus = isCorrect ? (secTaken <= 8 ? 6 : secTaken <= 14 ? 3 : 0) : 0;
    const comboBonus = isCorrect ? (nextCombo >= 3 ? 6 : nextCombo === 2 ? 3 : 0) : 0;
    const nextMy = isCorrect ? arena1v1MyScore + 1 : arena1v1MyScore;
    const nextOpp = oppCorrect ? arena1v1OppScore + 1 : arena1v1OppScore;
    const nextSpeedTotal = arena1v1SpeedBonusTotal + speedBonus + comboBonus;

    setArena1v1Combo(nextCombo);
    setArena1v1MyScore(nextMy);
    setArena1v1OppScore(nextOpp);
    setArena1v1SpeedBonusTotal(nextSpeedTotal);

    if (isCorrect) sound.playSuccess(nextCombo >= 2 ? 2 : 1);
    else sound.playError();

    if (arena1v1Idx + 1 >= arena1v1Questions.length) {
      setArena1v1Phase('result');
      const won = nextMy >= nextOpp;
      finalizeArenaBattle(
        won,
        nextMy * 5 + nextSpeedTotal,
        won ? 5 : 0,
        `arena_1v1:${nextMy}v${nextOpp}`
      );
    } else {
      setArena1v1Idx((i) => i + 1);
      setArena1v1QStartTs(Date.now());
    }
  };

  const handleSendAsync1v1Challenge = () => {
    if (!selectedOpponent) return;
    sound.unlockAudio();
    const res = enqueueOutgoingSocialRequest({
      kind: 'duel_invite',
      peer: selectedOpponent,
      myScore: arena1v1MyScore,
    });
    if (res.ok) {
      sound.playUnlock();
      setArena1v1AsyncSent(true);
    } else {
      sound.playError();
    }
    setNotice(res.message);
  };

  // ==================== 4v4 SQUAD HANDLERS ====================
  const startSquad4v4Battle = () => {
    sound.unlockAudio();
    sound.playPop();
    const pool = [...sessionPeers].sort(() => Math.random() - 0.5);
    const allies = pool.slice(0, 3);
    const rivals = pool.slice(3, 7);
    setMySquadAllies(allies);
    setRivalSquad(rivals);
    setSquadQuestions(pickFiveQuestionIds());
    setSquadIdx(0);
    setMySquadScore(0);
    setRivalSquadScore(0);
    setSquadCombo(0);
    setSquadMyCorrect(0);
    setSquadRoundLog(null);
    setNotice(null);
    setSquadPhase('playing');
  };

  const handleSquadAnswer = (optIdx: number) => {
    if (!activeSquadQuiz) return;
    const myOk = optIdx === activeSquadQuiz.correctIdx;
    const alliesHits = mySquadAllies.filter((a) => rollPeerAnswerCorrect(a.accuracyPct)).length;
    const rivalsHits = rivalSquad.filter((r) => rollPeerAnswerCorrect(r.accuracyPct)).length;

    const nextCombo = myOk ? squadCombo + 1 : 0;
    const myPoints = myOk ? (nextCombo >= 3 ? 3 : nextCombo === 2 ? 2 : 1) : 0;
    const myTeamGain = myPoints + alliesHits;
    const rivalTeamGain = rivalsHits;

    const nextMyTeam = mySquadScore + myTeamGain;
    const nextRivalTeam = rivalSquadScore + rivalTeamGain;
    const nextMyCorrect = myOk ? squadMyCorrect + 1 : squadMyCorrect;

    setSquadCombo(nextCombo);
    setMySquadScore(nextMyTeam);
    setRivalSquadScore(nextRivalTeam);
    setSquadMyCorrect(nextMyCorrect);
    setSquadRoundLog(
      `റൗണ്ട് ${squadIdx + 1}: നിങ്ങളുടെ കൂട്ടായ്മ +${myTeamGain} (${myOk ? 'നിങ്ങൾ ശരി!' : 'നിങ്ങൾ തെറ്റി'} + ${alliesHits}/3 സഹതാരങ്ങൾ) · എതിർ കൂട്ടായ്മ +${rivalTeamGain}`
    );

    if (myOk) sound.playSuccess(nextCombo >= 2 ? 2 : 1);
    else sound.playError();

    if (squadIdx + 1 >= squadQuestions.length) {
      setSquadPhase('result');
      const won = nextMyTeam >= nextRivalTeam;
      finalizeArenaBattle(
        won,
        nextMyCorrect * 6 + (won ? 15 : 5),
        won ? 10 : 2,
        `squad_4v4:${nextMyTeam}v${nextRivalTeam}`
      );
    } else {
      setSquadIdx((i) => i + 1);
    }
  };

  // ==================== PASS & PLAY / WHATSAPP HANDLERS ====================
  const startPassAndPlay = () => {
    sound.unlockAudio();
    if (containsAbusiveLanguage(p1Name) || containsAbusiveLanguage(p2Name)) {
      sound.playError();
      setNotice('മാന്യമായ പേരുകൾ നൽകുക (അനാവശ്യ വാക്കുകൾ അനുവദിക്കില്ല).');
      return;
    }
    const clean1 = sanitizeFinalPlayerText(p1Name, 24) || 'കളിക്കാരൻ 1';
    const clean2 = sanitizeFinalPlayerText(p2Name, 24) || 'കളിക്കാരൻ 2';
    setP1Name(clean1);
    setP2Name(clean2);
    setNotice(null);
    setPpRewardNotice(null);
    sound.playPop();
    setPpQuestions(pickFiveQuestionIds());
    setPpIdx(0);
    setP1Score(0);
    setP2Score(0);
    setPpPhase('p1');
  };

  const handlePpAnswer = (optIdx: number) => {
    if (!activePpQuiz) return;
    const ok = optIdx === activePpQuiz.correctIdx;
    if (ok) sound.playSuccess(2);
    else sound.playError();

    if (ppPhase === 'p1') {
      if (ok) setP1Score((s) => s + 1);
      if (ppIdx + 1 >= ppQuestions.length) {
        setPpPhase('handoff');
      } else {
        setPpIdx((i) => i + 1);
      }
    } else if (ppPhase === 'p2') {
      const nextP2 = ok ? p2Score + 1 : p2Score;
      if (ok) setP2Score(nextP2);
      if (ppIdx + 1 >= ppQuestions.length) {
        setPpPhase('result');
        const nextStats = recordBattleOutcome(p1Score >= nextP2, 20);
        setBattleStats(nextStats);
        const rewardRes = recordMultiplayerDuelReward(15, 0, `pass_play:${p1Score}v${nextP2}`);
        if (nextStats.gamesPlayed > 0 && nextStats.gamesPlayed % 3 === 0) {
          triggerMysteryPackNow();
        }
        setPpRewardNotice(rewardRes.message);
      } else {
        setPpIdx((i) => i + 1);
      }
    }
  };

  const startNewWhatsAppDuel = (opponent?: SignedDuelChallenge) => {
    sound.unlockAudio();
    if (opponent && state.social.blockedUserIds.includes(opponent.challengerId)) {
      sound.playError();
      setNotice('🚫 ബ്ലോക്ക് ചെയ്ത ഉപയോക്താവിൽ നിന്നുള്ള ഡ്യുവൽ ചലഞ്ച് തടഞ്ഞു.');
      return;
    }
    if (!opponent) {
      const quota = consumeDuelChallengeQuota();
      if (!quota.ok) {
        sound.playError();
        setNotice(quota.message);
        return;
      }
    }
    setNotice(null);
    sound.playPop();
    setIncomingDuel(opponent ?? null);
    setDuelQuestions(pickFiveQuestionIds(opponent?.questionIds));
    setDuelIdx(0);
    setDuelScore(0);
    setDuelStartTs(Date.now());
    setGeneratedDuel(null);
    setDuelPhase('playing');
  };

  const handleDuelAnswer = async (optIdx: number) => {
    if (!activeDuelQuiz) return;
    const ok = optIdx === activeDuelQuiz.correctIdx;
    const nextScore = ok ? duelScore + 1 : duelScore;
    if (ok) {
      sound.playSuccess(2);
      setDuelScore(nextScore);
    } else {
      sound.playError();
    }

    if (duelIdx + 1 >= duelQuestions.length) {
      const elapsed = Math.max(1, Math.round((Date.now() - duelStartTs) / 1000));
      setDuelElapsedSec(elapsed);
      setDuelPhase('done');
      const won = incomingDuel ? nextScore >= incomingDuel.challengerScore : nextScore >= 3;
      finalizeArenaBattle(won, nextScore * 5, nextScore >= 4 ? 5 : 0, `wa_duel:${nextScore}/5`);
      if (!incomingDuel) {
        const created = createSignedDuelLink({
          challengerId: state.identity.userId,
          challengerName: state.identity.displayName || 'പഠിതാവ്',
          challengerScore: nextScore,
          challengerTimeSec: elapsed,
          questionIds: duelQuestions,
        });
        let qr: string | undefined;
        try {
          qr = await QRCode.toDataURL(created.url, { width: 200, margin: 1 });
        } catch {
          qr = undefined;
        }
        setGeneratedDuel({ code: created.code, url: created.url, qr });
      }
    } else {
      setDuelIdx((i) => i + 1);
    }
  };

  const handleJoinClan = (clanId: UnitClanId) => {
    sound.unlockAudio();
    sound.playSuccess(2);
    const updated = setPlayerJoinedClan(clanId);
    setBattleStats(updated);
    const clan = UNIT_CLANS.find((c) => c.id === clanId);
    if (clan) {
      setNotice(`🏆 നിങ്ങൾ “${clan.nameMl}” പഠന കൂട്ടായ്മയിൽ ചേർന്നു! ഇനി നിങ്ങളുടെ എല്ലാ മത്സര XP-യും ഈ കൂട്ടായ്മയിലേക്ക് ചേരും.`);
    }
  };

  const gamesUntilPack = 3 - (battleStats.gamesPlayed % 3);

  return (
    <div
      className="fixed inset-0 z-[110] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto overscroll-contain"
      role="dialog"
      aria-modal="true"
      aria-label="വിജ്ഞാന മത്സര വേദി"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-w-2xl w-full max-h-[90vh] overflow-y-auto overscroll-contain my-auto rounded-3xl border-2 border-emerald-300 bg-white shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-800 px-5 py-4 text-white border-b-4 border-amber-400 flex items-center justify-between gap-3 sticky top-0 z-20">
          <div className="min-w-0">
            <p className="text-[11px] font-extrabold text-amber-300 flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5 shrink-0" />
              <span>
                നേർക്കുനേർ · കൂട്ടായ്മ മത്സരം · 6 പഠന കൂട്ടായ്മകൾ · {gamesUntilPack} കളി കൂടി = ഭാഗ്യ സമ്മാനപ്പൊതി
              </span>
            </p>
            <h2 className="text-base sm:text-lg font-black truncate">
              വിജ്ഞാന മത്സര വേദി
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="അടയ്ക്കുക"
            className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          {notice && (
            <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-xs font-extrabold text-emerald-950 flex items-center justify-between gap-2">
              <span>{notice}</span>
              <button
                type="button"
                onClick={() => setNotice(null)}
                className="text-xs underline shrink-0 cursor-pointer"
              >
                ശരി
              </button>
            </div>
          )}

          {/* 4-Mode Arena Switcher */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 rounded-2xl bg-slate-100 border border-slate-200">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setMode('arena_1v1');
              }}
              className={`min-h-[40px] px-2 py-1.5 rounded-xl text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer ${
                mode === 'arena_1v1' ? 'bg-emerald-700 text-white shadow-xs' : 'text-slate-700'
              }`}
            >
              <Trophy className="w-3.5 h-3.5 shrink-0" />
              <span>1v1 ഡ്യുവൽ</span>
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setMode('squad_4v4');
              }}
              className={`min-h-[40px] px-2 py-1.5 rounded-xl text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer ${
                mode === 'squad_4v4' ? 'bg-emerald-700 text-white shadow-xs' : 'text-slate-700'
              }`}
            >
              <Users className="w-3.5 h-3.5 shrink-0" />
              <span>4v4 കൂട്ടായ്മ</span>
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setMode('unit_clans');
              }}
              className={`min-h-[40px] px-2 py-1.5 rounded-xl text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer ${
                mode === 'unit_clans' ? 'bg-emerald-700 text-white shadow-xs' : 'text-slate-700'
              }`}
            >
              <Award className="w-3.5 h-3.5 shrink-0" />
              <span>6 കൂട്ടായ്മകൾ</span>
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setMode('pass_whatsapp');
              }}
              className={`min-h-[40px] px-2 py-1.5 rounded-xl text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer ${
                mode === 'pass_whatsapp' ? 'bg-emerald-700 text-white shadow-xs' : 'text-slate-700'
              }`}
            >
              <Share2 className="w-3.5 h-3.5 shrink-0" />
              <span>2P / WhatsApp</span>
            </button>
          </div>

          {/* ==================== MODE 1: 1v1 LIVE & ASYNC ARENA ==================== */}
          {mode === 'arena_1v1' && (
            <div className="space-y-3">
              {arena1v1Phase === 'pick' && (
                <div className="space-y-3">
                  {selectedOpponent && (
                    <div className="rounded-2xl border-2 border-amber-300 bg-gradient-to-br from-emerald-950 via-emerald-900 to-slate-900 p-4 text-white space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <ProfileAvatarBadge
                            displayName={selectedOpponent.displayName}
                            avatarEmblemId={selectedOpponent.avatarEmblemId}
                            rankTier={selectedOpponent.rankTier}
                            size="lg"
                          />
                          <div className="min-w-0">
                            <p className="text-[10px] font-bold text-amber-300 uppercase tracking-wider">
                              തിരഞ്ഞെടുത്ത എതിരാളി
                            </p>
                            <p className="text-sm sm:text-base font-black truncate">
                              {selectedOpponent.displayName}
                            </p>
                            <p className="text-[11px] font-bold text-emerald-200">
                              {selectedOpponent.privacy.showRank
                                ? `${selectedOpponent.rankTitleMl} · ടയർ ${selectedOpponent.rankTier}`
                                : 'സ്വകാര്യ റാങ്ക്'}
                              {' · '}പാഠം {selectedOpponent.completedLessons}/62
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => startLive1v1Battle(selectedOpponent)}
                          className="min-h-[44px] px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs sm:text-sm font-black shrink-0 cursor-pointer shadow-sm"
                        >
                          🏆 1v1 തുടങ്ങാം!
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                    <p className="text-xs font-black text-slate-800">
                      മറ്റൊരു എതിരാളിയെ തിരഞ്ഞെടുക്കൂ (5 ചോദ്യം · കോംബോ &amp; സ്പീഡ് ബോണസ്):
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
                      {sessionPeers.slice(0, 14).map((peer) => {
                        const active = selectedOpponent?.userId === peer.userId;
                        return (
                          <button
                            key={peer.userId}
                            type="button"
                            onClick={() => {
                              sound.playClick();
                              setSelectedOpponent(peer);
                            }}
                            className={`rounded-xl border p-2 flex items-center justify-between gap-2 text-left cursor-pointer transition-colors ${
                              active
                                ? 'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-200'
                                : 'bg-white border-slate-200 hover:border-emerald-300'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <ProfileAvatarBadge
                                displayName={peer.displayName}
                                avatarEmblemId={peer.avatarEmblemId}
                                rankTier={peer.rankTier}
                                size="sm"
                              />
                              <div className="min-w-0">
                                <p className="text-xs font-black text-slate-900 truncate">
                                  {peer.displayName}
                                </p>
                                <p className="text-[10px] font-bold text-slate-500 truncate">
                                  {peer.privacy.showRank ? peer.rankTitleMl : 'പഠിതാവ്'} · പാഠം {peer.completedLessons}/62
                                </p>
                              </div>
                            </div>
                            <span className="text-[10px] font-black text-emerald-700 shrink-0">
                              തിരഞ്ഞെടുക്കൂ
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {arena1v1Phase === 'playing' && active1v1Quiz && selectedOpponent && (
                <div className="rounded-2xl border-2 border-emerald-300 bg-white p-4 space-y-3">
                  {/* Live Scoreboard + Combo Flame */}
                  <div className="grid grid-cols-3 items-center gap-2 rounded-xl bg-slate-50 border border-slate-200 p-2.5 text-center tabular-nums">
                    <div>
                      <p className="text-[10px] font-bold text-slate-500 truncate">നിങ്ങൾ</p>
                      <p className="text-lg font-black text-emerald-800">{arena1v1MyScore}</p>
                    </div>
                    <div className="flex flex-col items-center">
                      <span className="text-[10px] font-black text-slate-600">
                        ചോദ്യം {arena1v1Idx + 1}/5
                      </span>
                      {arena1v1Combo >= 2 && (
                        <span className="mt-0.5 inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-orange-500 text-white text-[10px] font-black">
                          <Flame className="w-3 h-3" />
                          {arena1v1Combo >= 3 ? '3x കോംബോ' : '2x കോംബോ'}
                        </span>
                      )}
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-500 truncate">
                        {selectedOpponent.displayName}
                      </p>
                      <p className="text-lg font-black text-amber-700">{arena1v1OppScore}</p>
                    </div>
                  </div>

                  <p className="text-sm font-black text-slate-900 leading-snug">
                    {active1v1Quiz.question}
                  </p>

                  <div className="space-y-2">
                    {active1v1Quiz.options.map((opt, idx) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => handle1v1Answer(idx)}
                        className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border-2 border-slate-200 hover:border-emerald-500 hover:bg-emerald-50 text-left text-xs font-extrabold text-slate-800 cursor-pointer"
                      >
                        {['A', 'B', 'C', 'D'][idx]}. {opt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {arena1v1Phase === 'result' && selectedOpponent && (
                <div className="rounded-2xl border-2 border-amber-400 bg-gradient-to-b from-amber-50 to-white p-5 text-center space-y-3">
                  <Trophy className="w-10 h-10 text-amber-500 mx-auto" />
                  <h3 className="text-lg font-black text-emerald-950">
                    {arena1v1MyScore > arena1v1OppScore
                      ? '🏆 ഗംഭീര വിജയം! നിങ്ങൾ 1v1 ഡ്യുവൽ ജയിച്ചു!'
                      : arena1v1MyScore === arena1v1OppScore
                      ? '🤝 ഒപ്പത്തിനൊപ്പം സമനില!'
                      : `💪 ${selectedOpponent.displayName} ഇത്തവണ മുന്നിലെത്തി — വീണ്ടും പൊരുതാം!`}
                  </h3>

                  <div className="grid grid-cols-2 gap-3 tabular-nums">
                    <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3">
                      <p className="text-xs font-bold text-slate-600">നിങ്ങൾ</p>
                      <p className="text-2xl font-black text-emerald-900">{arena1v1MyScore}/5</p>
                    </div>
                    <div className="rounded-xl bg-amber-50 border border-amber-200 p-3">
                      <p className="text-xs font-bold text-slate-600 truncate">
                        {selectedOpponent.displayName}
                      </p>
                      <p className="text-2xl font-black text-amber-900">{arena1v1OppScore}/5</p>
                    </div>
                  </div>

                  {arena1v1SpeedBonusTotal > 0 && (
                    <p className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-orange-50 border border-orange-200 text-xs font-black text-orange-900">
                      <Zap className="w-3.5 h-3.5" />
                      <span>കോംബോ &amp; സ്പീഡ് ബോണസ്: +{arena1v1SpeedBonusTotal} വെള്ളി!</span>
                    </p>
                  )}

                  <div className="flex flex-wrap justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => startLive1v1Battle(selectedOpponent)}
                      className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black cursor-pointer"
                    >
                      വീണ്ടും 1v1 കളിക്കാം
                    </button>
                    <button
                      type="button"
                      disabled={arena1v1AsyncSent}
                      onClick={handleSendAsync1v1Challenge}
                      className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 text-xs font-black inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>
                        {arena1v1AsyncSent
                          ? 'അസിങ്ക് ചലഞ്ച് അയച്ചു ✓'
                          : 'അസിങ്ക് റീമാച്ച് ക്ഷണം അയക്കാം'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setArena1v1Phase('pick')}
                      className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-black cursor-pointer"
                    >
                      മറ്റൊരു എതിരാളി
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ==================== MODE 2: 4v4 SQUAD BATTLE ==================== */}
          {mode === 'squad_4v4' && (
            <div className="space-y-3">
              {squadPhase === 'lobby' && (
                <div className="rounded-2xl border-2 border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-sky-50 p-4 space-y-3">
                  <div className="space-y-1">
                    <p className="text-sm font-black text-emerald-950 flex items-center gap-1.5">
                      <Users className="w-4 h-4 text-emerald-700" />
                      <span>4v4 കൂട്ടായ്മ വിജ്ഞാന ക്വിസ് (4 vs 4 Team Quiz)</span>
                    </p>
                    <p className="text-xs font-semibold text-slate-600 leading-relaxed">
                      നിങ്ങളും 3 സഹതാരങ്ങളും ചേർന്ന് എതിർ 4-അംഗ കൂട്ടായ്മയുമായി 5 റൗണ്ട് വിജ്ഞാന ക്വിസ് കളിക്കാം! നിങ്ങളുടെ തുടർച്ചയായ ശരിയുത്തരങ്ങൾ 2x / 3x കോംബോ പോയിന്റ് നേടിത്തരും.
                    </p>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center tabular-nums">
                    <div className="rounded-xl bg-white border border-slate-200 p-2">
                      <p className="text-[10px] font-bold text-slate-500">കളികൾ</p>
                      <p className="text-base font-black text-slate-900">{battleStats.gamesPlayed}</p>
                    </div>
                    <div className="rounded-xl bg-white border border-emerald-200 p-2">
                      <p className="text-[10px] font-bold text-emerald-700">വിജയം</p>
                      <p className="text-base font-black text-emerald-800">{battleStats.wins}</p>
                    </div>
                    <div className="rounded-xl bg-white border border-amber-200 p-2">
                      <p className="text-[10px] font-bold text-amber-800">പരാജയം</p>
                      <p className="text-base font-black text-amber-900">{battleStats.losses}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={startSquad4v4Battle}
                    className="w-full min-h-[46px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-black border-b-4 border-emerald-950 cursor-pointer"
                  >
                    🏆 4v4 കൂട്ടായ്മ ക്വിസ് തുടങ്ങാം!
                  </button>
                </div>
              )}

              {squadPhase === 'playing' && activeSquadQuiz && (
                <div className="rounded-2xl border-2 border-emerald-300 bg-white p-4 space-y-3">
                  {/* 4v4 Live Scoreboard */}
                  <div className="grid grid-cols-3 items-center gap-2 rounded-xl bg-slate-900 text-white p-3 text-center tabular-nums">
                    <div>
                      <p className="text-[10px] font-bold text-emerald-300">നിങ്ങളുടെ കൂട്ടായ്മ (4)</p>
                      <p className="text-xl font-black text-white">{mySquadScore}</p>
                    </div>
                    <div className="flex flex-col items-center">
                      <span className="text-[10px] font-black text-amber-300">
                        റൗണ്ട് {squadIdx + 1}/5
                      </span>
                      {squadCombo >= 2 && (
                        <span className="mt-1 inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-orange-500 text-white text-[10px] font-black">
                          <Flame className="w-3 h-3" />
                          {squadCombo >= 3 ? '3x' : '2x'}
                        </span>
                      )}
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-rose-300">എതിർ കൂട്ടായ്മ (4)</p>
                      <p className="text-xl font-black text-white">{rivalSquadScore}</p>
                    </div>
                  </div>

                  {/* Teammate badges */}
                  <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] font-bold text-slate-600">
                    <span>
                      സഹതാരങ്ങൾ: {mySquadAllies.map((a) => a.displayName).join(', ')}
                    </span>
                  </div>

                  {squadRoundLog && (
                    <p className="rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 text-[11px] font-bold text-emerald-950">
                      {squadRoundLog}
                    </p>
                  )}

                  <p className="text-sm font-black text-slate-900 leading-snug">
                    {activeSquadQuiz.question}
                  </p>

                  <div className="space-y-2">
                    {activeSquadQuiz.options.map((opt, idx) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => handleSquadAnswer(idx)}
                        className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border-2 border-slate-200 hover:border-emerald-500 hover:bg-emerald-50 text-left text-xs font-extrabold text-slate-800 cursor-pointer"
                      >
                        {['A', 'B', 'C', 'D'][idx]}. {opt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {squadPhase === 'result' && (
                <div className="rounded-2xl border-2 border-amber-400 bg-gradient-to-b from-amber-50 to-white p-5 text-center space-y-3">
                  <Trophy className="w-10 h-10 text-amber-500 mx-auto" />
                  <h3 className="text-lg font-black text-emerald-950">
                    {mySquadScore >= rivalSquadScore
                      ? 'നിങ്ങളുടെ 4v4 കൂട്ടായ്മ വിജയിച്ചു!'
                      : 'മികച്ച പ്രകടനം — വീണ്ടും 4v4 കൂട്ടായ്മ ക്വിസ് കളിക്കാം!'}
                  </h3>
                  <div className="grid grid-cols-2 gap-3 tabular-nums">
                    <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3">
                      <p className="text-xs font-bold text-emerald-800">നിങ്ങളുടെ കൂട്ടായ്മ</p>
                      <p className="text-2xl font-black text-emerald-950">{mySquadScore} പോയിന്റ്</p>
                      <p className="text-[10px] font-bold text-slate-600 mt-0.5">
                        നിങ്ങളുടെ ശരിയുത്തരം: {squadMyCorrect}/5
                      </p>
                    </div>
                    <div className="rounded-xl bg-rose-50 border border-rose-200 p-3">
                      <p className="text-xs font-bold text-rose-800">എതിർ കൂട്ടായ്മ</p>
                      <p className="text-2xl font-black text-rose-950">{rivalSquadScore} പോയിന്റ്</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={startSquad4v4Battle}
                    className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black cursor-pointer"
                  >
                    വീണ്ടും 4v4 കൂട്ടായ്മ കളിക്കാം
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ==================== MODE 3: 6 ACTIVE UNIT CLANS ==================== */}
          {mode === 'unit_clans' && (
            <div className="space-y-3">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-3 text-xs font-bold text-emerald-950 leading-relaxed">
                🏆 6 സജീവ പഠന കൂട്ടായ്മകളിൽ നിങ്ങളുടെ ഇഷ്ടമുള്ള കൂട്ടായ്മയിൽ ചേരൂ! നിങ്ങൾ ജയിക്കുന്ന ഓരോ 1v1 &amp; 4v4 മത്സരത്തിലെയും XP നിങ്ങളുടെ പഠന കൂട്ടായ്മയെ ഒന്നാമതെത്തിക്കും.
              </div>

              <div className="space-y-2.5">
                {rankedClans.map((clan, idx) => {
                  const isJoined = battleStats.joinedClanId === clan.id;
                  return (
                    <div
                      key={clan.id}
                      className={`rounded-2xl border-2 p-3.5 space-y-2.5 transition-colors ${
                        isJoined
                          ? 'border-emerald-500 bg-emerald-50/60'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`w-8 h-8 rounded-xl bg-gradient-to-br ${clan.accentGradient} text-white text-xs font-black flex items-center justify-center shrink-0`}
                          >
                            #{idx + 1}
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-black text-slate-900 flex items-center gap-1.5">
                              <span className="truncate">{clan.nameMl}</span>
                              {isJoined && (
                                <span className="px-1.5 py-0.5 rounded-md bg-emerald-700 text-white text-[10px] font-black shrink-0">
                                  എന്റെ പഠന കൂട്ടായ്മ
                                </span>
                              )}
                            </p>
                            <p className="text-[11px] font-semibold text-slate-500 truncate">
                              {clan.mottoMl} · {clan.memberCount} അംഗങ്ങൾ
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-xs font-black text-emerald-800 tabular-nums">
                            ⚡ {clan.totalXp.toLocaleString('en-IN')} XP
                          </span>
                          {!isJoined && (
                            <button
                              type="button"
                              onClick={() => handleJoinClan(clan.id)}
                              className="px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-black cursor-pointer"
                            >
                              ചേരാം
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Top Clan Contributors */}
                      <div className="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-slate-100">
                        <span className="text-[10px] font-extrabold text-slate-500">മുന്നിൽ:</span>
                        {clan.topMembers.map((m) => (
                          <span
                            key={m.userId}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-100 text-[10px] font-bold text-slate-700"
                          >
                            <span>{m.displayName}</span>
                            <span className="text-emerald-700 tabular-nums">{m.xp} XP</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ==================== MODE 4: PASS & PLAY + WHATSAPP SKDUEL1: ==================== */}
          {mode === 'pass_whatsapp' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 border border-slate-200">
                <button
                  type="button"
                  onClick={() => setClassicSub('pass_play')}
                  className={`py-1.5 rounded-lg text-xs font-black cursor-pointer ${
                    classicSub === 'pass_play' ? 'bg-white text-emerald-900 shadow-2xs' : 'text-slate-600'
                  }`}
                >
                  📱 ഒരേ ഫോണിൽ 2 പേർ
                </button>
                <button
                  type="button"
                  onClick={() => setClassicSub('whatsapp')}
                  className={`py-1.5 rounded-lg text-xs font-black cursor-pointer ${
                    classicSub === 'whatsapp' ? 'bg-white text-emerald-900 shadow-2xs' : 'text-slate-600'
                  }`}
                >
                  🔗 WhatsApp ചലഞ്ച്
                </button>
              </div>

              {classicSub === 'pass_play' && (
                <div className="space-y-3">
                  {ppPhase === 'setup' && (
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-3">
                      <p className="text-xs font-bold text-slate-700">
                        ഒരേ ഫോണിൽ രണ്ട് കൂട്ടുകാർ മാറിമാറി 5 ചോദ്യങ്ങൾക്ക് ഉത്തരം നൽകാം!
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={p1Name}
                          onChange={(e) => setP1Name(e.target.value)}
                          placeholder="കളിക്കാരൻ 1 പേര്"
                          className="min-h-[40px] px-3 rounded-xl border border-slate-300 bg-white text-xs font-bold"
                        />
                        <input
                          type="text"
                          value={p2Name}
                          onChange={(e) => setP2Name(e.target.value)}
                          placeholder="കളിക്കാരൻ 2 പേര്"
                          className="min-h-[40px] px-3 rounded-xl border border-slate-300 bg-white text-xs font-bold"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={startPassAndPlay}
                        className="w-full min-h-[44px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-black cursor-pointer"
                      >
                        🏆 മത്സരം തുടങ്ങാം!
                      </button>
                    </div>
                  )}

                  {(ppPhase === 'p1' || ppPhase === 'p2') && activePpQuiz && (
                    <div className="rounded-2xl border-2 border-emerald-300 bg-white p-4 space-y-3">
                      <div className="flex items-center justify-between text-xs font-black text-emerald-800">
                        <span>ഊഴം: {ppPhase === 'p1' ? p1Name : p2Name}</span>
                        <span>ചോദ്യം {ppIdx + 1} / 5</span>
                      </div>
                      <p className="text-sm font-black text-slate-900 leading-snug">
                        {activePpQuiz.question}
                      </p>
                      <div className="space-y-2">
                        {activePpQuiz.options.map((opt, idx) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => handlePpAnswer(idx)}
                            className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border-2 border-slate-200 hover:border-emerald-500 hover:bg-emerald-50 text-left text-xs font-extrabold text-slate-800 cursor-pointer"
                          >
                            {['A', 'B', 'C', 'D'][idx]}. {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {ppPhase === 'handoff' && (
                    <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-5 text-center space-y-3">
                      <p className="text-base font-black text-emerald-950">
                        {p1Name} പൂർത്തിയാക്കി! ഇനി ഫോൺ {p2Name}-ന് നൽകുക.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setPpQuestions(pickFiveQuestionIds());
                          setPpIdx(0);
                          setPpPhase('p2');
                        }}
                        className="px-5 py-2.5 rounded-xl bg-emerald-700 text-white text-sm font-black cursor-pointer"
                      >
                        {p2Name} തുടങ്ങാം →
                      </button>
                    </div>
                  )}

                  {ppPhase === 'result' && (
                    <div className="rounded-2xl border-2 border-amber-400 bg-gradient-to-b from-amber-50 to-white p-5 text-center space-y-3">
                      <Trophy className="w-9 h-9 text-amber-500 mx-auto" />
                      <h3 className="text-lg font-black text-emerald-950">
                        {p1Score > p2Score
                          ? `🏆 ${p1Name} വിജയിച്ചു!`
                          : p2Score > p1Score
                          ? `🏆 ${p2Name} വിജയിച്ചു!`
                          : '🤝 സമനില! ഇരുവരും മികച്ച പ്രകടനം!'}
                      </h3>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3">
                          <p className="text-xs font-bold text-slate-600">{p1Name}</p>
                          <p className="text-2xl font-black text-emerald-900">{p1Score}/5</p>
                        </div>
                        <div className="rounded-xl bg-amber-50 border border-amber-200 p-3">
                          <p className="text-xs font-bold text-slate-600">{p2Name}</p>
                          <p className="text-2xl font-black text-amber-900">{p2Score}/5</p>
                        </div>
                      </div>
                      <p className="text-xs font-bold text-emerald-800">
                        {ppRewardNotice || `ദിവസേന ${ANTI_INFLATION_CAPS.MAX_DUEL_REWARDS_PER_DAY} ഡ്യുവൽ വരെ നാണയ സമ്മാനം നേടാം.`}
                      </p>
                      <button
                        type="button"
                        onClick={() => setPpPhase('setup')}
                        className="px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-black cursor-pointer"
                      >
                        വീണ്ടും മത്സരിക്കാം
                      </button>
                    </div>
                  )}
                </div>
              )}

              {classicSub === 'whatsapp' && (
                <div className="space-y-3">
                  {duelPhase === 'menu' && (
                    <div className="space-y-3">
                      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 space-y-2.5">
                        <p className="text-xs font-black text-emerald-950">
                          ⚡ പുതിയ 5-ചോദ്യ WhatsApp ചലഞ്ച് തുടങ്ങാം
                        </p>
                        <p className="text-[11px] font-semibold text-slate-700">
                          ആദ്യം നിങ്ങൾ 5 ചോദ്യങ്ങൾക്ക് ഉത്തരം നൽകുക — തുടർന്ന് നിങ്ങളുടെ സ്കോറും ഇതേ 5 ചോദ്യങ്ങളും അടങ്ങിയ സൈൻ ചെയ്ത ലിങ്കും QR-ഉം സുഹൃത്തിന് WhatsApp-ൽ അയക്കാം!
                        </p>
                        <button
                          type="button"
                          onClick={() => startNewWhatsAppDuel()}
                          className="w-full min-h-[44px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-black cursor-pointer"
                        >
                          🏆 5 ചോദ്യം കളിച്ച് ചലഞ്ച് ലിങ്ക് ഉണ്ടാക്കാം
                        </button>
                      </div>

                      <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4 space-y-2">
                        <p className="text-xs font-black text-amber-950">
                          📥 സുഹൃത്ത് അയച്ച ഡ്യുവൽ കോഡ് (SKDUEL1:) സ്വീകരിക്കാം
                        </p>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            value={pasteDuelInput}
                            onChange={(e) => setPasteDuelInput(e.target.value)}
                            placeholder="SKDUEL1:... കോഡ് ഇവിടെ ഒട്ടിക്കുക"
                            className="flex-1 min-h-[40px] px-3 rounded-xl border border-amber-300 bg-white text-xs font-mono"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const check = verifySignedDuelPayload(pasteDuelInput);
                              if (!check.valid || !check.duel) {
                                sound.playError();
                                setNotice(check.error || 'തെറ്റായ ഡ്യുവൽ കോഡ്.');
                                return;
                              }
                              setPasteDuelInput('');
                              startNewWhatsAppDuel(check.duel);
                            }}
                            className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer shrink-0"
                          >
                            മത്സരം സ്വീകരിക്കാം
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {duelPhase === 'playing' && activeDuelQuiz && (
                    <div className="rounded-2xl border-2 border-emerald-300 bg-white p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-black text-emerald-800">
                        <div className="flex items-center gap-2">
                          <span>
                            {incomingDuel
                              ? `🏆 എതിരാളി: ${sanitizeFinalPlayerText(incomingDuel.challengerName, 28)}`
                              : '🏆 നിങ്ങളുടെ ഡ്യുവൽ റൗണ്ട്'}
                          </span>
                          {incomingDuel && (
                            <button
                              type="button"
                              onClick={() => {
                                const res = blockAndRemoveUser(incomingDuel.challengerId);
                                setIncomingDuel(null);
                                setDuelPhase('menu');
                                setNotice(res.message);
                              }}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[10px] font-black cursor-pointer"
                            >
                              <Ban className="w-3 h-3" />
                              <span>ബ്ലോക്ക് / നീക്കം</span>
                            </button>
                          )}
                        </div>
                        <span>ചോദ്യം {duelIdx + 1} / 5 · സ്കോർ: {duelScore}</span>
                      </div>
                      <p className="text-sm font-black text-slate-900 leading-snug">
                        {activeDuelQuiz.question}
                      </p>
                      <div className="space-y-2">
                        {activeDuelQuiz.options.map((opt, idx) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => handleDuelAnswer(idx)}
                            className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border-2 border-slate-200 hover:border-emerald-500 hover:bg-emerald-50 text-left text-xs font-extrabold text-slate-800 cursor-pointer"
                          >
                            {['A', 'B', 'C', 'D'][idx]}. {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {duelPhase === 'done' && (
                    <div className="rounded-2xl border-2 border-amber-300 bg-amber-50/70 p-4 space-y-3 text-center">
                      <Trophy className="w-8 h-8 text-amber-600 mx-auto" />
                      {incomingDuel ? (
                        <>
                          <p className="text-base font-black text-emerald-950">
                            {duelScore > incomingDuel.challengerScore ||
                            (duelScore === incomingDuel.challengerScore &&
                              duelElapsedSec < incomingDuel.challengerTimeSec)
                              ? `🏆 നിങ്ങൾ ${incomingDuel.challengerName}-നെ തോൽപ്പിച്ചു!`
                              : duelScore === incomingDuel.challengerScore
                              ? '🤝 ഒപ്പത്തിനൊപ്പം സമനില!'
                              : `💪 ${incomingDuel.challengerName} മുന്നിലെത്തി — വീണ്ടും ശ്രമിക്കാം!`}
                          </p>
                          <div className="grid grid-cols-2 gap-2.5">
                            <div className="rounded-xl bg-white border border-emerald-200 p-2.5">
                              <p className="text-[11px] font-bold text-slate-500">നിങ്ങൾ</p>
                              <p className="text-xl font-black text-emerald-900">
                                {duelScore}/5 ({duelElapsedSec}s)
                              </p>
                            </div>
                            <div className="rounded-xl bg-white border border-amber-200 p-2.5">
                              <p className="text-[11px] font-bold text-slate-500">
                                {incomingDuel.challengerName}
                              </p>
                              <p className="text-xl font-black text-amber-900">
                                {incomingDuel.challengerScore}/5 ({incomingDuel.challengerTimeSec}s)
                              </p>
                            </div>
                          </div>
                        </>
                      ) : (
                        <>
                          <p className="text-base font-black text-emerald-950">
                            നിങ്ങളുടെ സ്കോർ: {duelScore}/5 ({duelElapsedSec} സെക്കൻഡ്)!
                          </p>
                          {generatedDuel && (
                            <div className="rounded-2xl bg-white border-2 border-emerald-200 p-3.5 space-y-2.5 text-left">
                              <div className="flex flex-col sm:flex-row items-center gap-3">
                                {generatedDuel.qr && (
                                  <img
                                    src={generatedDuel.qr}
                                    alt="ഡ്യുവൽ ചലഞ്ച് QR"
                                    className="w-24 h-24 rounded-xl border border-emerald-200 shrink-0"
                                  />
                                )}
                                <div className="min-w-0 flex-1 space-y-2">
                                  <p className="text-xs font-bold text-slate-700">
                                    ഈ സൈൻ ചെയ്ത ചലഞ്ച് ലിങ്ക് സുഹൃത്തിന് അയച്ച് സ്കോർ മറികടക്കാൻ വെല്ലുവിളിക്കൂ!
                                  </p>
                                  <div className="flex flex-wrap gap-2">
                                    <a
                                      href={getWhatsAppShareHref(
                                        `🏆 SKSSF ഗൈഡ് ഗെയിം 5-ചോദ്യ ഡ്യുവൽ! ഞാൻ ${duelScore}/5 (${duelElapsedSec}s) നേടി — നിങ്ങൾക്ക് എന്നെ തോൽപ്പിക്കാനാകുമോ?`,
                                        generatedDuel.url
                                      )}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="px-3 py-1.5 rounded-xl bg-emerald-700 text-white text-xs font-black"
                                    >
                                      WhatsApp-ൽ വെല്ലുവിളിക്കാം
                                    </a>
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        const ok = await copyTextToClipboard(generatedDuel.code);
                                        if (ok) {
                                          setCopiedDuel(true);
                                          window.setTimeout(() => setCopiedDuel(false), 2000);
                                        }
                                      }}
                                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
                                    >
                                      {copiedDuel ? (
                                        <Check className="w-3.5 h-3.5" />
                                      ) : (
                                        <Copy className="w-3.5 h-3.5" />
                                      )}
                                      <span>{copiedDuel ? 'കോപ്പി ചെയ്തു' : 'കോഡ് കോപ്പി'}</span>
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => setDuelPhase('menu')}
                        className="px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-black cursor-pointer"
                      >
                        മറ്റൊരു ഡ്യുവൽ തുടങ്ങാം
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
