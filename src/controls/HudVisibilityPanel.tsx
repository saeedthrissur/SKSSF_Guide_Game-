import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, RotateCcw } from 'lucide-react';
import { sound } from '../audio/ui-sfx/sound';
import {
  HUD_VISIBILITY_UPDATED_EVENT,
  loadHudVisibilityMap,
  resetHudVisibilityMap,
  resolveHudControlVisibility,
  setGlobalHudControlMode,
  type HudControlId,
  type HudVisibilityMap,
} from './hudControlRegistry';

interface HudToggleItem {
  id: HudControlId;
  titleMl: string;
  descMl: string;
  defaultHiddenMode: 'hidden' | 'drawer';
}

const HUD_SETTINGS_ITEMS: HudToggleItem[] = [
  {
    id: 'steering',
    titleMl: 'സ്റ്റിയറിംഗ് വീൽ / ജോയ്സ്റ്റിക് (Steering Wheel)',
    descMl: 'ഡെസ്ക്ടോപ്പ് / കീബോർഡ് കളിക്കാർക്ക് സ്ക്രീനിലെ സ്റ്റിയറിംഗ് വീൽ മറയ്ക്കാം — കീബോർഡ് കീകൾ പ്രവർത്തിക്കും.',
    defaultHiddenMode: 'hidden',
  },
  {
    id: 'minimap',
    titleMl: 'മിനി-മാപ്പ് (Mini-Map)',
    descMl: 'വഴിയും സ്ഥാനവും കാണിക്കുന്ന ചെറിയ മാപ്പ് സ്ക്രീനിൽ കാണിക്കുകയോ മറയ്ക്കുകയോ ചെയ്യാം.',
    defaultHiddenMode: 'hidden',
  },
  {
    id: 'gear_shifter',
    titleMl: 'ഗിയർ ഷിഫ്റ്റർ (Gear: P/R/N/D/S)',
    descMl: 'വാഹന ഗിയർ കൺട്രോൾ സ്ക്രീനിൽ കാണിക്കുക അല്ലെങ്കിൽ മറയ്ക്കുക.',
    defaultHiddenMode: 'hidden',
  },
  {
    id: 'pedals',
    titleMl: 'ബ്രേക്ക് & ആക്സിലറേറ്റർ (Brake & Accelerator)',
    descMl: 'ഓൺ-സ്ക്രീൻ പെഡലുകളും വാക്ക് കൺട്രോളുകളും കാണിക്കുക അല്ലെങ്കിൽ മറയ്ക്കുക.',
    defaultHiddenMode: 'hidden',
  },
  {
    id: 'exit_board',
    titleMl: 'ആക്ഷൻ / കയറുക-ഇറങ്ങുക ബട്ടൺ (Action Button)',
    descMl: 'വാഹനത്തിൽ കയറാനും ഇറങ്ങാനുമുള്ള ആക്ഷൻ ബട്ടൺ കാണിക്കുക അല്ലെങ്കിൽ മറയ്ക്കുക.',
    defaultHiddenMode: 'hidden',
  },
  {
    id: 'camera',
    titleMl: 'ക്യാമറ സ്വിച്ച് ബട്ടൺ (Camera)',
    descMl: 'ഡിഫോൾട്ടായി സൈഡ് ഡ്രോയറിലാണ് — വേണമെങ്കിൽ പ്രധാന സ്ക്രീനിൽ കാണിക്കാം.',
    defaultHiddenMode: 'drawer',
  },
  {
    id: 'pa_mic',
    titleMl: 'അനൗൺസ്‌മെന്റ് മൈക്ക് (Mic Button)',
    descMl: 'ഡിഫോൾട്ടായി സൈഡ് ഡ്രോയറിലാണ് — വേണമെങ്കിൽ സ്ക്രീനിൽ കാണിക്കാം.',
    defaultHiddenMode: 'drawer',
  },
  {
    id: 'auto_ride',
    titleMl: 'ഓട്ടോ-റൈഡ് ബട്ടൺ (Auto-Ride)',
    descMl: 'ഡിഫോൾട്ടായി സൈഡ് ഡ്രോയറിലാണ് — വേണമെങ്കിൽ സ്ക്രീനിൽ കാണിക്കാം.',
    defaultHiddenMode: 'drawer',
  },
];

