import React, { useEffect, useState } from 'react';
import { Award, BookOpen, Check, Share2, X } from 'lucide-react';
import { WhatsAppBrandSvg } from '../../ui/artwork/WhatsAppBrandSvg';
import {
  GeometricSpotlightPointer,
  isSpotlightTutorialLesson,
} from '../../ui/onboarding/SpotlightTutorialKit';
import { GoldCoinSvg, SilverCoinSvg } from '../../ui/artwork/CurrencyIcons';
import { LessonStorylineCard } from '../../education/lessons/lessonStorylines';
import { ANTI_INFLATION_CAPS, useEcosystem } from '../../storage/ecosystemStore';
import { useLessonFlow } from '../../utils/lessonFlowContext';
import { ALL_LESSONS } from '../../utils/lessonTracker';
import {
  copyLessonShareLink,
  getLessonShareUrl,
  getWhatsAppShareHref,
  isLocalFileProtocol,
  LOCAL_FILE_SHARE_NOTICE_ML,
} from '../../utils/shareLink';
import { sound } from '../../audio/ui-sfx/sound';

export interface LessonWorkspaceFrameProps {
  completedCount: number;
  totalLessons: number;
  isPreviewMode?: boolean;
  devUnlocked?: boolean;
  nextSequentialLesson?: { number: number; id: string; title: string; emoji: string } | null;
  onReturnToMyProgress?: () => void;
  children: React.ReactNode;
}

