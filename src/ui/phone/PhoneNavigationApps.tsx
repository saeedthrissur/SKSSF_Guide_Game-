/**
 * Phone Navigation, Timeline, Standard Compass (NO Qibla) & 4-Season Weather Apps (Step 6)
 *
 *  1. PhoneMiniMapApp — Live mini Malabar map + tap-to-expand FullMainMapModal
 *  2. PhoneTimelineApp — Visited places Timeline ("ടൈംലൈൻ") with 1-tap GPS return route
 *  3. PhoneCompassApp — Standard 3D Compass showing live heading + N / E / S / W ONLY (STRICTLY NO Qibla)
 *  4. PhoneWeatherApp — 4-Season Weather ("കാലാവസ്ഥാ ആപ്പ്"):
 *       - മഴക്കാലം (Monsoon): live 3D rain streaks + overcast sky + auto wipers
 *       - മഞ്ഞുകാലം (Winter/Fog): cool mist & dense atmospheric fog
 *       - വേനൽക്കാലം (Summer): bright warm clear Kerala sunlight
 *       - പൂക്കാലം (Spring/Blossom): soft golden light + floating blossom petals
 */

import React, { useEffect, useState } from 'react';
import {
  Clock,
  CloudFog,
  CloudRain,
  Compass,
  Flower2,
  History,
  MapPin,
  Maximize2,
  Navigation,
  Sun,
} from 'lucide-react';
import { MALABAR_DISTINCT_AREAS } from '../../world/regions/malabarPlacesRegistry';
import type { VisitedPlaceTimelineEntry } from '../../storage/visitedPlacesTimelineStore';
import { loadWeatherHistoryLog, WEATHER_HISTORY_UPDATED_EVENT } from './phoneStorage';
import type { WeatherHistoryEntry, WeatherSeason } from './phoneTypes';

/* ==================== 1. MINI GPS MAP APP ==================== */

interface PhoneMiniMapAppProps {
  playerX: number;
  playerZ: number;
  headingRad: number;
  currentLocationMl: string;
  onExpandFullMap: () => void;
  onSetGpsRoute: (x: number, z: number, labelMl: string, mode: 'walking' | 'driving' | 'transit') => void;
}

