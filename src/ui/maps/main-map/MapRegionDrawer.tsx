import React from 'react';
import { ChevronDown, ChevronUp, Globe2 } from 'lucide-react';
import {
  WORLD_COUNTRIES_DIRECTORY,
  type WorldCountryMapEntry,
} from '../../../world/globe/worldGlobeData';
import { ANNOUNCEMENT_BAYS } from '../../../utils/mahalluLoopRoute';

export interface MapRegionDrawerProps {
  countryDrawerOpen: boolean;
  onToggleDrawer: () => void;
  selectedCountry: WorldCountryMapEntry | null;
  selectedCountryId: string | null;
  hasPinnedTarget: boolean;
  onGoToStateLevel: () => void;
  onSelectCountry: (country: WorldCountryMapEntry) => void;
}

export const MapRegionDrawer: React.FC<MapRegionDrawerProps> = ({
  countryDrawerOpen,
  onToggleDrawer,
  selectedCountry,
  selectedCountryId,
  hasPinnedTarget,
  onGoToStateLevel,
  onSelectCountry,
}) => {
  return (
    <div className="bg-slate-950 border-t border-slate-800 text-white shrink-0">
      <div className="w-full flex items-center justify-between gap-2 px-3 py-1.5 hover:bg-slate-900/90 transition-colors">
        <button
          type="button"
          onClick={onToggleDrawer}
          aria-expanded={countryDrawerOpen}
          className="flex-1 flex items-center justify-between gap-2 min-w-0 cursor-pointer text-left"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Globe2 className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            <span className="text-[10.5px] font-black text-sky-100 truncate">
              മേഖലകൾ തിരഞ്ഞെടുക്കൂ ({WORLD_COUNTRIES_DIRECTORY.length})
            </span>
            {selectedCountry && (
              <span className="px-2 py-0.5 rounded-md bg-sky-500/20 border border-sky-400/50 text-[9.5px] font-black text-amber-300 truncate">
                {selectedCountry.nameMl} · {selectedCountry.arabicName}
              </span>
            )}
          </div>
          <span className="inline-flex items-center gap-1 text-[9.5px] font-black text-slate-300 shrink-0">
            <span>{countryDrawerOpen ? 'മറയ്ക്കൂ' : 'തുറക്കൂ'}</span>
            {countryDrawerOpen ? (
              <ChevronDown className="w-3.5 h-3.5 text-sky-300" />
            ) : (
              <ChevronUp className="w-3.5 h-3.5 text-sky-300" />
            )}
          </span>
        </button>

        {selectedCountry && selectedCountry.isHomeCountry && !hasPinnedTarget && (
          <button
            type="button"
            onClick={onGoToStateLevel}
            className="shrink-0 px-2 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[9.5px] font-black cursor-pointer"
          >
            കൈരളിയിലേക്ക്
          </button>
        )}
      </div>

      {countryDrawerOpen && (
        <div className="px-3 pb-2.5 pt-1 max-h-40 overflow-y-auto border-t border-slate-800/80 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1.5">
          {WORLD_COUNTRIES_DIRECTORY.map((country) => {
            const isSel = selectedCountryId === country.id;
            return (
              <button
                key={`cty_sel_${country.id}`}
                type="button"
                onClick={() => onSelectCountry(country)}
                className={`px-2 py-1.5 rounded-xl border text-left transition-colors cursor-pointer ${
                  isSel
                    ? 'bg-sky-400 text-slate-950 border-white shadow'
                    : country.isHomeCountry
                    ? 'bg-emerald-950/75 hover:bg-emerald-900/80 text-emerald-100 border-emerald-500/50'
                    : 'bg-slate-900 hover:bg-slate-800 text-slate-100 border-slate-700/80'
                }`}
              >
                <div className="text-[10px] font-black leading-tight truncate">
                  {country.nameMl}
                </div>
                <div
                  className={`text-[8.5px] font-bold leading-tight mt-0.5 truncate ${
                    isSel ? 'text-slate-900' : 'text-amber-300'
                  }`}
                >
                  {country.arabicName} · {country.continentMl}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export interface MapLegendStripProps {
  showRoadCoverage: boolean;
  coveragePct: number;
  rivalPositions: Array<{ id: string; colorHex: string; label: string }>;
  completedBaysCount: number;
}

export const MapLegendStrip: React.FC<MapLegendStripProps> = ({
  showRoadCoverage,
  coveragePct,
  rivalPositions,
  completedBaysCount,
}) => (
  <div className="flex flex-col gap-1.5 px-3.5 py-2 bg-slate-950 border-t border-slate-800 text-[9px] sm:text-[9.5px] font-black text-slate-200 max-h-32 overflow-y-auto">
    <div className="flex flex-wrap items-center gap-2.5">
      {showRoadCoverage && (
        <>
          <span className="inline-flex items-center gap-1">
            <span className="w-3 h-2 rounded-full bg-[#10B981]" /> നിങ്ങൾ ({coveragePct}%)
          </span>
          {rivalPositions.map((rv) => (
            <span key={`leg_rv_${rv.id}`} className="inline-flex items-center gap-1">
              <span className="w-3 h-2 rounded-full" style={{ backgroundColor: rv.colorHex }} /> {rv.label}
            </span>
          ))}
        </>
      )}
      <span className="inline-flex items-center gap-1">
        <span className="w-3 h-3 rounded-[2px] bg-[#FF2E97] border border-white" /> ലക്ഷ്യം
      </span>
      <span className="inline-flex items-center gap-1">
        <span className="px-1 rounded bg-[#0D9488] text-white text-[8px]">B</span> ബസ് സ്റ്റോപ്പ്
      </span>
      <span className="inline-flex items-center gap-1">
        <span className="px-1 rounded bg-[#1D4ED8] text-white text-[8px]">P</span> പാർക്കിംഗ്
      </span>
      <span className="inline-flex items-center gap-1">
        <span className="px-1 rounded bg-[#F472B6] text-slate-950 text-[8px]">⌂</span> മേൽക്കൂര & കോമ്പൗണ്ട്
      </span>
      <span className="inline-flex items-center gap-1">
        <span className="px-1 rounded bg-[#10B981] text-white text-[8px]">✓</span> പൂർത്തിയായി ({completedBaysCount}/{ANNOUNCEMENT_BAYS.length})
      </span>
    </div>
  </div>
);
