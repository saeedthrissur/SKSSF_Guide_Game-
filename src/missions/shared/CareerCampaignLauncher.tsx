import React, { useEffect, useState } from "react";
import { ArrowLeft, BookOpen, Play, RotateCcw, Sparkles } from "lucide-react";
import { AnnouncementVehicleActivity } from "../../components/LazyAnnouncementVehicleActivity";
import {
  CAREER_STORY_CHAPTERS,
  getCareerChapterSpec,
  loadSavedCareerChapterId,
  saveCareerChapterId,
  type CareerChapterId,
} from "../../components/vehicleGame/careerCampaignConfig";
import { sound } from "../../audio/ui-sfx/sound";
import {
  ActiveGraphicsModeBadge,
  GraphicsTierSelector,
} from "../../ui/settings-hub/GraphicsTierSelector";
import {
  isSubhPrologueCompleted,
  REPLAY_PROLOGUE_EVENT,
  resetSubhPrologueState,
} from "../../education/story/prologueProgressStore";

export interface CareerCampaignLauncherProps {
  playerDisplayName: string;
  onAwardXp: (amount: number, actionId: string) => void;
  onToast: (msg: string) => void;
  onOpenLessonsPath?: () => void;
}

export const CareerCampaignLauncher: React.FC<CareerCampaignLauncherProps> = ({
  playerDisplayName,
  onAwardXp,
  onToast,
  onOpenLessonsPath,
}) => {
  const [savedChapterId, setSavedChapterId] = useState<CareerChapterId>(() =>
    loadSavedCareerChapterId()
  );
  const [prologueDone, setPrologueDone] = useState<boolean>(() => isSubhPrologueCompleted());
  const [showPrologueGate, setShowPrologueGate] = useState<boolean>(
    () => !isSubhPrologueCompleted()
  );
  const [prologueKey, setPrologueKey] = useState(0);
  const [active3D, setActive3D] = useState(false);

  const currentChapter = getCareerChapterSpec(savedChapterId);

  // Listen for global "Replay Prologue" trigger (e.g. from Settings Hub)
  useEffect(() => {
    const onReplay = () => {
      resetSubhPrologueState();
      saveCareerChapterId('ch1_madrasa_announcement');
      setSavedChapterId('ch1_madrasa_announcement');
      setPrologueDone(false);
      setActive3D(false);
      setPrologueKey((k) => k + 1);
      setShowPrologueGate(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener(REPLAY_PROLOGUE_EVENT, onReplay);
    return () => window.removeEventListener(REPLAY_PROLOGUE_EVENT, onReplay);
  }, []);

  const handleReplayPrologue = () => {
    sound.unlockAudio();
    sound.playClick();
    resetSubhPrologueState();
    saveCareerChapterId('ch1_madrasa_announcement');
    setSavedChapterId('ch1_madrasa_announcement');
    setPrologueDone(false);
    setActive3D(false);
    setPrologueKey((k) => k + 1);
    setShowPrologueGate(true);
    onToast('05:35 AM സുബഹി പ്രോലോഗ് മുതൽ കഥ വീണ്ടും ആരംഭിക്കുന്നു!');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // UNIFIED LIVE 3D WORLD: Plays the GTA-style Subh Prologue inside Malabar Kairali 3D and
  // hands off seamlessly into Ch1 Announcement Jeep with ZERO WebGL remount!
  if (showPrologueGate || active3D) {
    return (
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setShowPrologueGate(false);
                setActive3D(false);
              }}
              className="min-h-[38px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span>കരിയർ മെനുവിലേക്ക്</span>
            </button>
            {!showPrologueGate && (
              <button
                type="button"
                onClick={handleReplayPrologue}
                className="min-h-[38px] px-3 rounded-xl bg-amber-100 hover:bg-amber-200 dark:bg-amber-950/60 dark:hover:bg-amber-900 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span>ആദ്യം മുതൽ കഥ കാണുക</span>
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ActiveGraphicsModeBadge />
            <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
              {showPrologueGate ? '05:35 AM സുബഹി പ്രോലോഗ് · മലബാർ കൈരളി' : currentChapter.titleMl}
            </span>
          </div>
        </div>
        <AnnouncementVehicleActivity
          key={`career_world_3d_${prologueKey}`}
          campaignMode="career_story"
          initialCareerChapterId={showPrologueGate ? 'ch1_madrasa_announcement' : savedChapterId}
          autoPlaySubhPrologue={showPrologueGate}
          onSubhPrologueComplete={() => {
            setPrologueDone(true);
            setShowPrologueGate(false);
            saveCareerChapterId('ch1_madrasa_announcement');
            setSavedChapterId('ch1_madrasa_announcement');
            setActive3D(true);
            onToast('10:00 AM അനൗൺസ്‌മെന്റ് ജീപ്പ് ദൗത്യം തുറന്നു!');
          }}
          onCareerChapterAdvance={(nextId) => {
            saveCareerChapterId(nextId);
            setSavedChapterId(nextId);
          }}
          playerDisplayName={playerDisplayName}
          onExitQuickMode={() => {
            setShowPrologueGate(false);
            setActive3D(false);
          }}
          onAwardXp={onAwardXp}
          onComplete={() =>
            onToast('🎉 കരിയർ സ്റ്റോറി അധ്യായം പൂർത്തിയായി! അടുത്ത ദൗത്യം തുടങ്ങാം!')
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-emerald-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 max-w-2xl">
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              Story &amp; Career · Act 1 (05:35 AM Subh Prologue) → 9 Connected Chapters
            </p>
            <h2 className="text-lg sm:text-xl font-black text-slate-950 dark:text-white leading-tight">
              തുടർച്ചയായ സ്റ്റോറി &amp; കരിയർ ദൗത്യങ്ങൾ
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              കഥ <strong>05:35 AM സുബഹി പ്രോലോഗിൽ</strong> (എയർപോർട്ട്, മസ്ജിദ്, ഉസ്താദ്, മജ്‌ലിസുന്നൂർ,
              05:36–05:39 SKSSF ടൈംലൈൻ) നിന്ന് ആരംഭിച്ച്, തുടർന്ന് <strong>10:00 AM അനൗൺസ്‌മെന്റ് ജീപ്പ്</strong>{' '}
              ഉൾപ്പെടെയുള്ള 9 അധ്യായങ്ങളിലേക്ക് മുന്നേറുന്നു.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                sound.unlockAudio();
                sound.playPop();
                if (!prologueDone) {
                  setShowPrologueGate(true);
                } else {
                  setActive3D(true);
                }
              }}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-sm font-black inline-flex items-center gap-2 shadow-sm cursor-pointer whitespace-nowrap"
            >
              <Play className="w-4 h-4 shrink-0" />
              <span>
                {prologueDone
                  ? `അധ്യായം ${currentChapter.order} തുടങ്ങൂ`
                  : 'Act 1 · 05:35 AM പ്രോലോഗ് തുടങ്ങൂ'}
              </span>
            </button>
            <button
              type="button"
              onClick={handleReplayPrologue}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-amber-400 dark:border-amber-600 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 hover:bg-amber-100 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>ആദ്യം മുതൽ കഥ കാണുക (Replay Prologue)</span>
            </button>
            {onOpenLessonsPath && (
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onOpenLessonsPath();
                }}
                className="min-h-[44px] px-3.5 py-2 rounded-xl border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <BookOpen className="w-3.5 h-3.5 shrink-0" />
                <span>പാഠ്യഭാഗങ്ങൾ (62)</span>
              </button>
            )}
          </div>
        </div>

        {!prologueDone && (
          <div className="rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 px-3.5 py-2.5 flex items-center gap-2.5 text-xs font-bold text-amber-950 dark:text-amber-100">
            <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-300 shrink-0" />
            <span>
              പുതിയ സ്റ്റോറി യാത്രയിൽ അനൗൺസ്‌മെന്റ് ജീപ്പ് മിഷൻ തുറക്കുന്നതിന് മുമ്പ് 05:35 AM സുബഹി പ്രോലോഗും മജ്‌ലിസുന്നൂറും (അല്ലെങ്കിൽ സ്കിപ്പ്) പൂർത്തിയാക്കേണ്ടതുണ്ട്.
            </span>
          </div>
        )}

        <GraphicsTierSelector compact onSelectToast={onToast} />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1">
          {CAREER_STORY_CHAPTERS.map((ch) => {
            const isCurrent = ch.id === currentChapter.id;
            const isCompleted = ch.order < currentChapter.order;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => {
                  sound.unlockAudio();
                  sound.playClick();
                  if (!prologueDone) {
                    saveCareerChapterId('ch1_madrasa_announcement');
                    setSavedChapterId('ch1_madrasa_announcement');
                    setShowPrologueGate(true);
                    onToast('ആദ്യം 05:35 AM സുബഹി പ്രോലോഗ് പൂർത്തിയാക്കൂ!');
                    return;
                  }
                  saveCareerChapterId(ch.id);
                  setSavedChapterId(ch.id);
                  setActive3D(true);
                }}
                className={`text-left rounded-xl border p-3 transition-colors cursor-pointer space-y-1 ${
                  isCurrent
                    ? 'border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/50'
                    : isCompleted
                    ? 'border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/40'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-emerald-400'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                  <span className="text-emerald-800 dark:text-emerald-300">
                    {String(ch.order).padStart(2, '0')}. {ch.floodActive ? 'പ്രളയ അധ്യായം' : 'മഹല്ല് അധ്യായം'}
                  </span>
                  <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                    +{ch.rewardXp} XP
                  </span>
                </div>
                <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-white leading-snug">
                  {ch.titleMl}
                </p>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug line-clamp-2">
                  {!prologueDone && ch.order === 1
                    ? '🔒 ആദ്യം 05:35 AM സുബഹി പ്രോലോഗും മജ്‌ലിസുന്നൂറും പൂർത്തിയാക്കുക'
                    : ch.objectiveMl}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
