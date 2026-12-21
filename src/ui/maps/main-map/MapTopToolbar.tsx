import React from 'react';
import {
  Clock,
  Globe2,
  Map as MapIcon,
  MapPin,
  Navigation,
  Search,
  Sparkles,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  MALABAR_DISTRICT_SPEC,
  type GpsTravelMode,
  type SearchableMalabarPlace,
} from '../../../world/regions/malabarPlacesRegistry';
import {
  SERVICE_STATION_SPECS,
  type ServiceStationSpec,
} from '../../../world/service-stations/stationsRegistry';
import { MOBILE_SHOP_LANDMARK_SPEC } from '../../../world/buildings/mobile-shop/manifest';
import type { WorldCountryMapEntry } from '../../../world/globe/worldGlobeData';
import type { NavigationGuidance } from '../../../utils/mahalluLoopRoute';
import {
  MAP_MAX_ZOOM,
  MAP_MIN_ZOOM,
  PRIMARY_MAP_LEVEL_TABS,
  type PrimaryMapLevelId,
} from '../semanticZoomLayers';
import type { CustomMapDestinationSelection } from './mainMapTypes';

export interface MapTopToolbarProps {
  showRoadCoverage: boolean;
  coveragePct: number;
  freeRoam: boolean;
  activeCustomDestination: { x: number; z: number; labelMl: string; mode: GpsTravelMode } | null;
  activeLayerTitleMl: string;
  masjidGateOpen: boolean;
  madrasaGateOpen: boolean;
  navGuidance: NavigationGuidance;
  missedMicCount: number;
  mapZoom: number;
  onZoomOut: () => void;
  onZoomIn: () => void;
  searchOpen: boolean;
  onToggleSearchOpen: () => void;
  searchQuery: string;
  onChangeSearchQuery: (q: string) => void;
  searchFocused: boolean;
  onSetSearchFocused: (focused: boolean) => void;
  onClearSearch: () => void;
  matchingCountries: WorldCountryMapEntry[];
  searchResults: SearchableMalabarPlace[];
  formatCountryLabel: (country: WorldCountryMapEntry, expanded?: boolean) => string;
  onSelectCountry: (country: WorldCountryMapEntry) => void;
  onSelectSearchPlace: (place: SearchableMalabarPlace) => void;
  gpsMode: GpsTravelMode;
  onSelectCustomDestination?: (dest: CustomMapDestinationSelection | null) => void;
  timelineOpen: boolean;
  visitedCount: number;
  onToggleTimeline: () => void;
  navigationOn: boolean;
  onToggleNavigation: () => void;
  onClose: () => void;
  pinAutoRidePromptMl: string | null;
  activePrimaryLevel: PrimaryMapLevelId;
  onSelectLevelTab: (levelId: PrimaryMapLevelId) => void;
  onOpen3DGlobe?: () => void;
  activePinnedLabelMl?: string | null;
  onQuickPinServiceStation?: (station: ServiceStationSpec) => void;
  onQuickPinMobileShop?: () => void;
}

