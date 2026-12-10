import React, { useState } from 'react';
import { ArrowLeft, BookOpen, Compass, MapPin, Play, RotateCcw } from 'lucide-react';
import { AnnouncementVehicleActivity } from '../LazyAnnouncementVehicleActivity';
import {
  CAREER_STORY_CHAPTERS,
  FREE_ROAM_INSTITUTION_MISSIONS,
  getCareerChapterSpec,
  loadSavedCareerChapterId,
  saveCareerChapterId,
  type CareerChapterId,
} from './careerCampaignConfig';
import { sound } from '../../utils/sound';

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
  const [active3D, setActive3D] = useState(false);

  const currentChapter = getCareerChapterSpec(savedChapterId);

  if (active3D) {
    return (
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setActive3D(false);
            }}
            className="min-h-[38px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>കരിയർ മെനുവിലേക്ക്</span>
          </button>
          <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
            {currentChapter.titleMl}
          </span>
        </div>
        <AnnouncementVehicleActivity
          campaignMode="career_story"
          initialCareerChapterId={savedChapterId}
          onCareerChapterAdvance={(nextId) => {
            saveCareerChapterId(nextId);
            setSavedChapterId(nextId);
          }}
          playerDisplayName={playerDisplayName}
          onExitQuickMode={() => setActive3D(false)}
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
              Career & Story Missions · 9 Connected Chapters
            </p>
            <h2 className="text-lg sm:text-xl font-black text-slate-950 dark:text-white leading-tight">
              തുടർച്ചയായ സ്റ്റോറി & കരിയർ ദൗത്യങ്ങൾ
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              മദ്രസ അനൗൺസ്‌മെന്റ് ജീപ്പിൽ ആരംഭിച്ച്, പൂന്തോട്ടം നനയ്ക്കൽ, ആംബുലൻസ്, JCB തടസ്സം നീക്കൽ,
              സഹചാരി പ്രളയ കിറ്റ് പാക്കിംഗ്, ഹെലികോപ്റ്റർ വിഞ്ച് റിലീഫ്, ഗ്രാമീണ ബോട്ട് റിലീഫ് എന്നിവയിലൂടെ
              തുടർച്ചയായി മുന്നേറാം.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                sound.unlockAudio();
                sound.playPop();
                setActive3D(true);
              }}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-sm font-black inline-flex items-center gap-2 shadow-sm cursor-pointer whitespace-nowrap"
            >
              <Play className="w-4 h-4 shrink-0" />
              <span>അധ്യായം {currentChapter.order} തുടങ്ങൂ</span>
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                saveCareerChapterId('ch1_madrasa_announcement');
                setSavedChapterId('ch1_madrasa_announcement');
                onToast('കരിയർ ക്യാമ്പെയ്ൻ അധ്യായം 1 മുതൽ റീസെറ്റ് ചെയ്തു.');
              }}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>പുതുതായി തുടങ്ങാം</span>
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
                  {ch.objectiveMl}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export interface FreeRoamLauncherProps {
  playerDisplayName: string;
  onAwardXp: (amount: number, actionId: string) => void;
  onToast: (msg: string) => void;
}

export const FreeRoamLauncher: React.FC<FreeRoamLauncherProps> = ({
  playerDisplayName,
  onAwardXp,
  onToast,
}) => {
  const [active3D, setActive3D] = useState(false);

  if (active3D) {
    return (
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setActive3D(false);
            }}
            className="min-h-[38px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>ഫ്രീ റോം മെനു</span>
          </button>
          <span className="text-xs font-bold text-sky-800 dark:text-sky-300">
            Open-World Free Roam · നഗരം, ഗ്രാമം, കനാൽ, നദി, എയർപോർട്ട് & റെയിൽവേ
          </span>
        </div>
        <AnnouncementVehicleActivity
          campaignMode="free_roam"
          playerDisplayName={playerDisplayName}
          onExitQuickMode={() => setActive3D(false)}
          onAwardXp={onAwardXp}
          onComplete={() => onToast('🎉 ഫ്രീ റോം ദൗത്യം പൂർത്തിയായി!')}
        />
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-sky-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1 max-w-2xl">
          <p className="text-xs font-semibold text-sky-700 dark:text-sky-400">
            Open-World Free Roam · Sandbox Exploration
          </p>
          <h2 className="text-lg sm:text-xl font-black text-slate-950 dark:text-white leading-tight">
            ഓപ്പൺ വേൾഡ് ഫ്രീ റോം (സ്വതന്ത്ര സഞ്ചാരം)
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            നഗരം, ഗ്രാമം, മലനിരകൾ, വെള്ളച്ചാട്ടം, നഗര കനാലുകൾ, എയർപോർട്ട്, റെയിൽവേ സ്റ്റേഷനുകൾ,
            കടൽ എന്നിവയെല്ലാം സ്വതന്ത്രമായി സഞ്ചരിക്കാം. സ്ഥാപനങ്ങൾക്ക് മുന്നിൽ നിർത്തിയിട്ട വാഹനങ്ങളിൽ
            കയറുമ്പോൾ ഓപ്ഷണൽ മിഷനുകൾ സ്വീകരിക്കുകയോ ഒഴിവാക്കുകയോ ചെയ്യാം.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            sound.unlockAudio();
            sound.playPop();
            setActive3D(true);
          }}
          className="min-h-[46px] px-5 py-2.5 rounded-xl bg-sky-700 hover:bg-sky-600 text-white text-sm font-black inline-flex items-center gap-2 shadow-sm cursor-pointer whitespace-nowrap"
        >
          <Compass className="w-4 h-4 shrink-0" />
          <span>ഫ്രീ റോം തുടങ്ങൂ</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1">
        {Object.values(FREE_ROAM_INSTITUTION_MISSIONS).map((m) => (
          <div
            key={m.vehicleKind}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3 space-y-1"
          >
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-sky-800 dark:text-sky-300">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span>{m.institutionMl}</span>
            </div>
            <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
              {m.titleMl}
            </p>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
              {m.descriptionMl}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};