export const PhoneMiniMapApp: React.FC<PhoneMiniMapAppProps> = ({
  playerX,
  playerZ,
  headingRad,
  currentLocationMl,
  onExpandFullMap,
  onSetGpsRoute,
}) => {
  // Normalize [-300..300] world coordinates to [8..92]% SVG map frame
  const toPct = (v: number) => Math.max(6, Math.min(94, ((v + 300) / 600) * 100));
  const px = toPct(playerX);
  const pz = toPct(playerZ);
  const deg = Math.round(((headingRad * 180) / Math.PI + 360) % 360);

  return (
    <div className="flex flex-col h-full bg-slate-950 text-white p-3 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-black">മിനി GPS മാപ്പ്</h3>
          <p className="text-[10px] text-emerald-300 font-bold">📍 {currentLocationMl}</p>
        </div>
        <button
          type="button"
          onClick={onExpandFullMap}
          className="px-2.5 min-h-[34px] rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-[10.5px] font-black flex items-center gap-1 cursor-pointer shadow"
        >
          <Maximize2 className="w-3.5 h-3.5" />
          <span>വലിയ മാപ്പ്</span>
        </button>
      </div>

      {/* Interactive Mini Malabar Map Surface (Tap to Expand!) */}
      <button
        type="button"
        onClick={onExpandFullMap}
        className="relative flex-1 min-h-[190px] w-full rounded-2xl bg-gradient-to-br from-emerald-950 via-slate-900 to-sky-950 border-2 border-emerald-500/45 overflow-hidden cursor-pointer text-left"
      >
        <svg viewBox="0 0 100 100" className="w-full h-full">
          {/* Subtle road grid */}
          <line x1="12" y1="50" x2="88" y2="50" stroke="#334155" strokeWidth="1.6" />
          <line x1="50" y1="12" x2="50" y2="88" stroke="#334155" strokeWidth="1.6" />
          <rect x="20" y="20" width="60" height="60" rx="8" fill="none" stroke="#475569" strokeWidth="1.3" />
          {/* Locality dots */}
          {MALABAR_DISTINCT_AREAS.slice(0, 12).map((area) => (
            <g key={area.id}>
              <circle cx={toPct(area.x)} cy={toPct(area.z)} r="1.7" fill={area.color} opacity="0.85" />
            </g>
          ))}
          {/* Live Player Arrow */}
          <g transform={`translate(${px}, ${pz}) rotate(${deg})`}>
            <circle r="4.5" fill="#10b981" opacity="0.25" />
            <polygon points="0,-3.4 2.5,3 0,1.8 -2.5,3" fill="#34d399" stroke="#ffffff" strokeWidth="0.6" />
          </g>
        </svg>
        <div className="absolute bottom-2 left-2 right-2 px-2.5 py-1.5 rounded-xl bg-slate-950/85 border border-slate-700 text-[10px] font-bold text-sky-200 flex items-center justify-between">
          <span>7-ലെയർ ഫുൾ മാപ്പ് തുറക്കാൻ തൊടൂ</span>
          <Maximize2 className="w-3.5 h-3.5 text-emerald-300" />
        </div>
      </button>

      {/* Quick 1-Tap Malabar GPS Shortcuts */}
      <div className="grid grid-cols-2 gap-1.5">
        {MALABAR_DISTINCT_AREAS.slice(0, 4).map((area) => (
          <button
            key={area.id}
            type="button"
            onClick={() => onSetGpsRoute(area.x, area.z, area.nameMl, 'driving')}
            className="px-2.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-left flex items-center justify-between gap-1 cursor-pointer"
          >
            <span className="text-[10.5px] font-bold text-slate-200 truncate">{area.nameMl}</span>
            <Navigation className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          </button>
        ))}
      </div>
    </div>
  );
};

/* ==================== 2. VISITED PLACES TIMELINE APP ==================== */

interface PhoneTimelineAppProps {
  visitedTimeline: VisitedPlaceTimelineEntry[];
  onSetGpsRoute: (x: number, z: number, labelMl: string, mode: 'walking' | 'driving' | 'transit') => void;
}

