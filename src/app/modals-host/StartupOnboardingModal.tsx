import React from 'react';
import cardGameWorldImg from '../../assets/images/card_game_world_1796807188577.jpg';
import cardStudyQuizImg from '../../assets/images/card_study_quiz_1796807188680.jpg';
import card2dClassicImg from '../../assets/images/card_2d_classic_1796807189401.jpg';
import cardQuizTrophyImg from '../../assets/images/card_quiz_trophy_1796807188825.jpg';
import { chooseStartupTrack } from '../../storage/prefs/appFeatureSettings';
import {
  hasChosenGraphicsMode,
  setGraphicsMode,
  setGraphicsQualityPref,
  useGraphicsQuality,
  type AppGraphicsMode,
} from '../../storage/prefs/graphicsModePrefs';
import { sound } from '../../audio/ui-sfx/sound';

export type StartupModalStep = 'path' | 'graphics' | 'mode';
export type StartupGameModeChoice = 'instant' | 'arena' | 'career' | 'free_roam';

export interface StartupOnboardingModalProps {
  isOpen: boolean;
  step: StartupModalStep;
  onChangeStep: (step: StartupModalStep) => void;
  onSelectStudyOnly: () => void;
  onSelectGameMode: (modeId: StartupGameModeChoice, titleMl: string) => void;
}