export const LessonWorkspaceFrame: React.FC<LessonWorkspaceFrameProps> = ({
  completedCount,
  totalLessons,
  isPreviewMode = false,
  devUnlocked = false,
  nextSequentialLesson = null,
  onReturnToMyProgress,
  children,
}) => {
  const {
    activeLessonId,
    learningMode,
    lessonViewStep,
    goToPlayStep,
    goToStudyStep,
    hasGameOnPage,
    isGameDone,
  } = useLessonFlow();
  const { state: ecoState, transactCurrency, authorizeLessonShareLink } = useEcosystem();
  const currentGameDone = isGameDone(activeLessonId);
  const [lessonCopied, setLessonCopied] = useState(false);
  const [shareBoxOpen, setShareBoxOpen] = useState(false);
  const [shareAuthorizedMode, setShareAuthorizedMode] = useState<'link' | 'official_card' | null>(
    null
  );
  const [shareNotice, setShareNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [shareCooldownSec, setShareCooldownSec] = useState(0);
  const [skipTries, setSkipTries] = useState(0);
  const [skipBypassed, setSkipBypassed] = useState(false);
  const [skipWarn, setSkipWarn] = useState<string | null>(null);
  const lessonIdx = ALL_LESSONS.findIndex((l) => l.id === activeLessonId);
  const activeLesson = lessonIdx >= 0 ? ALL_LESSONS[lessonIdx] : null;
  const progressPct = Math.round((completedCount / Math.max(1, totalLessons)) * 100);
  const lessonShareUrl = activeLesson ? getLessonShareUrl(activeLesson.id) : '';
  const isLessonShareAlreadyPaid = Boolean(
    activeLesson && (ecoState.progression.paidShareLessonIds ?? []).includes(activeLesson.id)
  );

  const canEnterStudyFreely =
    learningMode === 'study' ||
    currentGameDone ||
    devUnlocked ||
    skipBypassed ||
    ecoState.inventory.freeRoamStageUnlocked;

  /** Spotlight Interactive Tutorial active strictly on Lessons 1 & 2; auto-disabled from Lesson 3 onward */
  const spotlightTutorialOn = isSpotlightTutorialLesson(activeLessonId);
  const spotlightProceedToStudy =
    spotlightTutorialOn && currentGameDone && lessonViewStep === 'play' && hasGameOnPage;

  useEffect(() => {
    setShareBoxOpen(false);
    setShareAuthorizedMode(null);
    setShareNotice(null);
    setLessonCopied(false);
    setSkipTries(0);
    setSkipBypassed(false);
    setSkipWarn(null);
  }, [activeLessonId]);

  useEffect(() => {
    if (!shareBoxOpen) return;
    const computeRemaining = () => {
      const elapsed = Date.now() - (ecoState.progression.lastLessonShareAt || 0);
      if (elapsed >= ANTI_INFLATION_CAPS.LESSON_SHARE_COOLDOWN_MS) return 0;
      return Math.max(
        0,
        Math.ceil((ANTI_INFLATION_CAPS.LESSON_SHARE_COOLDOWN_MS - elapsed) / 1000)
      );
    };
    setShareCooldownSec(computeRemaining());
    const id = window.setInterval(() => {
      setShareCooldownSec(computeRemaining());
    }, 1000);
    return () => window.clearInterval(id);
  }, [shareBoxOpen, ecoState.progression.lastLessonShareAt]);

  useEffect(() => {
    if (!spotlightProceedToStudy) return;
    const timer = window.setTimeout(() => {
      const ctaEl = document.querySelector<HTMLElement>('[data-spotlight-study-cta="true"]');
      if (ctaEl) {
        ctaEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 1150);
    return () => window.clearTimeout(timer);
  }, [spotlightProceedToStudy]);

  const handleRequestStudyStep = () => {
    sound.unlockAudio();
    if (canEnterStudyFreely) {
      sound.playClick();
      setSkipWarn(null);
      goToStudyStep();
      return;
    }
    const nextTries = skipTries + 1;
    setSkipTries(nextTries);
    sound.playError();
    const skipSilver = ANTI_INFLATION_CAPS.GAME_SKIP_SILVER;
    const skipGold = ANTI_INFLATION_CAPS.GAME_SKIP_GOLD;
    if (nextTries < 2) {
      setSkipWarn(
        `🎮 ആദ്യം ഈ ചെറിയ ഗെയിം കളിച്ചു പൂർത്തിയാക്കൂ! (2 ശ്രമത്തിന് ശേഷം ${skipSilver} വെള്ളി അല്ലെങ്കിൽ ${skipGold} സ്വർണ്ണം നൽകി സ്കിപ്പ് ചെയ്യാം, അല്ലെങ്കിൽ മുകളിൽ 📖 പാഠം മോഡ് തിരഞ്ഞെടുക്കാം)`
      );
    } else {
      setSkipWarn(
        `🪙 ഗെയിം പൂർത്തിയാക്കാതെ മുന്നോട്ട് പോകാൻ താഴത്തെ "${skipSilver} വെള്ളി" അല്ലെങ്കിൽ "${skipGold} സ്വർണ്ണം" സ്കിപ്പ് ബട്ടൺ ഉപയോഗിക്കാം.`
      );
    }
  };

  const handlePaidSkip = (currency: 'silver' | 'gold') => {
    sound.unlockAudio();
    const skipSilver = ANTI_INFLATION_CAPS.GAME_SKIP_SILVER;
    const skipGold = ANTI_INFLATION_CAPS.GAME_SKIP_GOLD;
    const res =
      currency === 'silver'
        ? transactCurrency({
            action: 'skip_minigame_40s',
            deltaSilver: -skipSilver,
            meta: activeLessonId,
          })
        : transactCurrency({
            action: 'skip_minigame_gold',
            deltaGold: -skipGold,
            meta: activeLessonId,
          });
    if (!res.ok) {
      sound.playError();
      setSkipWarn(
        currency === 'silver'
          ? `⚠️ സ്കിപ്പ് ചെയ്യാൻ ${skipSilver} വെള്ളി നാണയം ആവശ്യമാണ് (കയ്യിലുള്ളത്: ${ecoState.wallet.silver}). ഗെയിം കളിച്ചു പൂർത്തിയാക്കാം!`
          : `⚠️ സ്കിപ്പ് ചെയ്യാൻ ${skipGold} സ്വർണ്ണ നാണയം ആവശ്യമാണ് (കയ്യിലുള്ളത്: ${ecoState.wallet.gold}). ഗെയിം കളിച്ചു പൂർത്തിയാക്കാം!`
      );
      return;
    }
    sound.playUnlock();
    setSkipBypassed(true);
    setSkipWarn(null);
    goToStudyStep();
  };

  const handleToggleShareDrawer = () => {
    if (!activeLesson) return;
    sound.unlockAudio();
    sound.playClick();
    setShareBoxOpen((prev) => !prev);
  };

  const handleAuthorizeLessonShare = (
    mode: 'link' | 'official_card',
    payWith: 'silver' | 'gold' = 'silver'
  ) => {
    if (!activeLesson) return;
    sound.unlockAudio();
    const res = authorizeLessonShareLink(activeLesson.id, mode, payWith);
    if (!res.ok) {
      sound.playError();
      if (res.cooldownRemainingSec) setShareCooldownSec(res.cooldownRemainingSec);
      setShareNotice({ ok: false, text: res.message });
      return;
    }
    sound.playUnlock();
    setShareAuthorizedMode(mode);
    setShareNotice({ ok: true, text: res.message });
  };

  const handleCopyAuthorizedLink = async () => {
    if (!activeLesson) return;
    sound.unlockAudio();
    const ok = await copyLessonShareLink(activeLesson.id);
    if (ok) {
      sound.playSuccess(2);
      setLessonCopied(true);
      window.setTimeout(() => setLessonCopied(false), 2400);
    }
  };

  const handleNativeShareAuthorized = async () => {
    if (!activeLesson || isLocalFileProtocol()) return;
    const url = getLessonShareUrl(activeLesson.id);
    const shareText =
      shareAuthorizedMode === 'official_card'
        ? `🏅 ഒഫീഷ്യൽ പാഠം കാർഡ് · പാഠം ${lessonIdx + 1}/${totalLessons}: ${activeLesson.title} — SKSSF ഗൈഡ് ഗെയിമിൽ പഠിക്കൂ!`
        : `പാഠം ${lessonIdx + 1}: ${activeLesson.title} — SKSSF ഗൈഡ് ഗെയിമിൽ കളിച്ചു പഠിക്കൂ!`;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `SKSSF ഗൈഡ് ഗെയിം — ${activeLesson.title}`,
          text: shareText,
          url,
        });
        return;
      } catch {
        // Fallback to copy
      }
    }
    await handleCopyAuthorizedLink();
  };

  return (
    <div className="space-y-4">
      {/* Guest Preview Banner when viewing a locked lesson via a shared direct link (Earned Mastery Guard) */}
      {isPreviewMode && activeLesson && (
        <div className="rounded-2xl border-2 border-amber-400 bg-gradient-to-r from-amber-50 via-white to-emerald-50 px-4 py-3 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="min-w-0 space-y-1">
            <p className="text-xs font-black text-amber-900">
              🔗 ഷെയർ ലിങ്ക് പ്രിവ്യൂ (പരിശീലന മോഡ്) · പാഠം {lessonIdx + 1}/{totalLessons}
            </p>
            <p className="text-xs font-semibold text-slate-700 leading-relaxed">
              ഈ പാഠം ഇപ്പോൾ വായിക്കാനും ഗെയിമും ക്വിസും പരീക്ഷിക്കാനും സാധിക്കും. എന്നാൽ യഥാർത്ഥ XP, ലെവൽ പുരോഗതി,
              സാക്ഷ്യപത്രം, Leaderboard യോഗ്യത (Earned Mastery) എന്നിവ ലഭിക്കാൻ മുമ്പത്തെ പാഠങ്ങൾ ക്രമമായി
              {nextSequentialLesson
                ? ` പാഠം ${nextSequentialLesson.number} (${nextSequentialLesson.title}) മുതൽ പൂർത്തിയാക്കേണ്ടതുണ്ട്.`
                : ' പൂർത്തിയാക്കേണ്ടതുണ്ട്.'}
            </p>
          </div>
          {onReturnToMyProgress && nextSequentialLesson && (
            <button
              type="button"
              onClick={() => {
                sound.unlockAudio();
                sound.playClick();
                onReturnToMyProgress();
              }}
              className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black text-center sm:whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
            >
              {nextSequentialLesson.emoji} പാഠം {nextSequentialLesson.number} മുതൽ തുടരാം →
            </button>
          )}
        </div>
      )}

      {/* Compact Lesson Progress & 2-Step Indicator Strip */}
      {activeLesson && (
        <div className="relative isolate rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-2xs space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0 flex-1 flex items-center gap-2">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 tabular-nums min-w-0">
                <span className="font-extrabold text-emerald-700 shrink-0">
                  പാഠം {lessonIdx + 1}/{totalLessons}
                </span>
                <span aria-hidden="true">·</span>
                <span className="truncate">{activeLesson.title}</span>
              </div>
              <button
                type="button"
                onClick={handleToggleShareDrawer}
                aria-label="ഈ പാഠത്തിന്റെ ലിങ്ക് ഷെയർ ചെയ്യാം"
                aria-expanded={shareBoxOpen}
                title={lessonCopied ? 'ലിങ്ക് കോപ്പി ചെയ്തു!' : 'ഈ പാഠം ഷെയർ ചെയ്യാം'}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[10px] font-extrabold transition-colors shrink-0 cursor-pointer ${
                  shareBoxOpen
                    ? 'border-emerald-400 bg-emerald-50 text-emerald-900'
                    : 'border-slate-200 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300 text-slate-600 hover:text-emerald-800'
                }`}
              >
                {lessonCopied ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-700" />
                    <span className="text-emerald-800">കോപ്പി ചെയ്തു</span>
                  </>
                ) : (
                  <>
                    <Share2 className="w-3 h-3" />
                    <span className="hidden sm:inline">ഷെയർ</span>
                  </>
                )}
              </button>
            </div>

            {/* Interactive 2-Step Segmented Switcher */}
            {hasGameOnPage && (
              <div
                className="inline-flex items-center gap-1 p-0.5 rounded-xl bg-slate-100 border border-slate-200 shrink-0"
                role="tablist"
                aria-label="പാഠത്തിന്റെ ഘട്ടങ്ങൾ"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={lessonViewStep === 'play'}
                  onClick={() => {
                    sound.unlockAudio();
                    sound.playClick();
                    goToPlayStep();
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    lessonViewStep === 'play'
                      ? 'bg-emerald-700 text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  1. ഗെയിം
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={lessonViewStep === 'study'}
                  onClick={handleRequestStudyStep}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    lessonViewStep === 'study'
                      ? 'bg-amber-400 text-slate-950 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  2. പാഠം + ക്വിസ് {!canEnterStudyFreely && '🔒'}
                </button>
              </div>
            )}
          </div>

          {shareBoxOpen && lessonShareUrl && (
            <div className="space-y-2.5 pt-2 border-t border-slate-100">
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-0.5">
                  <p className="text-xs font-black text-emerald-950">
                    🔗 പാഠം ലിങ്ക് ഷെയർ (സ്പാം-സുരക്ഷിത സംവിധാനം)
                  </p>
                  <p className="text-[11px] font-semibold text-slate-600 leading-snug">
                    ലിങ്ക് വഴി തുറക്കുന്നവർക്ക് ഈ പാഠം വായിച്ച് പരിശീലിക്കാം; യഥാർത്ഥ സർട്ടിഫിക്കറ്റും ലീഡർബോർഡും ക്രമമായി പഠിക്കുമ്പോഴേ ലഭിക്കൂ.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShareBoxOpen(false)}
                  aria-label="അടയ്ക്കുക"
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {shareCooldownSec > 0 && (
                <div className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-[11px] font-extrabold text-amber-950">
                  ⏳ തുടർച്ചയായ ലിങ്ക് ഷെയറിംഗ് തടയാൻ {shareCooldownSec} സെക്കൻഡ് കാത്തിരിക്കുക.
                </div>
              )}

              {shareNotice && (
                <div
                  className={`rounded-xl border px-3 py-1.5 text-[11px] font-extrabold ${
                    shareNotice.ok
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                      : 'bg-rose-50 border-rose-300 text-rose-950'
                  }`}
                >
                  {shareNotice.text}
                </div>
              )}

              {/* Option 1 & Option 2: Coin Fee Authorization */}
              {!shareAuthorizedMode && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5 space-y-2">
                    <div>
                      <p className="text-[11px] font-black text-slate-900">
                        🔗 സാധാരണ പാഠം ലിങ്ക്
                      </p>
                      <p className="text-[10px] font-bold text-slate-600">
                        {isLessonShareAlreadyPaid
                          ? '✅ ആദ്യ ഫീസ് അടച്ച പാഠം — വീണ്ടും ഷെയർ ചെയ്യാം'
                          : `ആദ്യ തവണ മാത്രം: 🪙 ${ANTI_INFLATION_CAPS.LESSON_SHARE_FIRST_SILVER} വെള്ളി (കൈവശം: ${ecoState.wallet.silver})`}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={shareCooldownSec > 0}
                      onClick={() => handleAuthorizeLessonShare('link', 'silver')}
                      className="w-full min-h-[36px] px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-200 disabled:text-slate-500 text-white text-[11px] font-black cursor-pointer disabled:cursor-not-allowed"
                    >
                      {isLessonShareAlreadyPaid
                        ? '🔗 പാഠം ലിങ്ക് തുറക്കാം'
                        : `🪙 ${ANTI_INFLATION_CAPS.LESSON_SHARE_FIRST_SILVER} വെള്ളി → ലിങ്ക് തുറക്കാം`}
                    </button>
                  </div>

                  <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-2.5 space-y-2">
                    <div>
                      <p className="text-[11px] font-black text-amber-950 flex items-center gap-1">
                        <Award className="w-3.5 h-3.5 text-amber-700" />
                        <span>ഒഫീഷ്യൽ ഷെയർ കാർഡ്</span>
                      </p>
                      <p className="text-[10px] font-bold text-amber-900">
                        🥇 {ANTI_INFLATION_CAPS.OFFICIAL_SHARE_CARD_GOLD} സ്വർണ്ണം അല്ലെങ്കിൽ 🪙{' '}
                        {ANTI_INFLATION_CAPS.OFFICIAL_SHARE_CARD_SILVER} വെള്ളി (10:1)
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        disabled={shareCooldownSec > 0}
                        onClick={() => handleAuthorizeLessonShare('official_card', 'gold')}
                        className="min-h-[36px] px-2 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:bg-slate-200 disabled:text-slate-500 text-slate-950 text-[10px] font-black cursor-pointer disabled:cursor-not-allowed"
                      >
                        🥇 {ANTI_INFLATION_CAPS.OFFICIAL_SHARE_CARD_GOLD} സ്വർണ്ണം (
                        {ecoState.wallet.gold})
                      </button>
                      <button
                        type="button"
                        disabled={shareCooldownSec > 0}
                        onClick={() => handleAuthorizeLessonShare('official_card', 'silver')}
                        className="min-h-[36px] px-2 py-1.5 rounded-lg bg-white hover:bg-amber-100 disabled:bg-slate-200 disabled:text-slate-500 border border-amber-300 text-amber-950 text-[10px] font-black cursor-pointer disabled:cursor-not-allowed"
                      >
                        🪙 {ANTI_INFLATION_CAPS.OFFICIAL_SHARE_CARD_SILVER} വെള്ളി (
                        {ecoState.wallet.silver})
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Authorized Share Link & Official Card Actions */}
              {shareAuthorizedMode && (
                <div className="space-y-2">
                  {shareAuthorizedMode === 'official_card' && (
                    <div className="rounded-xl border-2 border-amber-300 bg-gradient-to-r from-emerald-950 via-emerald-900 to-teal-900 p-3 text-white space-y-1">
                      <p className="text-[10px] font-extrabold text-amber-300">
                        🏅 SKSSF ഗൈഡ് ഗെയിം · ഒഫീഷ്യൽ പാഠം ഷെയർ കാർഡ്
                      </p>
                      <p className="text-xs font-black">
                        പാഠം {lessonIdx + 1}/{totalLessons}: {activeLesson.title}
                      </p>
                      <p className="text-[10px] font-semibold text-emerald-100">
                        വിജ്ഞാനം · വിനയം · സേവനം — ഈ ലിങ്ക് വഴി നേരിട്ട് പാഠം വായിക്കാം!
                      </p>
                    </div>
                  )}

                  {isLocalFileProtocol() && (
                    <p className="text-[11px] font-bold text-amber-950 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 leading-snug">
                      {LOCAL_FILE_SHARE_NOTICE_ML}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-1.5">
                    <input
                      type="text"
                      readOnly
                      value={lessonShareUrl}
                      onFocus={(e) => e.currentTarget.select()}
                      aria-label="പാഠത്തിന്റെ ഡയറക്ട് ലിങ്ക്"
                      className="flex-1 min-w-[160px] px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-700"
                    />
                    <button
                      type="button"
                      onClick={handleCopyAuthorizedLink}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-black cursor-pointer whitespace-nowrap"
                    >
                      {lessonCopied ? '✓ കോപ്പി ചെയ്തു' : '📋 കോപ്പി'}
                    </button>
                    {!isLocalFileProtocol() &&
                      typeof navigator !== 'undefined' &&
                      typeof navigator.share === 'function' && (
                        <button
                          type="button"
                          onClick={handleNativeShareAuthorized}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-black cursor-pointer whitespace-nowrap"
                        >
                          📤 ഷെയർ
                        </button>
                      )}
                    <a
                      href={getWhatsAppShareHref(
                        shareAuthorizedMode === 'official_card'
                          ? `🏅 ഒഫീഷ്യൽ പാഠം കാർഡ് · പാഠം ${lessonIdx + 1}/${totalLessons}: ${activeLesson.title} — SKSSF ഗൈഡ് ഗെയിമിൽ പഠിക്കൂ!`
                          : `പാഠം ${lessonIdx + 1}: ${activeLesson.title} — SKSSF ഗൈഡ് ഗെയിമിൽ പഠിക്കൂ!`,
                        lessonShareUrl
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1.5 rounded-lg bg-[#25D366] hover:bg-[#1ebe5d] text-slate-950 text-[11px] font-black inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      <WhatsAppBrandSvg variant="glyph" className="w-3.5 h-3.5 shrink-0" />
                      <span>WhatsApp</span>
                    </a>
                  </div>
                </div>
              )}

              <p className="text-[10px] font-semibold text-slate-500">
                💡 സ്വന്തം നേട്ടങ്ങളും ബാഡ്ജുകളും പ്രൊഫൈലിൽ നിന്നോ കമ്മ്യൂണിറ്റിയിൽ നിന്നോ ഓപ്ഷണലായി പങ്കുവെക്കാം.
              </p>
            </div>
          )}

          <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
            <div
              style={{
                width: `${Math.max(
                  progressPct,
                  isPreviewMode
                    ? 0
                    : Math.round(((lessonIdx + 1) / Math.max(1, totalLessons)) * 100) * 0.25
                )}%`,
              }}
              className="h-full bg-gradient-to-r from-emerald-600 to-amber-400 transition-all duration-300"
            />
          </div>
        </div>
      )}

      {/* Screen 1 ('play'): Item 1 — Compact Storyline Card at the top */}
      {lessonViewStep === 'play' && hasGameOnPage && (
        <LessonStorylineCard lessonId={activeLessonId} />
      )}

      {/* Active View Content:
          - On 'play': Renders ONLY the Game (Item 2)
          - On 'study': Renders ONLY Lesson (Item 1) + Quiz (Item 2) */}
      {children}

      {/* Screen 1 ('play'): Clean Bottom Bar with Anti-Skip Protection & Lesson 1-2 Spotlight Guide */}
      {lessonViewStep === 'play' && hasGameOnPage && (
        <div
          data-spotlight-study-cta="true"
          className={`rounded-2xl border-2 px-4 py-3 space-y-2.5 transition-all ${
            spotlightProceedToStudy
              ? 'border-amber-400 bg-gradient-to-r from-amber-50 via-white to-emerald-50 shadow-[0_0_24px_rgba(251,191,36,0.45)] ring-4 ring-amber-300/60'
              : 'border-emerald-200 bg-white shadow-2xs'
          }`}
        >
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5">
            <p className="text-xs font-bold text-slate-700 text-center sm:text-left">
              {canEnterStudyFreely
                ? 'ഗെയിം പൂർത്തിയായി! ഇനി പാഠവും ക്വിസ്സും തുറന്ന് മുന്നോട്ട് പോകാം.'
                : 'ആദ്യം മുകളിലെ ചെറിയ ഗെയിം കളിച്ചു പൂർത്തിയാക്കാം!'}
            </p>
            <div className="relative flex flex-wrap items-center justify-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={handleRequestStudyStep}
                className={`relative w-full sm:w-auto min-h-[46px] px-5 py-2.5 rounded-xl font-black text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer shrink-0 ${
                  spotlightProceedToStudy
                    ? 'bg-gradient-to-b from-amber-300 via-amber-400 to-amber-500 text-slate-950 border-2 border-amber-700 shadow-lg ring-4 ring-amber-300/80'
                    : canEnterStudyFreely
                    ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 border border-amber-500 shadow-xs'
                    : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-300'
                }`}
              >
                <BookOpen className="w-4 h-4 shrink-0" />
                <span>
                  {canEnterStudyFreely ? 'പാഠത്തിലേക്ക് പോകാം · ക്വിസ്' : 'പാഠത്തിലേക്ക് (ഗെയിം ആദ്യം)'}
                </span>
                {spotlightProceedToStudy && (
                  <GeometricSpotlightPointer direction="left" compact className="ml-1" />
                )}
              </button>
              {!canEnterStudyFreely && skipTries >= 2 && (
                <div className="flex flex-wrap items-center justify-center gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => handlePaidSkip('silver')}
                    className="flex-1 sm:flex-initial min-h-[44px] px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-900 text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <SilverCoinSvg className="w-4 h-4 shrink-0" />
                    <span>
                      {ANTI_INFLATION_CAPS.GAME_SKIP_SILVER} വെള്ളി (കയ്യിലുള്ളത്:{' '}
                      {ecoState.wallet.silver})
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePaidSkip('gold')}
                    className="flex-1 sm:flex-initial min-h-[44px] px-3 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-950 text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <GoldCoinSvg className="w-4 h-4 shrink-0" />
                    <span>
                      {ANTI_INFLATION_CAPS.GAME_SKIP_GOLD} സ്വർണ്ണം (കയ്യിലുള്ളത്:{' '}
                      {ecoState.wallet.gold})
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>
          {skipWarn && (
            <p className="text-xs font-extrabold text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 text-center sm:text-left">
              {skipWarn}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