export interface HudVisibilityPanelProps {
  onNotice?: (msg: string) => void;
}

export const HudVisibilityPanel: React.FC<HudVisibilityPanelProps> = ({ onNotice }) => {
  const [visMap, setVisMap] = useState<HudVisibilityMap>(() => loadHudVisibilityMap());

  useEffect(() => {
    const sync = () => setVisMap(loadHudVisibilityMap());
    window.addEventListener(HUD_VISIBILITY_UPDATED_EVENT, sync);
    return () => window.removeEventListener(HUD_VISIBILITY_UPDATED_EVENT, sync);
  }, []);

  return (
    <div className="space-y-2">
      <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 leading-snug">
        ഡിഫോൾട്ടായി മിനി-മാപ്പ്, ഗിയർ, ബ്രേക്ക്, ആക്സിലറേറ്റർ, ആക്ഷൻ, സ്റ്റിയറിംഗ് വീൽ എന്നിവ മാത്രമേ സ്ക്രീനിൽ കാണിക്കൂ. ഡെസ്ക്ടോപ്പ് / കീബോർഡ് ഉപയോഗിക്കുമ്പോൾ സ്റ്റിയറിംഗ് വീൽ ഉൾപ്പെടെ ഏതു ബട്ടണും ഇവിടെ മറയ്ക്കാം.
      </p>

      <div className="space-y-1.5">
        {HUD_SETTINGS_ITEMS.map((item) => {
          const mode = resolveHudControlVisibility(visMap, 'car', item.id);
          const shownOnHud = mode === 'hud';
          return (
            <div
              key={item.id}
              className="rounded-xl bg-slate-50/90 dark:bg-slate-800/75 border border-slate-200 dark:border-slate-700 px-3 py-2 flex items-center justify-between gap-2.5"
            >
              <div className="min-w-0">
                <p className="text-xs font-black text-slate-900 dark:text-slate-100 leading-snug">
                  {item.titleMl}
                </p>
                <p className="text-[10.5px] font-semibold text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
                  {item.descMl}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={shownOnHud}
                aria-label={item.titleMl}
                onClick={() => {
                  sound.playClick();
                  const nextMode = shownOnHud ? item.defaultHiddenMode : 'hud';
                  const updated = setGlobalHudControlMode(item.id, nextMode);
                  setVisMap(updated);
                }}
                className={`min-h-[32px] px-2.5 rounded-xl border text-[11px] font-black inline-flex items-center gap-1 shrink-0 cursor-pointer transition-colors ${
                  shownOnHud
                    ? 'bg-emerald-700 border-emerald-700 text-white'
                    : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300'
                }`}
              >
                {shownOnHud ? (
                  <>
                    <Eye className="w-3.5 h-3.5 shrink-0" />
                    <span>കാണിക്കുക</span>
                  </>
                ) : (
                  <>
                    <EyeOff className="w-3.5 h-3.5 shrink-0" />
                    <span>മറച്ചു</span>
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={() => {
          sound.playClick();
          setVisMap(resetHudVisibilityMap());
          onNotice?.('HUD കൺട്രോളുകൾ ഡിഫോൾട്ട് ക്രമീകരണത്തിലേക്ക് റീസെറ്റ് ചെയ്തു.');
        }}
        className="w-full min-h-[36px] rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-600 text-xs font-black text-slate-800 dark:text-slate-100 inline-flex items-center justify-center gap-1.5 cursor-pointer"
      >
        <RotateCcw className="w-3.5 h-3.5 shrink-0" />
        <span>ഡിഫോൾട്ട് HUD റീസെറ്റ് (Reset Default HUD)</span>
      </button>
    </div>
  );
};