export const StartupOnboardingModal: React.FC<StartupOnboardingModalProps> = ({
  isOpen,
  step,
  onChangeStep,
  onSelectStudyOnly,
  onSelectGameMode,
}) => {
  const { badgeEn, badgeMl } = useGraphicsQuality();
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[135] bg-slate-950/82 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto overscroll-contain"
      role="dialog"
      aria-modal="true"
      aria-label="പഠന രീതി തിരഞ്ഞെടുക്കൂ"
    >
      <div className="max-w-lg w-full my-auto rounded-3xl border-2 border-amber-400 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
        <div className="bg-gradient-to-r from-emerald-950 via-emerald-900 to-teal-900 px-5 py-4 text-white border-b-2 border-amber-400">
          <p className="text-[11px] font-black text-amber-300 tracking-wide">
            {step === 'path'
              ? 'തുടങ്ങുന്നതിന് മുമ്പ് തിരഞ്ഞെടുക്കൂ'
              : step === 'graphics'
              ? 'ഘട്ടം 2 · ഗ്രാഫിക്സ് തിരഞ്ഞെടുക്കാം'
              : 'ഘട്ടം 3 · ഗെയിം മോഡ് തിരഞ്ഞെടുക്കാം'}
          </p>
          <h3 className="text-base sm:text-lg font-black mt-0.5 leading-snug">
            {step === 'path'
              ? 'എങ്ങനെ പഠിക്കാൻ ആഗ്രഹിക്കുന്നു?'
              : step === 'graphics'
              ? '3D വേണോ 2D ക്ലാസിക് വേണോ?'
              : 'ഏത് ഗെയിം മോഡിൽ തുടങ്ങാം?'}
          </h3>
          <p className="text-xs font-semibold text-emerald-100 mt-1 leading-relaxed">
            {step === 'path'
              ? 'ഗെയിം കളിച്ച് പഠിക്കണോ അതോ പാഠം വായിച്ച് ക്വിസ് മാത്രം ചെയ്യണോ എന്ന് തിരഞ്ഞെടുക്കൂ. പിന്നീട് സെറ്റിംഗ്സിൽ മാറ്റാം.'
              : step === 'graphics'
              ? 'നിങ്ങളുടെ ഫോണിന്റെ വേഗതയ്ക്ക് അനുസരിച്ച് 3D അല്ലെങ്കിൽ എളുപ്പമുള്ള 2D ക്ലാസിക് മോഡ് തിരഞ്ഞെടുക്കാം.'
              : 'സ്റ്റോറി മോഡ്, ക്വിക്ക് ഗെയിം മോഡ്, ക്വിസ് ഗെയിം എന്നിവയിൽ ഏതും തിരഞ്ഞെടുത്ത് തുടങ്ങാം.'}
          </p>
        </div>

        <div className="p-4 sm:p-5 space-y-3">
          {step === 'path' ? (
            <>
              <button
                type="button"
                onClick={() => {
                  sound.unlockAudio();
                  sound.playPop();
                  chooseStartupTrack('game_and_study');
                  if (!hasChosenGraphicsMode()) {
                    onChangeStep('graphics');
                  } else {
                    onChangeStep('mode');
                  }
                }}
                className="group relative overflow-hidden w-full rounded-2xl border-2 border-emerald-500 bg-emerald-950 text-white p-4 text-left transition-all cursor-pointer shadow-md"
              >
                <img
                  src={cardGameWorldImg}
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-28 group-hover:opacity-38 group-hover:scale-105 transition-all duration-300"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-r from-emerald-950/92 via-emerald-950/75 to-slate-950/60"
                />
                <div className="relative z-10 flex items-start gap-3.5">
                  <span className="w-12 h-12 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center text-2xl shrink-0 shadow-xs">
                    🎮
                  </span>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="text-sm sm:text-base font-black text-white">
                      ഗെയിം കളിച്ച് പഠിക്കാം
                    </p>
                    <p className="text-xs font-semibold text-emerald-100 leading-snug">
                      3D/2D ദൗത്യങ്ങൾ, പാഠങ്ങൾ, ക്വിസ് — കളിച്ചുകൊണ്ട് പഠിച്ച് സർട്ടിഫിക്കറ്റ് നേടാം.
                    </p>
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  sound.unlockAudio();
                  sound.playClick();
                  chooseStartupTrack('study_only');
                  onSelectStudyOnly();
                }}
                className="group relative overflow-hidden w-full rounded-2xl border-2 border-emerald-300 bg-white dark:bg-slate-800 text-emerald-950 dark:text-white p-4 text-left transition-all cursor-pointer shadow-sm hover:border-emerald-500"
              >
                <img
                  src={cardStudyQuizImg}
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-20 group-hover:opacity-30 group-hover:scale-105 transition-all duration-300"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-r from-white/94 via-white/84 to-emerald-50/75 dark:from-slate-900/94 dark:via-slate-900/82 dark:to-emerald-950/70"
                />
                <div className="relative z-10 flex items-start gap-3.5">
                  <span className="w-12 h-12 rounded-2xl bg-emerald-700 text-white flex items-center justify-center text-2xl shrink-0 shadow-xs">
                    📖
                  </span>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="text-sm sm:text-base font-black text-emerald-950 dark:text-emerald-100">
                      പാഠം വായിച്ച് ക്വിസ് ചെയ്യാം
                    </p>
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 leading-snug">
                      ഗെയിമുകളോ 2D/3D തിരഞ്ഞെടുപ്പോ ബോണസ് പോപ്പ്-അപ്പുകളോ ഇല്ലാതെ നേരിട്ട് പാഠങ്ങളും ക്വിസ്സും സർട്ടിഫിക്കറ്റും!
                    </p>
                  </div>
                </div>
              </button>
            </>
          ) : step === 'graphics' ? (
            <>
              <button
                type="button"
                onClick={() => {
                  sound.unlockAudio();
                  sound.playPop();
                  setGraphicsQualityPref('auto', true);
                  onChangeStep('mode');
                }}
                className="group relative overflow-hidden w-full rounded-2xl border-2 border-emerald-500 bg-emerald-950 text-white p-4 text-left transition-all cursor-pointer shadow-md"
              >
                <img
                  src={cardGameWorldImg}
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-28 group-hover:opacity-38 transition-opacity"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-r from-emerald-950/92 via-emerald-950/75 to-slate-950/60"
                />
                <div className="relative z-10 flex items-start gap-3.5">
                  <span className="w-12 h-12 rounded-2xl bg-emerald-600 text-amber-300 flex items-center justify-center text-2xl shrink-0 shadow-xs">
                    ⚡
                  </span>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="text-sm sm:text-base font-black text-white">
                      സ്മാർട്ട് ഓട്ടോ-ഡിറ്റക്റ്റ് ({badgeEn})
                    </p>
                    <p className="text-xs font-semibold text-emerald-100 leading-snug">
                      {badgeMl} — ഉപകരണത്തിന് അനുയോജ്യമായ മികച്ച 3D/2D ഗ്രാഫിക്സ് സ്വയം തിരഞ്ഞെടുക്കുന്നു (സെറ്റിംഗ്സിൽ എപ്പോൾ വേണമെങ്കിലും മാറ്റാം).
                    </p>
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  sound.unlockAudio();
                  sound.playPop();
                  setGraphicsMode('2d' as AppGraphicsMode);
                  onChangeStep('mode');
                }}
                className="group relative overflow-hidden w-full rounded-2xl border-2 border-amber-400 bg-white dark:bg-slate-800 text-slate-950 dark:text-white p-4 text-left transition-all cursor-pointer shadow-sm"
              >
                <img
                  src={card2dClassicImg}
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-22 group-hover:opacity-32 transition-opacity"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-r from-white/94 via-white/84 to-amber-50/75 dark:from-slate-900/94 dark:via-slate-900/82 dark:to-amber-950/65"
                />
                <div className="relative z-10 flex items-start gap-3.5">
                  <span className="w-12 h-12 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center text-2xl shrink-0 shadow-xs">
                    🚐
                  </span>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="text-sm sm:text-base font-black text-slate-950 dark:text-amber-100">
                      2D ക്ലാസിക് മോഡ് (എളുപ്പവും വേഗതയും)
                    </p>
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 leading-snug">
                      സാധാരണ ഫോണുകൾക്കും എളുപ്പമുള്ള കളിക്കും — ക്ലാസിക് 2D ഗെയിമുകളും ലളിത ക്വിസ്സും.
                    </p>
                  </div>
                </div>
              </button>
            </>
          ) : (
            <div className="space-y-2.5">
              {(
                [
                  {
                    id: 'instant' as const,
                    title: 'Quick Play · ക്വിക്ക് പ്ലേ (5-മിനിറ്റ് ചലഞ്ചുകൾ)',
                    subtitle: 'വേഗത്തിലുള്ള 3D/2D ഡ്രൈവിംഗ് & റെസ്ക്യൂ മിനി-ഗെയിമുകൾ',
                    emoji: '⚡',
                    img: card2dClassicImg,
                    dark: false,
                  },
                  {
                    id: 'arena' as const,
                    title: 'Knowledge Quiz · നോളജ് ക്വിസ്',
                    subtitle: 'വിജ്ഞാന മത്സരങ്ങളും സാമൂഹിക പാഠ്യ ക്വിസ്സുകളും',
                    emoji: '🏆',
                    img: cardQuizTrophyImg,
                    dark: false,
                  },
                  {
                    id: 'career' as const,
                    title: 'Career & Story Missions · കരിയർ & സ്റ്റോറി',
                    subtitle: 'മദ്രസ ജീപ്പ് -> പൂന്തോട്ടം -> ആംബുലൻസ് -> JCB -> പ്രളയ രക്ഷാദൗത്യം',
                    emoji: '📖',
                    img: cardGameWorldImg,
                    dark: true,
                  },
                  {
                    id: 'free_roam' as const,
                    title: 'Open-World Free Roam · ഓപ്പൺ വേൾഡ് ഫ്രീ റോം',
                    subtitle: 'നഗരം, ഗ്രാമം, കനാൽ, നദി & കടൽ സ്വതന്ത്ര സഞ്ചാരവും ഓപ്ഷണൽ മിഷനുകളും',
                    emoji: '🗺️',
                    img: cardGameWorldImg,
                    dark: true,
                  },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    sound.unlockAudio();
                    sound.playPop();
                    onSelectGameMode(item.id, item.title);
                  }}
                  className={`group relative overflow-hidden w-full rounded-2xl border-2 p-3.5 text-left transition-all cursor-pointer shadow-sm ${
                    item.dark
                      ? 'border-emerald-500 bg-emerald-950 text-white'
                      : 'border-amber-300 bg-white dark:bg-slate-800 text-slate-950 dark:text-white'
                  }`}
                >
                  <img
                    src={item.img}
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-25 group-hover:opacity-35 transition-opacity"
                  />
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-0 ${
                      item.dark
                        ? 'bg-gradient-to-r from-emerald-950/92 via-emerald-950/75 to-slate-950/60'
                        : 'bg-gradient-to-r from-white/94 via-white/84 to-amber-50/75 dark:from-slate-900/94 dark:via-slate-900/82 dark:to-slate-900/65'
                    }`}
                  />
                  <div className="relative z-10 flex items-center gap-3">
                    <span
                      className={`w-11 h-11 rounded-2xl flex items-center justify-center text-xl shrink-0 shadow-xs ${
                        item.dark ? 'bg-amber-400 text-slate-950' : 'bg-emerald-700 text-white'
                      }`}
                    >
                      {item.emoji}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-black">{item.title}</p>
                      <p
                        className={`text-xs font-semibold leading-snug ${
                          item.dark ? 'text-emerald-100' : 'text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {item.subtitle}
                      </p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