export const MapTopToolbar: React.FC<MapTopToolbarProps> = ({
  showRoadCoverage,
  coveragePct,
  freeRoam,
  activeCustomDestination,
  activeLayerTitleMl,
  masjidGateOpen,
  madrasaGateOpen,
  navGuidance,
  missedMicCount,
  mapZoom,
  onZoomOut,
  onZoomIn,
  searchOpen,
  onToggleSearchOpen,
  searchQuery,
  onChangeSearchQuery,
  searchFocused,
  onSetSearchFocused,
  onClearSearch,
  matchingCountries,
  searchResults,
  formatCountryLabel,
  onSelectCountry,
  onSelectSearchPlace,
  gpsMode,
  onSelectCustomDestination,
  timelineOpen,
  visitedCount,
  onToggleTimeline,
  navigationOn,
  onToggleNavigation,
  onClose,
  pinAutoRidePromptMl,
  activePrimaryLevel,
  onSelectLevelTab,
  onOpen3DGlobe,
  activePinnedLabelMl,
  onQuickPinServiceStation,
  onQuickPinMobileShop,
}) => {
  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 px-2 py-1.5 sm:px-3.5 sm:py-2 bg-slate-950 border-b border-slate-800 text-white shrink-0">
        <div className="flex items-center justify-between gap-1.5 min-w-0 flex-1">
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            <MapIcon className="w-4 h-4 text-blue-400 shrink-0" />
            <div className="min-w-0 flex-1">
              <h3 className="text-[11px] sm:text-sm font-black text-white leading-tight truncate">
                {MALABAR_DISTRICT_SPEC.nameMl} · {MALABAR_DISTRICT_SPEC.stateMl}
                {showRoadCoverage ? ` · ${coveragePct}%` : ''}
              </h3>
              <p className="text-[9px] sm:text-[10px] font-bold text-blue-200 leading-tight truncate">
                {freeRoam
                  ? activeCustomDestination
                    ? `📍 ലക്ഷ്യം: ${activeCustomDestination.labelMl} · ${activeLayerTitleMl}`
                    : `ഓപ്പൺ വേൾഡ് · ${activeLayerTitleMl}`
                  : masjidGateOpen
                  ? 'പള്ളി ഗേറ്റ് തുറന്നിരിക്കുന്നു — നീല റൂട്ടിലൂടെ പള്ളി പാർക്കിംഗിൽ എത്തൂ.'
                  : madrasaGateOpen
                  ? 'അൽബിർ പ്രീ-സ്കൂൾ ഗേറ്റ് തുറന്നു — പൂന്തോട്ടത്തിന് അരികിൽ പാർക്ക് ചെയ്യൂ.'
                  : navGuidance.allCovered
                  ? 'എല്ലാ റോഡുകളിലും അനൗൺസ്‌മെന്റ് പൂർത്തിയായി!'
                  : missedMicCount > 0
                  ? 'ഓറഞ്ച് ഭാഗങ്ങളിൽ മൈക്ക് OFF ആയിരുന്നു — നീല റൂട്ടിലൂടെ വീണ്ടും പോകൂ!'
                  : `നിലവിലെ ലെയർ: ${activeLayerTitleMl}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="വലിയ മാപ്പ് അടയ്ക്കാം"
            className="sm:hidden inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[9.5px] font-black cursor-pointer shrink-0 whitespace-nowrap"
          >
            <X className="w-3.5 h-3.5 shrink-0" />
            <span>തിരികെ</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-1 sm:gap-1.5 shrink-0">
          <div className="inline-flex items-center gap-0.5 p-0.5 rounded-xl bg-slate-900 border border-slate-700 shrink-0">
            <button
              type="button"
              onClick={onZoomOut}
              disabled={mapZoom <= MAP_MIN_ZOOM + 0.0002}
              aria-label="മാപ്പ് സൂം ഔട്ട്"
              title="സൂം ഔട്ട് (−)"
              className="w-6.5 h-6.5 sm:w-7 sm:h-7 inline-flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-slate-200 text-sm font-black cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onZoomIn}
              disabled={mapZoom >= MAP_MAX_ZOOM - 0.01}
              aria-label="മാപ്പ് സൂം ഇൻ"
              title="സൂം ഇൻ (+)"
              className="w-6.5 h-6.5 sm:w-7 sm:h-7 inline-flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-emerald-300 text-sm font-black cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onToggleSearchOpen}
              aria-label="സ്ഥലം തിരയൂ"
              title="തിരയൂ (Search)"
              aria-expanded={searchOpen}
              className={`w-6.5 h-6.5 sm:w-7 sm:h-7 inline-flex items-center justify-center rounded-xl border cursor-pointer transition-colors shrink-0 ${
                searchOpen
                  ? 'bg-sky-400 text-slate-950 border-white'
                  : 'bg-slate-800 hover:bg-slate-700 text-sky-200 border-slate-600'
              }`}
            >
              <Search className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={onToggleTimeline}
              aria-pressed={timelineOpen}
              className={`inline-flex items-center gap-1 px-1.5 sm:px-2 py-1 sm:py-1.5 rounded-xl text-[9.5px] sm:text-[10px] font-black border cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                timelineOpen
                  ? 'bg-amber-400 text-slate-950 border-amber-200'
                  : 'bg-slate-800 text-amber-200 border-amber-500/50 hover:bg-slate-700'
              }`}
            >
              <Clock className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
              <span>ടൈംലൈൻ</span>
              {visitedCount > 0 && (
                <span className="px-1 rounded-md bg-slate-950/75 text-amber-300 text-[8.5px] tabular-nums">
                  {visitedCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onToggleNavigation}
              className={`inline-flex items-center gap-1 px-1.5 sm:px-2 py-1 sm:py-1.5 rounded-xl text-[9.5px] sm:text-[10px] font-black border cursor-pointer whitespace-nowrap shrink-0 ${
                navigationOn
                  ? 'bg-blue-500 text-white border-blue-200'
                  : 'bg-slate-800 text-slate-200 border-slate-600'
              }`}
            >
              <Navigation className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
              <span>{navigationOn ? 'GPS ON' : 'GPS OFF'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="വലിയ മാപ്പ് അടയ്ക്കാം"
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[10px] font-black cursor-pointer whitespace-nowrap shrink-0"
            >
              <X className="w-3.5 h-3.5 shrink-0" />
              <span>തിരികെ</span>
            </button>
          </div>
        </div>
      </div>

      {pinAutoRidePromptMl && (
        <div className="px-3.5 py-1.5 bg-amber-500/20 border-b border-amber-400/45 text-[11px] font-black text-amber-200 flex items-center gap-2">
          <MapPin className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span>{pinAutoRidePromptMl}</span>
        </div>
      )}

      <div className="px-2.5 py-1 sm:px-3 sm:py-1.5 bg-slate-900 border-b border-slate-800 space-y-1.5 z-20 shrink-0">
        {searchOpen && (
          <div className="relative flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onFocus={() => onSetSearchFocused(true)}
                onChange={(e) => {
                  onChangeSearchQuery(e.target.value);
                  onSetSearchFocused(true);
                }}
                placeholder="സ്ഥലം, റോഡ്, ജില്ല അല്ലെങ്കിൽ മേഖല തിരയൂ (ഉദാ: അൽബിർ, കൈരളി, ദക്ഷിണ ഭാരതം)..."
                className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-sky-400 outline-none text-[11px] font-bold text-white placeholder:text-slate-400"
              />
              <button
                type="button"
                onClick={onClearSearch}
                aria-label="തിരച്ചിൽ അടയ്ക്കാം"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>

              {searchFocused && (matchingCountries.length > 0 || searchResults.length > 0) && (
                <div className="absolute left-0 right-0 top-full mt-1 rounded-xl bg-slate-950 border border-slate-700 shadow-2xl overflow-hidden max-h-64 overflow-y-auto z-30">
                  {matchingCountries.map((country) => (
                    <button
                      key={`srch_cty_${country.id}`}
                      type="button"
                      onClick={() => {
                        onChangeSearchQuery(country.nameMl);
                        onSelectCountry(country);
                      }}
                      className="w-full flex items-center justify-between gap-2 px-3 py-2 hover:bg-slate-800/90 border-b border-slate-800/70 text-left cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-[11px] font-black text-sky-200 truncate">
                          {formatCountryLabel(country, true)}
                        </p>
                        <p className="text-[9.5px] font-semibold text-slate-400 truncate">
                          {country.continentMl} · 2D ലോക മാപ്പിലേക്ക് സൂം ചെയ്യൂ
                        </p>
                      </div>
                      <span className="px-2 py-0.5 rounded-lg bg-sky-500/20 border border-sky-400/50 text-sky-200 text-[9px] font-black shrink-0">
                        കാണുക
                      </span>
                    </button>
                  ))}
                  {searchResults.map((place) => (
                    <div
                      key={place.id}
                      className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 px-3 py-2 hover:bg-slate-800/80 border-b border-slate-800/70 last:border-b-0"
                    >
                      <button
                        type="button"
                        onClick={() => onSelectSearchPlace(place)}
                        className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <span className="text-sm shrink-0">{place.icon}</span>
                        <div className="min-w-0">
                          <p className="text-[11px] font-black text-white truncate">{place.nameMl}</p>
                          <p className="text-[9.5px] font-semibold text-slate-400 truncate">
                            {place.subtitleMl}
                          </p>
                        </div>
                      </button>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            onSelectSearchPlace(place);
                            onSelectCustomDestination?.({
                              x: place.x,
                              z: place.z,
                              labelMl: place.nameMl,
                              mode: gpsMode,
                              startAutoRide: false,
                              action: 'pin',
                            });
                          }}
                          className="px-2 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[9.5px] font-black inline-flex items-center gap-0.5 cursor-pointer"
                          title="പിൻ & GPS റൂട്ട്"
                        >
                          <MapPin className="w-3 h-3" />
                          <span>പിൻ</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectCustomDestination?.({
                              x: place.x,
                              z: place.z,
                              labelMl: place.nameMl,
                              mode: gpsMode,
                              startAutoRide: true,
                              action: 'auto_travel',
                            });
                            onClose();
                          }}
                          className="px-2 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[9.5px] font-black inline-flex items-center gap-0.5 cursor-pointer"
                          title="ഓട്ടോ-ഡ്രൈവ് / ഓട്ടോ-യാത്ര"
                        >
                          <Navigation className="w-3 h-3" />
                          <span>ഓട്ടോ</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectCustomDestination?.({
                              x: place.x,
                              z: place.z,
                              labelMl: place.nameMl,
                              mode: gpsMode,
                              startAutoRide: false,
                              action: 'spawn',
                            });
                            onClose();
                          }}
                          className="px-2 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[9.5px] font-black inline-flex items-center gap-0.5 cursor-pointer"
                          title="നേരിട്ട് പോകുക / സ്പോൺ"
                        >
                          <Sparkles className="w-3 h-3" />
                          <span>പോകുക</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-2">
          <div
            role="tablist"
            aria-label="2D മാപ്പ് സൂം ലെവലുകൾ"
            className="flex items-center gap-0.5 sm:gap-1 p-0.5 rounded-xl bg-slate-950 border border-slate-800 overflow-x-auto flex-1 min-w-0"
          >
            {PRIMARY_MAP_LEVEL_TABS.map((tab) => {
              const isActive = activePrimaryLevel === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onSelectLevelTab(tab.id)}
                  title={tab.subtitleMl}
                  className={`flex-1 shrink-0 px-1.5 sm:px-2.5 py-1 rounded-lg text-[9.5px] sm:text-[10.5px] font-black whitespace-nowrap transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-sky-400 text-slate-950 shadow-sm'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  {tab.labelMl}
                </button>
              );
            })}
          </div>

          {onOpen3DGlobe && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpen3DGlobe();
              }}
              title="3D ഉരുണ്ട ഭൂഗോളം തുറക്കുക"
              className="inline-flex items-center gap-1 px-2 sm:px-3 py-1 sm:py-1.5 rounded-xl text-[9.5px] sm:text-[10.5px] font-black whitespace-nowrap border border-amber-400/75 bg-amber-400/15 hover:bg-amber-400/25 text-amber-200 cursor-pointer shrink-0 shadow-sm"
            >
              <Globe2 className="w-3.5 h-3.5 shrink-0 text-amber-300" />
              <span>ഗ്ലോബ്</span>
            </button>
          )}
        </div>

        {onQuickPinServiceStation && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 pt-0.5">
            <span className="text-[9.5px] font-black text-sky-300 whitespace-nowrap shrink-0 flex items-center gap-1">
              <MapPin className="w-3 h-3" />
              <span>സർവീസ് GPS:</span>
            </span>
            {SERVICE_STATION_SPECS.map((st) => {
              const labelMap: Record<string, { icon: string; short: string }> = {
                vehicle_wash: { icon: '🧼', short: 'വാഹന വാഷ്' },
                paint_shop: { icon: '🎨', short: 'പെയിന്റ് ഷോപ്പ്' },
                mechanic_garage: { icon: '🔧', short: 'മെക്കാനിക് ഗാരേജ്' },
                ship_drydock: { icon: '⚓', short: 'കപ്പൽ ഡ്രൈഡോക്ക്' },
              };
              const meta = labelMap[st.kind] || { icon: '🛠️', short: st.nameMl };
              const isPinned = activePinnedLabelMl === st.nameMl;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => onQuickPinServiceStation(st)}
                  title={`${st.nameMl} — 1-ടാപ്പ് ജി.പി.എസ് പിൻ`}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-black whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                    isPinned
                      ? 'bg-emerald-400 text-slate-950 border-white shadow-xs'
                      : 'bg-slate-950 hover:bg-slate-800 text-slate-100 border-slate-700'
                  }`}
                >
                  <span>{meta.icon}</span>
                  <span>{meta.short}</span>
                </button>
              );
            })}
            {onQuickPinMobileShop && (
              <button
                type="button"
                onClick={onQuickPinMobileShop}
                title={`${MOBILE_SHOP_LANDMARK_SPEC.nameMl} — 1-ടാപ്പ് ജി.പി.എസ് പിൻ`}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-black whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                  activePinnedLabelMl === MOBILE_SHOP_LANDMARK_SPEC.nameMl
                    ? 'bg-emerald-400 text-slate-950 border-white shadow-xs'
                    : 'bg-slate-950 hover:bg-slate-800 text-emerald-200 border-emerald-500/60'
                }`}
              >
                <span>📱</span>
                <span>മൊബൈൽ ഷോപ്പ്</span>
              </button>
            )}
          </div>
        )}
      </div>
    </>
  );
};
