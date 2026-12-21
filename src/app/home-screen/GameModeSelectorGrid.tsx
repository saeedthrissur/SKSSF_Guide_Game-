import React from 'react';
import { BookOpen, Compass, Gift, HelpCircle, Trophy, Volume2, VolumeX, Zap } from 'lucide-react';
import { ALL_LESSONS } from '../../utils/lessonTracker';
import { sound } from '../../audio/ui-sfx/sound';
import { TopWalletButton } from '../../ui/artwork/CurrencyIcons';
import { ModeAwareHeaderModeSwitch } from '../navigation';
import cardGameWorldImg from '../../assets/images/card_game_world_1796807188577.jpg';
import cardStudyQuizImg from '../../assets/images/card_study_quiz_1796807188680.jpg';
import card2dClassicImg from '../../assets/images/card_2d_classic_1796807189401.jpg';
import cardQuizTrophyImg from '../../assets/images/card_quiz_trophy_1796807188825.jpg';

export type GameSubTabId = 'lessons' | 'career' | 'instant' | 'arena' | 'free_roam';

export interface GameModeSelectorGridProps {
  xp: number;
  coinsRewardsEnabled: boolean;
  quizzesEnabled: boolean;
  studyOnlyTrack: boolean;
  muted: boolean;
  canonicalCompletedCount: number;
  gameSubTab: GameSubTabId;
  onChangeGameSubTab: (next: GameSubTabId | ((cur: GameSubTabId) => GameSubTabId)) => void;
  onOpenWallet: () => void;
  onOpenLuckyVault: () => void;
  onToggleSound: () => void;
  onOpenHelpFaq?: () => void;
}

