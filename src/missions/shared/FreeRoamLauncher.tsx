import React from "react";
import { ArrowLeft } from "lucide-react";
import { AnnouncementVehicleActivity } from "../../components/LazyAnnouncementVehicleActivity";
import { sound } from "../../audio/ui-sfx/sound";
import { ActiveGraphicsModeBadge } from "../../ui/settings-hub/GraphicsTierSelector";

export interface FreeRoamLauncherProps {
  playerDisplayName: string;
  onAwardXp: (amount: number, actionId: string) => void;
  onToast: (msg: string) => void;
  onExitFreeRoam?: () => void;
}

/**
 * Instant Direct Free Roam Launcher:
 * Selecting Free Roam from the start menu launches straight into active open-world
 * 3D Free Roam immediately with ZERO intermediate confirmation screens, ZERO active missions,
 * ALL gates open, and full unlocked access to every vehicle.
 */
export const FreeRoamLauncher: React.FC<FreeRoamLauncherProps> = ({
  playerDisplayName,
  onAwardXp,
  onToast,
  onExitFreeRoam,
}) => {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2">
          {onExitFreeRoam && (
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onExitFreeRoam();
              }}
              className="min-h-[36px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span>ഹോം</span>
            </button>
          )}
          <span className="text-xs font-bold text-sky-800 dark:text-sky-300">
            ഓപ്പൺ വേൾഡ് ഫ്രീ റോം · എല്ലാ ഗേറ്റുകളും വാഹനങ്ങളും തുറന്നിരിക്കുന്നു
          </span>
        </div>
        <ActiveGraphicsModeBadge />
      </div>
      <AnnouncementVehicleActivity
        campaignMode="free_roam"
        playerDisplayName={playerDisplayName}
        onExitQuickMode={onExitFreeRoam}
        onAwardXp={onAwardXp}
        onComplete={() => onToast('ഓപ്പൺ വേൾഡ് ഫ്രീ റോം')}
      />
    </div>
  );
};
