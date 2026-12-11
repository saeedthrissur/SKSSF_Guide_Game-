import React, { useState } from "react";
import { ArrowLeft, BookOpen, Compass, MapPin, Play } from "lucide-react";
import { AnnouncementVehicleActivity } from "../../components/LazyAnnouncementVehicleActivity";
import { FREE_ROAM_INSTITUTION_MISSIONS } from "../../components/vehicleGame/careerCampaignConfig";
import { sound } from "../../audio/ui-sfx/sound";
import {
  ActiveGraphicsModeBadge,
  GraphicsTierSelector,
} from "../../ui/settings-hub/GraphicsTierSelector";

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
          <div className="flex flex-wrap items-center gap-2">
            <ActiveGraphicsModeBadge />
            <span className="text-xs font-bold text-sky-800 dark:text-sky-300">
              Open-World Free Roam · നഗരം, ഗ്രാമം, കനാൽ, നദി, എയർപോർട്ട് &amp; റെയിൽവേ
            </span>
          </div>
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

      <GraphicsTierSelector compact onSelectToast={onToast} />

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