export const GameModeSelectorGrid: React.FC<GameModeSelectorGridProps> = ({
  xp,
  coinsRewardsEnabled,
  quizzesEnabled,
  studyOnlyTrack,
  muted,
  canonicalCompletedCount,
  gameSubTab,
  onChangeGameSubTab,
  onOpenWallet,
  onOpenLuckyVault,
  onToggleSound,
  onOpenHelpFaq,
}) => {
  return (
    <>
      {/* Game-Scoped Utility Bar: Wallet · Lucky Vault · Play/Study Switch · Sound */}
      <div
        data-tour-target="game-quickbar"
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 py-1.5 sm:px-3 sm:py-2 flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 shadow-2xs"
      >
        <div className="flex items-center gap-1.5 flex-wrap">
          {coinsRewardsEnabled && (
            <>
              <TopWalletButton xp={xp} onOpenWallet={onOpenWallet} />
              <button
                type="button"
                onClick={() => {
                  sound.unlockAudio();
                  sound.playClick();
                  onOpenLuckyVault();
                }}
                className="min-h-[38px] px-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Gift className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                <span>ലക്കി വോൾട്ട്</span>
              </button>
            </>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <ModeAwareHeaderModeSwitch />
          {onOpenHelpFaq && (
            <button
              type="button"
              onClick={() => {
                sound.unlockAudio();
                sound.playClick();
                onOpenHelpFaq();
              }}
              aria-label="സഹായം & FAQ"
              className="min-h-[36px] sm:min-h-[40px] px-2.5 rounded-xl border border-sky-200 dark:border-sky-800 bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/60 dark:hover:bg-sky-900/70 text-sky-900 dark:text-sky-100 text-[11px] font-black inline-flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5 text-sky-700 dark:text-sky-300 shrink-0" />
              <span>FAQ</span>
            </button>
          )}
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={muted ? 'ശബ്ദം ഓൺ' : 'ശബ്ദം മ്യൂട്ട്'}
            className="inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 shrink-0 cursor-pointer"
          >
            {muted ? (
              <VolumeX className="w-4 h-4 text-slate-500" />
            ) : (
              <Volume2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
            )}
          </button>
        </div>
      </div>

      {/* First Page Mode Selector: 3/4 Visual Cards with Subtle Shaded Matching Art (or Clean Study-Only Strip) */}
      {studyOnlyTrack ? (
        <div
          data-tour-target="play-game-cta"
          className="relative overflow-hidden rounded-2xl border-2 border-emerald-300 bg-white dark:bg-slate-900 p-3.5 sm:p-4 shadow-2xs"
        >
          <img
            src={cardStudyQuizImg}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-15"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-white/95 via-white/88 to-emerald-50/80 dark:from-slate-900/95 dark:via-slate-900/88 dark:to-emerald-950/75"
          />
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-2.5">
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-black text-emerald-950 dark:text-emerald-200">
                📖 പാഠവും ക്വിസ്സും മാത്രം ({canonicalCompletedCount}/{ALL_LESSONS.length})
              </p>
              <p className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                ഗെയിമുകൾ ഇല്ലാതെ നേരിട്ട് പാഠം വായിച്ച് ക്വിസ് വിജയിച്ച് സർട്ടിഫിക്കറ്റ് നേടാം.
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {quizzesEnabled && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    onChangeGameSubTab((cur) => (cur === 'arena' ? 'lessons' : 'arena'));
                  }}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-black border cursor-pointer ${
                    gameSubTab === 'arena'
                      ? 'bg-amber-400 text-slate-950 border-amber-500'
                      : 'bg-emerald-700 text-white border-emerald-800'
                  }`}
                >
                  {gameSubTab === 'arena' ? '📖 പാഠങ്ങളിലേക്ക്' : '🏆 ക്വിസ് ഗെയിം'}
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className={`grid gap-2 ${quizzesEnabled ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'}`}>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onChangeGameSubTab('instant');
            }}
            className={`group relative overflow-hidden min-h-[82px] p-2.5 sm:p-3 rounded-2xl border-2 text-left flex flex-col justify-between transition-all cursor-pointer shadow-xs ${
              gameSubTab === 'instant'
                ? 'border-amber-500 ring-2 ring-amber-400/50 bg-slate-950 text-white'
                : 'border-amber-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-950 dark:text-amber-100 hover:border-amber-400'
            }`}
          >
            <img
              src={card2dClassicImg}
              alt=""
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 ${
                gameSubTab === 'instant' ? 'opacity-30' : 'opacity-18'
              }`}
            />
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 ${
                gameSubTab === 'instant'
                  ? 'bg-gradient-to-t from-slate-950/92 via-slate-950/72 to-amber-950/50'
                  : 'bg-gradient-to-t from-white/94 via-white/82 to-amber-50/70 dark:from-slate-950/92 dark:via-slate-900/80 dark:to-slate-900/65'
              }`}
            />
            <div className="relative z-10 flex items-center justify-between gap-1">
              <span className="w-7 h-7 rounded-lg inline-flex items-center justify-center shrink-0 bg-amber-500 text-slate-950">
                <Zap className="w-4 h-4" />
              </span>
              <span
                className={`text-[10px] font-bold ${
                  gameSubTab === 'instant' ? 'text-amber-300' : 'text-amber-800 dark:text-amber-300'
                }`}
              >
                5-Min
              </span>
            </div>
            <div className="relative z-10 mt-1">
              <p className="text-[11px] sm:text-sm font-black leading-tight">ക്വിക്ക് പ്ലേ</p>
              <p
                className={`text-[9.5px] sm:text-[11px] font-semibold truncate mt-0.5 ${
                  gameSubTab === 'instant' ? 'text-amber-100' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Quick Play ചലഞ്ചുകൾ
              </p>
            </div>
          </button>

          {quizzesEnabled && (
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onChangeGameSubTab('arena');
              }}
              className={`group relative overflow-hidden min-h-[82px] p-2.5 sm:p-3 rounded-2xl border-2 text-left flex flex-col justify-between transition-all cursor-pointer shadow-xs ${
                gameSubTab === 'arena'
                  ? 'border-amber-500 ring-2 ring-amber-400/50 bg-emerald-950 text-white'
                  : 'border-emerald-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-emerald-950 dark:text-amber-100 hover:border-amber-400'
              }`}
            >
              <img
                src={cardQuizTrophyImg}
                alt=""
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 ${
                  gameSubTab === 'arena' ? 'opacity-30' : 'opacity-18'
                }`}
              />
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 ${
                  gameSubTab === 'arena'
                    ? 'bg-gradient-to-t from-emerald-950/92 via-emerald-950/70 to-amber-950/50'
                    : 'bg-gradient-to-t from-white/94 via-white/82 to-amber-50/70 dark:from-slate-950/92 dark:via-slate-900/80 dark:to-slate-900/65'
                }`}
              />
              <div className="relative z-10 flex items-center justify-between gap-1">
                <span
                  className={`w-7 h-7 rounded-lg inline-flex items-center justify-center shrink-0 ${
                    gameSubTab === 'arena' ? 'bg-amber-400 text-slate-950' : 'bg-emerald-800 text-amber-300'
                  }`}
                >
                  <Trophy className="w-4 h-4" />
                </span>
                <span
                  className={`text-[10px] font-bold ${
                    gameSubTab === 'arena' ? 'text-amber-300' : 'text-emerald-800 dark:text-amber-300'
                  }`}
                >
                  Quiz
                </span>
              </div>
              <div className="relative z-10 mt-1">
                <p className="text-[11px] sm:text-sm font-black leading-tight">നോളജ് ക്വിസ്</p>
                <p
                  className={`text-[9.5px] sm:text-[11px] font-semibold truncate mt-0.5 ${
                    gameSubTab === 'arena' ? 'text-emerald-100' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Knowledge Quiz
                </p>
              </div>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onChangeGameSubTab('career');
            }}
            className={`group relative overflow-hidden min-h-[82px] p-2.5 sm:p-3 rounded-2xl border-2 text-left flex flex-col justify-between transition-all cursor-pointer shadow-xs ${
              gameSubTab === 'career' || gameSubTab === 'lessons'
                ? 'border-emerald-600 ring-2 ring-emerald-400/50 bg-emerald-950 text-white'
                : 'border-emerald-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-emerald-950 dark:text-emerald-100 hover:border-emerald-400'
            }`}
          >
            <img
              src={cardGameWorldImg}
              alt=""
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 ${
                gameSubTab === 'career' || gameSubTab === 'lessons' ? 'opacity-30' : 'opacity-18'
              }`}
            />
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 ${
                gameSubTab === 'career' || gameSubTab === 'lessons'
                  ? 'bg-gradient-to-t from-emerald-950/92 via-emerald-950/68 to-emerald-900/45'
                  : 'bg-gradient-to-t from-white/94 via-white/82 to-emerald-50/70 dark:from-slate-950/92 dark:via-slate-900/80 dark:to-slate-900/65'
              }`}
            />
            <div className="relative z-10 flex items-center justify-between gap-1">
              <span
                className={`w-7 h-7 rounded-lg inline-flex items-center justify-center shrink-0 ${
                  gameSubTab === 'career' || gameSubTab === 'lessons'
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-emerald-700 text-white'
                }`}
              >
                <BookOpen className="w-4 h-4" />
              </span>
              <span
                className={`text-[10px] font-bold tabular-nums ${
                  gameSubTab === 'career' || gameSubTab === 'lessons'
                    ? 'text-amber-300'
                    : 'text-emerald-800 dark:text-emerald-300'
                }`}
              >
                9 Chapters
              </span>
            </div>
            <div className="relative z-10 mt-1">
              <p className="text-[11px] sm:text-sm font-black leading-tight">കരിയർ & സ്റ്റോറി</p>
              <p
                className={`text-[9.5px] sm:text-[11px] font-semibold truncate mt-0.5 ${
                  gameSubTab === 'career' || gameSubTab === 'lessons'
                    ? 'text-emerald-100'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Career & Story Missions
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onChangeGameSubTab('free_roam');
            }}
            className={`group relative overflow-hidden min-h-[82px] p-2.5 sm:p-3 rounded-2xl border-2 text-left flex flex-col justify-between transition-all cursor-pointer shadow-xs ${
              gameSubTab === 'free_roam'
                ? 'border-sky-500 ring-2 ring-sky-400/50 bg-slate-950 text-white'
                : 'border-sky-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-950 dark:text-sky-100 hover:border-sky-400'
            }`}
          >
            <img
              src={cardGameWorldImg}
              alt=""
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 ${
                gameSubTab === 'free_roam' ? 'opacity-30' : 'opacity-18'
              }`}
            />
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 ${
                gameSubTab === 'free_roam'
                  ? 'bg-gradient-to-t from-slate-950/92 via-sky-950/75 to-sky-900/45'
                  : 'bg-gradient-to-t from-white/94 via-white/82 to-sky-50/70 dark:from-slate-950/92 dark:via-slate-900/80 dark:to-slate-900/65'
              }`}
            />
            <div className="relative z-10 flex items-center justify-between gap-1">
              <span className="w-7 h-7 rounded-lg inline-flex items-center justify-center shrink-0 bg-sky-600 text-white">
                <Compass className="w-4 h-4" />
              </span>
              <span
                className={`text-[10px] font-bold ${
                  gameSubTab === 'free_roam' ? 'text-sky-300' : 'text-sky-800 dark:text-sky-300'
                }`}
              >
                Sandbox
              </span>
            </div>
            <div className="relative z-10 mt-1">
              <p className="text-[11px] sm:text-sm font-black leading-tight">ഫ്രീ റോം</p>
              <p
                className={`text-[9.5px] sm:text-[11px] font-semibold truncate mt-0.5 ${
                  gameSubTab === 'free_roam' ? 'text-sky-100' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Open-World Free Roam
              </p>
            </div>
          </button>
        </div>
      )}
    </>
  );
};