export const PhoneTimelineApp: React.FC<PhoneTimelineAppProps> = ({
  visitedTimeline,
  onSetGpsRoute,
}) => {
  return (
    <div className="flex flex-col h-full bg-slate-950 text-white p-3 space-y-2.5">
      <div>
        <h3 className="text-sm font-black">ടൈംലൈൻ (സന്ദർശിച്ച സ്ഥലങ്ങൾ)</h3>
        <p className="text-[10px] text-slate-400">
          മലബാർ യാത്രയിൽ നിങ്ങൾ കടന്നുപോയ പ്രദേശങ്ങൾ ({visitedTimeline.length})
        </p>
      </div>

      <div className="flex-1 overflow-y-auto space-y-2">
        {visitedTimeline.length === 0 ? (
          <div className="rounded-xl bg-slate-900 border border-slate-800 p-6 text-center text-xs text-slate-400">
            മലബാറിലെ റോഡുകളിലൂടെ യാത്ര ചെയ്യുമ്പോൾ സന്ദർശിച്ച സ്ഥലങ്ങൾ ഇവിടെ രേഖപ്പെടുത്തും.
          </div>
        ) : (
          visitedTimeline.map((entry) => (
            <div
              key={entry.id}
              className="rounded-xl bg-slate-900 border border-slate-800 p-2.5 flex items-center justify-between gap-2"
            >
              <div className="flex items-start gap-2 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-black text-white truncate">{entry.localityMl}</div>
                  <div className="text-[10px] text-slate-400 flex items-center gap-1 truncate">
                    <Clock className="w-3 h-3 shrink-0" />
                    <span>{entry.clockText}</span>
                    {entry.vehicleMl && <span>· {entry.vehicleMl}</span>}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onSetGpsRoute(entry.x, entry.z, entry.localityMl, 'driving')}
                className="px-2.5 min-h-[34px] rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/50 text-sky-200 text-[10px] font-black shrink-0 cursor-pointer"
              >
                GPS →
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

/* ==================== 3. STANDARD 3D COMPASS (STRICTLY NO QIBLA) ==================== */

interface PhoneCompassAppProps {
  headingRad: number;
  currentLocationMl: string;
}

export const PhoneCompassApp: React.FC<PhoneCompassAppProps> = ({
  headingRad,
  currentLocationMl,
}) => {
  const degrees = Math.round((((-headingRad * 180) / Math.PI) % 360 + 360) % 360);
  const cardinalMl =
    degrees >= 337 || degrees < 23
      ? 'വടക്ക് (N)'
      : degrees < 68
      ? 'വടക്കുകിഴക്ക് (NE)'
      : degrees < 113
      ? 'കിഴക്ക് (E)'
      : degrees < 158
      ? 'തെക്കുകിഴക്ക് (SE)'
      : degrees < 203
      ? 'തെക്ക് (S)'
      : degrees < 248
      ? 'തെക്കുപടിഞ്ഞാറ് (SW)'
      : degrees < 293
      ? 'പടിഞ്ഞാറ് (W)'
      : 'വടക്കുപടിഞ്ഞാറ് (NW)';

  return (
    <div className="flex flex-col h-full bg-slate-950 text-white p-3 items-center justify-between">
      <div className="w-full text-center">
        <h3 className="text-sm font-black flex items-center justify-center gap-1.5">
          <Compass className="w-4 h-4 text-sky-400" />
          <span>സ്റ്റാൻഡേർഡ് 3D കോമ്പസ്</span>
        </h3>
        <p className="text-[10px] text-slate-400">📍 {currentLocationMl} · ദിശാസൂചി (N / E / S / W)</p>
      </div>

      {/* Live Rotating Standard Compass Rose (NO Qibla indicator) */}
      <div className="relative w-52 h-52 flex items-center justify-center">
        {/* Top fixed pointer */}
        <div className="absolute -top-1 w-0 h-0 border-l-[7px] border-r-[7px] border-b-[12px] border-l-transparent border-r-transparent border-b-rose-500 z-10" />

        <div
          className="w-48 h-48 rounded-full bg-slate-900 border-4 border-slate-700 shadow-2xl relative flex items-center justify-center transition-transform duration-150"
          style={{ transform: `rotate(${-degrees}deg)` }}
        >
          <span className="absolute top-2.5 text-sm font-black text-rose-400">N · വ</span>
          <span className="absolute right-3 text-sm font-black text-sky-300">E · കി</span>
          <span className="absolute bottom-2.5 text-sm font-black text-slate-300">S · തെ</span>
          <span className="absolute left-3 text-sm font-black text-emerald-300">W · പ</span>

          {/* Crosshair & Needle */}
          <div className="w-24 h-0.5 bg-slate-700/80 absolute" />
          <div className="h-24 w-0.5 bg-slate-700/80 absolute" />
          <div className="w-3 h-20 flex flex-col items-center">
            <div className="w-0 h-0 border-l-[6px] border-r-[6px] border-b-[34px] border-l-transparent border-r-transparent border-b-rose-500" />
            <div className="w-0 h-0 border-l-[6px] border-r-[6px] border-t-[34px] border-l-transparent border-r-transparent border-t-slate-400" />
          </div>
          <div className="w-3.5 h-3.5 rounded-full bg-white border-2 border-slate-950 absolute" />
        </div>
      </div>

      <div className="w-full rounded-2xl bg-slate-900 border border-slate-800 p-3 text-center space-y-1">
        <div className="text-2xl font-black tabular-nums text-emerald-300">{degrees}°</div>
        <div className="text-xs font-black text-white">{cardinalMl}</div>
      </div>
    </div>
  );
};

/* ==================== 4. 4-SEASON WEATHER APP (കാലാവസ്ഥാ ആപ്പ്) ==================== */

interface PhoneWeatherAppProps {
  weatherSeason: WeatherSeason;
  currentLocationMl: string;
  onChangeWeatherSeason: (season: WeatherSeason) => void;
}

const SEASON_CARDS: readonly {
  id: WeatherSeason;
  titleMl: string;
  englishLabel: string;
  tempText: string;
  feelsLikeMl: string;
  humidityText: string;
  windText: string;
  visibilityText: string;
  descMl: string;
  icon: React.FC<{ className?: string }>;
  activeClass: string;
}[] = [
  {
    id: 'summer',
    titleMl: 'തെളിഞ്ഞ വെയിൽ',
    englishLabel: 'Clear Sunny',
    tempText: '32°C',
    feelsLikeMl: 'തെളിഞ്ഞ ആകാശം · നല്ല ദൃശ്യപരത',
    humidityText: '58%',
    windText: '12 km/h',
    visibilityText: '10 km',
    descMl: 'പ്രകാശമുള്ള കേരള വെയിലും സുഗമമായ ഡ്രൈവിംഗും',
    icon: Sun,
    activeClass: 'bg-amber-500/25 border-amber-400 text-amber-100',
  },
  {
    id: 'monsoon',
    titleMl: 'മഴക്കാലം',
    englishLabel: 'Rain / Monsoon',
    tempText: '24°C',
    feelsLikeMl: 'ചാറ്റൽമഴ & 3D കാർമേഘം',
    humidityText: '91%',
    windText: '24 km/h',
    visibilityText: '4.5 km',
    descMl: '3D മഴത്തുള്ളികൾ, കാർമേഘം, ഓട്ടോ വൈപ്പർ ON',
    icon: CloudRain,
    activeClass: 'bg-sky-500/25 border-sky-400 text-sky-100',
  },
  {
    id: 'winter',
    titleMl: 'മഞ്ഞുകാലം',
    englishLabel: 'Fog / Cool Mist',
    tempText: '18°C',
    feelsLikeMl: 'തണുത്ത മൂടൽമഞ്ഞും ഹിമവലയവും',
    humidityText: '82%',
    windText: '8 km/h',
    visibilityText: '2.2 km',
    descMl: 'കുളിർമയുള്ള പ്രഭാത മഞ്ഞും മൂടൽമഞ്ഞും',
    icon: CloudFog,
    activeClass: 'bg-indigo-500/25 border-indigo-300 text-indigo-100',
  },
  {
    id: 'spring',
    titleMl: 'പൂക്കാലം',
    englishLabel: 'Spring / Breeze',
    tempText: '26°C',
    feelsLikeMl: 'ഇളംകാറ്റും സ്വർണ്ണ പ്രകാശവും',
    humidityText: '66%',
    windText: '14 km/h',
    visibilityText: '9.5 km',
    descMl: 'മനോഹരമായ തെളിഞ്ഞ പ്രകാശവും പൂവിതളുകളും',
    icon: Flower2,
    activeClass: 'bg-pink-500/25 border-pink-400 text-pink-100',
  },
];

export const PhoneWeatherApp: React.FC<PhoneWeatherAppProps> = ({
  weatherSeason,
  currentLocationMl,
  onChangeWeatherSeason,
}) => {
  const [historyLog, setHistoryLog] = useState<WeatherHistoryEntry[]>(() =>
    loadWeatherHistoryLog()
  );

  useEffect(() => {
    const sync = () => setHistoryLog(loadWeatherHistoryLog());
    window.addEventListener(WEATHER_HISTORY_UPDATED_EVENT, sync);
    return () => window.removeEventListener(WEATHER_HISTORY_UPDATED_EVENT, sync);
  }, []);

  const active = SEASON_CARDS.find((s) => s.id === weatherSeason) ?? SEASON_CARDS[0];
  const ActiveIcon = active.icon;

  return (
    <div className="flex flex-col h-full bg-slate-950 text-white p-3 space-y-3 overflow-y-auto">
      {/* Live Current Weather Overview */}
      <div className="rounded-2xl bg-gradient-to-br from-slate-900 via-emerald-950/60 to-sky-950 border border-slate-700 p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[10px] font-bold text-emerald-300 truncate">
              📍 {currentLocationMl} · ഇപ്പോഴത്തെ കാലാവസ്ഥ
            </div>
            <div className="text-xl font-black text-white mt-0.5">{active.titleMl}</div>
            <div className="text-[10.5px] text-slate-300">{active.feelsLikeMl}</div>
          </div>
          <div className="text-right shrink-0">
            <ActiveIcon className="w-9 h-9 text-amber-300 ml-auto" />
            <div className="text-xl font-black tabular-nums text-white mt-0.5">{active.tempText}</div>
          </div>
        </div>

        {/* Live Atmospheric Readout Chips */}
        <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-slate-700/70">
          <div className="rounded-xl bg-slate-950/65 px-2 py-1.5 text-center">
            <div className="text-[9px] font-bold text-slate-400">ആർദ്രത</div>
            <div className="text-xs font-black text-sky-200 tabular-nums">{active.humidityText}</div>
          </div>
          <div className="rounded-xl bg-slate-950/65 px-2 py-1.5 text-center">
            <div className="text-[9px] font-bold text-slate-400">കാറ്റ്</div>
            <div className="text-xs font-black text-emerald-200 tabular-nums">{active.windText}</div>
          </div>
          <div className="rounded-xl bg-slate-950/65 px-2 py-1.5 text-center">
            <div className="text-[9px] font-bold text-slate-400">ദൃശ്യപരത</div>
            <div className="text-xs font-black text-amber-200 tabular-nums">{active.visibilityText}</div>
          </div>
        </div>
      </div>

      {/* Weather Override Controls Below */}
      <div className="space-y-1.5">
        <div className="text-[11px] font-black text-slate-300">
          കാലാവസ്ഥ മാറ്റുക (Change Weather):
        </div>

        <div className="grid grid-cols-1 gap-2">
          {SEASON_CARDS.map((card) => {
            const Icon = card.icon;
            const isSelected = card.id === weatherSeason;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => onChangeWeatherSeason(card.id)}
                className={`w-full text-left rounded-xl border-2 p-2.5 flex items-center justify-between gap-2.5 cursor-pointer transition-all ${
                  isSelected
                    ? card.activeClass
                    : 'bg-slate-900 border-slate-800 hover:border-slate-600 text-slate-200'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-slate-950/70 flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5 text-amber-300" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-black text-white">
                      {card.titleMl}{' '}
                      <span className="text-[10px] text-slate-400">({card.englishLabel})</span>
                    </div>
                    <div className="text-[10px] text-slate-300 truncate">{card.descMl}</div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xs font-black tabular-nums">{card.tempText}</div>
                  {isSelected && <div className="text-[9.5px] font-black text-emerald-300">സജീവം ✓</div>}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Synced Weather History Log (കാലാവസ്ഥാ ഹിസ്റ്ററി ലോഗ്) */}
      <div className="space-y-1.5 pt-1 border-t border-slate-800">
        <div className="text-[11px] font-black text-sky-300 flex items-center gap-1.5">
          <History className="w-3.5 h-3.5" />
          <span>കാലാവസ്ഥാ ഹിസ്റ്ററി ലോഗ് ({historyLog.length})</span>
        </div>
        <div className="space-y-1.5">
          {historyLog.slice(0, 6).map((entry) => (
            <div
              key={entry.id}
              className="rounded-xl bg-slate-900 border border-slate-800 px-2.5 py-2 space-y-0.5"
            >
              <div className="flex items-center justify-between gap-2 text-[11px] font-black text-white">
                <span>{entry.seasonLabelMl}</span>
                <span className="text-amber-300 tabular-nums">{entry.tempText}</span>
              </div>
              <div className="text-[10px] text-slate-400 truncate">
                📍 {entry.locationMl} · 🌙 {entry.hijriDateMl} · 📅 {entry.gregorianDateMl}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
