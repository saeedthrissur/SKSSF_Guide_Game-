import React, { useState } from 'react';
import { BookOpen, Flame, Gamepad2, Share2, Zap } from 'lucide-react';
import { NextMilestonePullBanner } from '../../components/NextMilestonePullBanner';
import { MinimalFlagIconBadge } from '../../ui/onboarding/SpotlightTutorialKit';
import { DiamondGemSvg, GoldCoinSvg } from '../../ui/artwork/CurrencyIcons';
import { getTodaySpecialGame } from '../../education/minigames/daily-challenge/DailyChallengeModal';
import { useEcosystem } from '../../storage/ecosystemStore';
import { ALL_LESSONS } from '../../utils/lessonTracker';
import { sound } from '../../audio/ui-sfx/sound';
import {
  copyAppShareLink,
  getAppShareUrl,
  isLocalFileProtocol,
  LOCAL_FILE_SHARE_NOTICE_ML,
} from '../../utils/shareLink';

export interface WelcomeIntroScreenProps {
  xp: number;
  completedCount: number;
  totalLessons: number;
  activeLessonTitle?: string;
  streakDays: number;
  todaySpecialGameDone: boolean;
  onStartJourney: () => void;
  onOpenAllLessons: () => void;
  onOpenBadgeStudio: () => void;
  onOpenDailyChallenge: () => void;
  onOpenSupport: () => void;
  onOpenWallet: () => void;
  onOpenInstantPlay: () => void;
}

