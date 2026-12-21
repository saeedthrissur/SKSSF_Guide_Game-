import React, { useMemo, useState } from 'react';
import { Bus, Car, Footprints, Languages, MapPin, Navigation, Sparkles, ZoomIn } from 'lucide-react';
import type { GpsTravelMode, GpsModePlanSummary } from '../../../world/regions/malabarPlacesRegistry';
import { getAllSearchableMalabarPlaces } from '../../../world/regions/malabarPlacesRegistry';
import { WORLD_COUNTRIES_DIRECTORY } from '../../../world/globe/worldGlobeData';
import type { CustomMapDestinationSelection, PinnedTargetState } from './mainMapTypes';

export interface MapPinnedGpsPanelProps {
  pinnedTarget: PinnedTargetState;
  gpsPlan: GpsModePlanSummary;
  gpsMode: GpsTravelMode;
  onChangeGpsMode: (mode: GpsTravelMode) => void;
  onZoomCompound: (x: number, z: number) => void;
  onClearPin: () => void;
  onSelectCustomDestination?: (dest: CustomMapDestinationSelection | null) => void;
  onClose: () => void;
}

export const MapPinnedGpsPanel: React.FC<MapPinnedGpsPanelProps> = ({
  pinnedTarget,
  gpsPlan,
  gpsMode,
  onChangeGpsMode,
  onZoomCompound,
  onClearPin,
  onSelectCustomDestination,
  onClose,
}) => {
  const [showTranslation, setShowTranslation] = useState(false);

  const translationInfo = useMemo(() => {
    const label = pinnedTarget.labelMl.trim();
    const country = WORLD_COUNTRIES_DIRECTORY.find(
      (c) => c.nameMl === label || c.nameEn === label || label.includes(c.nameMl)
    );
    if (country) {
      return {
        en: country.nameEn,
        ar: country.arabicName,
        ml: country.nameMl,
      };
    }
    const places = getAllSearchableMalabarPlaces();
    const match = places.find(
      (p) => p.nameMl === label || Math.hypot(p.x - pinnedTarget.x, p.z - pinnedTarget.z) < 8
    );
    if (match) {
      return {
        en: match.nameEn || match.nameMl,
        ar: null,
        ml: match.nameMl,
      };
    }
    return {
      en: label,
      ar: null,
      ml: label,
    };
  }, [pinnedTarget.labelMl, pinnedTarget.x, pinnedTarget.z]);

  return (
    <div className="px-2.5 py-1.5 sm:px-3.5 sm:py-2 bg-slate-950 border-t border-sky-500/40 text-white space-y-1 max-h-[30vh] sm:max-h-[34vh] overflow-y-auto shrink-0">
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <MapPin className="w-3.5 h-3.5 text-rose-400 shrink-0" />
          <div className="min-w-0">
            <span className="text-[11px] sm:text-xs font-black text-white block truncate">
              {pinnedTarget.labelMl}
              <span className="ml-1.5 text-[9.5px] font-bold text-amber-300">{gpsPlan.headlineMl}</span>
            </span>
            {pinnedTarget.subtitleMl && (
              <span className="text-[8.5px] font-semibold text-slate-400 block truncate [@media(max-height:460px)]:hidden">
                {pinnedTarget.subtitleMl}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowTranslation((v) => !v)}
            aria-pressed={showTranslation}
            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-lg border text-[8.5px] font-black shrink-0 cursor-pointer transition-colors ${
              showTranslation
                ? 'bg-amber-400 text-slate-950 border-white'
                : 'bg-slate-900 hover:bg-slate-800 text-amber-200 border-amber-500/50'
            }`}
            title="വിവർത്തനം കാണുക"
          >
            <Languages className="w-3 h-3 shrink-0" />
            <span>വിവർത്തനം</span>
          </button>
        </div>

        <div className="inline-flex items-center gap-0.5 p-0.5 rounded-xl bg-slate-900 border border-slate-700">
          {(
            [
              { id: 'driving', label: 'ഡ്രൈവിംഗ്', Icon: Car },
              { id: 'walking', label: 'നടത്തം', Icon: Footprints },
              { id: 'transit', label: 'പൊതുഗതാഗതം', Icon: Bus },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => onChangeGpsMode(id)}
              className={`inline-flex items-center gap-1 px-2 py-0.5 sm:py-1 rounded-lg text-[9px] sm:text-[9.5px] font-black cursor-pointer transition-colors ${
                gpsMode === id
                  ? 'bg-sky-400 text-slate-950'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Icon className="w-3 h-3 shrink-0" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {showTranslation && (
        <div className="rounded-xl bg-amber-950/50 border border-amber-400/45 px-2.5 py-1 text-[9.5px] font-bold text-amber-100 flex flex-wrap items-center gap-x-3 gap-y-0.5">
          <span>മലയാളം: <strong className="text-white">{translationInfo.ml}</strong></span>
          <span>English: <strong className="text-sky-200">{translationInfo.en}</strong></span>
          {translationInfo.ar && (
            <span dir="rtl" lang="ar">العربية: <strong className="text-emerald-200">{translationInfo.ar}</strong></span>
          )}
        </div>
      )}

      <div className="rounded-xl bg-slate-900/90 border border-slate-800 px-2.5 py-1 space-y-0.5 [@media(max-height:520px)]:hidden">
        {gpsPlan.stepsMl.map((step, sIdx) => (
          <p key={sIdx} className="text-[9.5px] font-semibold text-slate-300 leading-snug">
            {step}
          </p>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <button
          type="button"
          onClick={() => onZoomCompound(pinnedTarget.x, pinnedTarget.z)}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-pink-300 border border-pink-500/50 text-[10px] font-black cursor-pointer"
        >
          <ZoomIn className="w-3.5 h-3.5 shrink-0" />
          <span>കോമ്പൗണ്ട് കാണൂ</span>
        </button>

        <div className="flex flex-wrap items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={onClearPin}
            className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-black cursor-pointer"
          >
            പിൻ നീക്കാം
          </button>
          <button
            type="button"
            onClick={() => {
              onSelectCustomDestination?.({
                x: pinnedTarget.x,
                z: pinnedTarget.z,
                labelMl: pinnedTarget.labelMl,
                mode: gpsMode,
                startAutoRide: false,
                action: 'pin',
              });
              onClose();
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-[10px] font-black cursor-pointer"
          >
            <MapPin className="w-3.5 h-3.5 shrink-0" />
            <span>പിൻ + GPS</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onSelectCustomDestination?.({
                x: pinnedTarget.x,
                z: pinnedTarget.z,
                labelMl: pinnedTarget.labelMl,
                mode: gpsMode,
                startAutoRide: true,
                action: 'auto_travel',
              });
              onClose();
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[10px] font-black cursor-pointer"
          >
            <Navigation className="w-3.5 h-3.5 shrink-0" />
            <span>{gpsMode === 'walking' ? 'ഓട്ടോ-നടത്തം' : 'ഓട്ടോ-യാത്ര'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onSelectCustomDestination?.({
                x: pinnedTarget.x,
                z: pinnedTarget.z,
                labelMl: pinnedTarget.labelMl,
                mode: gpsMode,
                startAutoRide: false,
                action: 'spawn',
              });
              onClose();
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[10px] font-black cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>നേരിട്ട് പോകുക</span>
          </button>
        </div>
      </div>
    </div>
  );
};