export const WelcomeIntroScreen: React.FC<WelcomeIntroScreenProps> = ({
  xp,
  completedCount,
  totalLessons,
  activeLessonTitle,
  streakDays,
  todaySpecialGameDone,
  onStartJourney,
  onOpenAllLessons,
  onOpenBadgeStudio,
  onOpenDailyChallenge,
  onOpenSupport,
  onOpenWallet,
  onOpenInstantPlay,
}) => {
  const { state: ecoState } = useEcosystem();
  const hasSavedProgress = xp > 0 || completedCount > 0;
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [localFileNotice, setLocalFileNotice] = useState(false);
  const todaySpecial = getTodaySpecialGame();
  const progressPct = Math.round((completedCount / Math.max(1, totalLessons)) * 100);

  const handleQuickShare = async () => {
    sound.unlockAudio();
    sound.playClick();
    if (isLocalFileProtocol()) {
      setLocalFileNotice(true);
      return;
    }
    const shareUrl = getAppShareUrl();
    const shareText = `SKSSF ഗൈഡ് ഗെയിം — ${ALL_LESSONS.length} ദൗത്യങ്ങളും മിനി-ഗെയിമുകളും കളിച്ച് സ്വർണ്ണവും വജ്രവും സാക്ഷ്യപത്രവും നേടാം!`;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'SKSSF ഗൈഡ് ഗെയിം',
          text: shareText,
          url: shareUrl,
        });
        return;
      } catch {
        // User cancelled or native share unsupported — fall back to clipboard copy
      }
    }
    const ok = await copyAppShareLink();
    if (ok) {
      setShareCopied(true);
      window.setTimeout(() => setShareCopied(false), 2600);
    }
  };

  return (
    <section className="max-w-3xl mx-auto py-1 sm:py-4">
      <div className="rounded-3xl border-2 border-emerald-300 bg-white shadow-md overflow-hidden">
        {/* Top Game-First Hero Band — Crisp Title, Zero Text Wall, Live Coins/Diamonds & Start-to-Finish Flag Route */}
        <div className="relative bg-gradient-to-br from-emerald-950 via-emerald-900 to-slate-950 px-4 sm:px-7 py-4 sm:py-6 text-white border-b-4 border-amber-400 overflow-hidden">
          {!heroImgFailed && (
            <img
              src="./assets/og-guide-game.jpg"
              alt="SKSSF ഗൈഡ് ഗെയിം"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-20"
            />
          )}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-emerald-950/92 via-emerald-950/84 to-slate-950/78"
          />
          <div className="relative z-10 space-y-2.5 sm:space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 text-[11px] font-black tracking-wide shadow-xs">
                <Gamepad2 className="w-3.5 h-3.5" />
                <span>SKSSF ഗൈഡ് ഗെയിം · {totalLessons} ദൗത്യങ്ങൾ</span>
              </span>
              <span className="text-[11px] font-extrabold text-emerald-200 tracking-wide">
                വിജ്ഞാനം · വിനയം · സേവനം
              </span>
            </div>

            <div>
              <h1
                className="text-lg sm:text-3xl font-black leading-snug text-white"
                style={{ textWrap: 'balance' }}
              >
                കളിച്ചു ജയിക്കാം — വിജ്ഞാന യാത്ര!
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-emerald-100/95 font-bold leading-snug">
                മിനി-ഗെയിമുകൾ കളിച്ച് സ്വർണ്ണവും വജ്രവും നേടി 62/62 കിരീടവും സാക്ഷ്യപത്രവും സ്വന്തമാക്കൂ!
              </p>
            </div>

            {/* Live Game Wallet & Mission HUD Strip */}
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  sound.unlockAudio();
                  sound.playClick();
                  onOpenWallet();
                }}
                title="Wallet & Market തുറക്കാം"
                className="rounded-xl bg-white/10 hover:bg-white/15 active:scale-[0.98] border border-amber-300/40 px-2.5 py-2 flex items-center gap-2 text-left transition-all cursor-pointer"
              >
                <GoldCoinSvg className="w-6 h-6 shrink-0" />
                <div className="min-w-0">
                  <p className="text-[10px] font-bold text-amber-200 leading-none">സ്വർണ്ണം</p>
                  <p className="text-sm sm:text-base font-black text-white tabular-nums mt-0.5">
                    {ecoState.wallet.gold}
                  </p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.unlockAudio();
                  sound.playClick();
                  onOpenWallet();
                }}
                title="Wallet & Market തുറക്കാം"
                className="rounded-xl bg-white/10 hover:bg-white/15 active:scale-[0.98] border border-sky-300/40 px-2.5 py-2 flex items-center gap-2 text-left transition-all cursor-pointer"
              >
                <DiamondGemSvg className="w-6 h-6 shrink-0" />
                <div className="min-w-0">
                  <p className="text-[10px] font-bold text-sky-200 leading-none">വജ്രം</p>
                  <p className="text-sm sm:text-base font-black text-white tabular-nums mt-0.5">
                    {ecoState.wallet.diamond}
                  </p>
                </div>
              </button>
              <div className="rounded-xl bg-white/10 border border-emerald-300/40 px-2.5 py-2 flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-emerald-500/30 border border-emerald-300/60 flex items-center justify-center text-xs font-black text-amber-300 shrink-0">
                  🏆
                </span>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold text-emerald-200 leading-none">ദൗത്യങ്ങൾ</p>
                  <p className="text-sm sm:text-base font-black text-white tabular-nums mt-0.5">
                    {completedCount}/{totalLessons}
                  </p>
                </div>
              </div>
            </div>

            {/* Visual Start Flag -> Finish Flag Mission Route Preview (Zero Reading Needed) */}
            <div className="rounded-2xl bg-slate-950/75 border border-emerald-400/60 px-3 py-2.5 space-y-2 shadow-inner">
              <div className="flex items-center justify-between gap-1.5">
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-emerald-500 text-slate-950 text-[10px] sm:text-[11px] font-black shadow-[0_0_10px_rgba(16,185,129,0.7)] shrink-0">
                  <MinimalFlagIconBadge size="xs" />
                  <span>തുടക്കം · പാഠം 1</span>
                </span>
                <div className="flex-1 flex items-center gap-1 px-1">
                  <div className="h-2 flex-1 rounded-full bg-slate-800 overflow-hidden border border-emerald-500/40">
                    <div
                      style={{ width: `${Math.max(8, progressPct)}%` }}
                      className="h-full bg-gradient-to-r from-emerald-400 via-amber-300 to-amber-400 rounded-full transition-all duration-300"
                    />
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-400 text-slate-950 text-[10px] sm:text-[11px] font-black shadow-[0_0_10px_rgba(251,191,36,0.7)] shrink-0">
                  🏁 ലക്ഷ്യം · 62/62
                </span>
              </div>
              <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-extrabold text-emerald-100/90 px-0.5">
                <span>🚐 പ്രചാരണ വാഹനം</span>
                <span className="text-amber-300">→</span>
                <span>🏛️ 17 വിങ്ങുകൾ</span>
                <span className="text-amber-300">→</span>
                <span>👑 കിരീടം & സാക്ഷ്യപത്രം</span>
              </div>
            </div>
          </div>
        </div>

        {/* Primary Game Actions + Next Milestone Banner Above the Fold */}
        <div className="p-3.5 sm:p-5 space-y-2.5 sm:space-y-3.5">
          {/* Primary Play Mission CTA + 5-Minute Instant Play + Level Map CTAs immediately visible above the fold */}
          <div className="space-y-2">
            <button
              type="button"
              onClick={onStartJourney}
              className="w-full min-h-[52px] px-4 py-3 rounded-2xl bg-gradient-to-b from-emerald-600 via-emerald-700 to-emerald-800 hover:from-emerald-500 hover:to-emerald-700 active:scale-[0.99] text-white font-black text-sm sm:text-lg shadow-md border-b-4 border-emerald-950 ring-2 ring-amber-300/60 flex items-center justify-center gap-2 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
            >
              <Gamepad2 className="w-5 h-5 shrink-0 text-amber-300" />
              <span>
                {hasSavedProgress
                  ? 'വിജ്ഞാന യാത്ര തുടരാം · Play Mission'
                  : 'വിജ്ഞാന യാത്ര തുടങ്ങാം · Play Mission'}
              </span>
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onOpenInstantPlay}
                className="min-h-[46px] px-3 py-2.5 rounded-2xl bg-amber-400 hover:bg-amber-300 border-b-4 border-amber-700 text-slate-950 font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Zap className="w-4 h-4 shrink-0" />
                <span>5-മിനിറ്റ് പ്ലേ</span>
              </button>

              <button
                type="button"
                onClick={onOpenAllLessons}
                className="min-h-[46px] px-3 py-2.5 rounded-2xl bg-amber-100 hover:bg-amber-200 border-2 border-amber-400 text-amber-950 font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <BookOpen className="w-4 h-4 shrink-0 text-amber-800" />
                <span>ലെവൽ മാപ്പ് ({totalLessons})</span>
              </button>
            </div>
          </div>

          {/* Dynamic Next-Milestone Pull directly above the fold */}
          <NextMilestonePullBanner
            completedLessons={completedCount}
            replayMasteryCount={ecoState.progression.replayMasteryCount ?? 0}
            gold={ecoState.wallet.gold}
            silver={ecoState.wallet.silver}
            xp={xp}
            variant="compact"
            onActionClick={(kind) => {
              sound.unlockAudio();
              sound.playClick();
              if (kind === 'coin_diamond') {
                onOpenWallet();
              } else {
                onStartJourney();
              }
            }}
          />

          {/* Returning User Progress Strip */}
          {hasSavedProgress && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold text-emerald-950 tabular-nums">
              <span className="truncate">
                അടുത്ത ദൗത്യം: {activeLessonTitle || `പാഠം ${completedCount + 1}`}
              </span>
              <span className="text-emerald-700 shrink-0">{xp} XP · {progressPct}%</span>
            </div>
          )}

          {/* Daily Streak & Today's Special Game Strip */}
          <div className="rounded-2xl border border-amber-200 bg-gradient-to-r from-amber-50 via-orange-50/60 to-white px-3.5 py-2.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
                <Flame className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-black text-slate-900 leading-snug">
                  {streakDays} ദിവസം സ്ട്രീക്ക് · {todaySpecial.title}
                </p>
                <p className="text-[11px] font-semibold text-slate-600 leading-snug">
                  {todaySpecialGameDone
                    ? 'ഇന്നത്തെ സ്പെഷ്യൽ ഗെയിം പൂർത്തിയാക്കി!'
                    : 'ഇന്നത്തെ ബോണസ് ഗെയിം കളിച്ച് +35 XP നേടാം!'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenDailyChallenge}
              className="w-full sm:w-auto min-h-[40px] px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black shrink-0 cursor-pointer transition-colors"
            >
              {todaySpecialGameDone ? 'സ്ട്രീക്ക് കാണാം' : 'ബോണസ് കളിക്കാം'}
            </button>
          </div>

          {localFileNotice && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-950 leading-snug">
              {LOCAL_FILE_SHARE_NOTICE_ML}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs font-bold text-slate-600">
            <span>❤️ 3 ഹൃദയങ്ങൾ · 17 വിങ്ങുകൾ · 🏆 സാക്ഷ്യപത്രം</span>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <button
                type="button"
                onClick={onOpenBadgeStudio}
                className="text-amber-700 hover:text-amber-900 underline underline-offset-4 font-extrabold cursor-pointer"
              >
                ഫോട്ടോ ബാഡ്ജ്
              </button>
              <button
                type="button"
                onClick={handleQuickShare}
                className="inline-flex items-center gap-1 text-slate-700 hover:text-emerald-900 underline underline-offset-4 font-extrabold cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>{shareCopied ? 'ലിങ്ക് കോപ്പി ചെയ്തു!' : 'ലിങ്ക് ഷെയർ ചെയ്യാം'}</span>
              </button>
              <button
                type="button"
                onClick={onOpenSupport}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-950 font-extrabold transition-colors cursor-pointer"
              >
                <span>🎁 ഒരു ഹദിയ നൽകാം</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
