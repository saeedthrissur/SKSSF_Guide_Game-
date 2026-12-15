/**
 * Tabbed World Expansion, 8 Airports, 4 Inter-State Regions, 100 History Scrolls,
 * Kids Easy-Drive Mode & Scenic Photo Album Modal (Step 9)
 *
 * Strictly tabbed (5 separated tabs) — never stacks unrelated topics in long-scrolling windows.
 * Zero Three.js imports (safe for 2D/UI chunks).
 */
import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Camera,
  CheckCircle2,
  Compass,
  Cpu,
  Globe2,
  MapPin,
  Navigation,
  Plane,
  ShieldCheck,
  Ship,
  Sparkles,
  X,
} from 'lucide-react';
import {
  EIGHT_AIRPORTS,
  INTER_STATE_REGIONS,
  SEVEN_CONTINENTS,
  type AirportHubSpec,
  type InterStateRegionId,
  type InterStateRegionMissionSpec,
} from '../../world/regions/globeHierarchy';
import {
  HUNDRED_HISTORY_SCROLLS,
  type HistoryScrollSpec,
} from '../../education/historyScrollsRegistry';
import {
  addGalleryItem,
  loadPhoneGallery,
} from '../../ui/phone/phoneStorage';
import type { PhoneGalleryItem } from '../../ui/phone/phoneTypes';

export type WorldExpansionTabId = 'globe' | 'airports' | 'regions' | 'scrolls' | 'family';

export interface WorldExpansionHubModalProps {
  open: boolean;
  onClose: () => void;
  initialTab?: WorldExpansionTabId;
  activeRegionId: InterStateRegionId;
  completedRegionMissionIds: readonly string[];
  collectedScrollIds: readonly string[];
  kidsEasyDriveMode: boolean;
  robotHelperEnabled?: boolean;
  currentLocationMl: string;
  playerX: number;
  playerZ: number;
  onOpen3DGlobe: () => void;
  onSelectRegion: (regionId: InterStateRegionId) => void;
  onFlyToAirport: (airport: AirportHubSpec) => void;
  onStartRegionMission: (mission: InterStateRegionMissionSpec) => void;
  onBoardWaterMetro: () => void;
  onBoardSeaplane: () => void;
  onLocateScroll: (scroll: HistoryScrollSpec) => void;
  onToggleKidsEasyDrive: (enabled: boolean) => void;
  onToggleRobotHelper?: (enabled: boolean) => void;
  onCaptureScenicSnapshot: () => string;
  onNotifyToast: (msgMl: string) => void;
}

const TABS: readonly {
  id: WorldExpansionTabId;
  labelMl: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'globe', labelMl: '3D ഗ്ലോബ്', icon: Globe2 },
  { id: 'airports', labelMl: 'എയർപോർട്ട്', icon: Plane },
  { id: 'regions', labelMl: 'കേരള ജില്ല', icon: Compass },
  { id: 'scrolls', labelMl: '100 ചുരുളുകൾ', icon: BookOpen },
  { id: 'family', labelMl: 'ഫാമിലി & ആൽബം', icon: Camera },
];

export const WorldExpansionHubModal: React.FC<WorldExpansionHubModalProps> = ({
  open,
  onClose,
  initialTab = 'regions',
  activeRegionId,
  completedRegionMissionIds,
  collectedScrollIds,
  kidsEasyDriveMode,
  robotHelperEnabled = false,
  currentLocationMl,
  playerX,
  playerZ,
  onOpen3DGlobe,
  onSelectRegion,
  onFlyToAirport,
  onStartRegionMission,
  onBoardWaterMetro,
  onBoardSeaplane,
  onLocateScroll,
  onToggleKidsEasyDrive,
  onToggleRobotHelper,
  onCaptureScenicSnapshot,
  onNotifyToast,
}) => {
  const [tab, setTab] = useState<WorldExpansionTabId>(initialTab);
  const [scrollRegionFilter, setScrollRegionFilter] = useState<InterStateRegionId>(activeRegionId);
  const [albumItems, setAlbumItems] = useState<PhoneGalleryItem[]>(() =>
    loadPhoneGallery().filter((i) => i.album === 'camera')
  );

  const filteredScrolls = useMemo(
    () => HUNDRED_HISTORY_SCROLLS.filter((s) => s.regionId === scrollRegionFilter),
    [scrollRegionFilter]
  );

  const collectedSet = useMemo(() => new Set(collectedScrollIds), [collectedScrollIds]);

  if (!open) return null;

  const domesticAirports = EIGHT_AIRPORTS.filter((a) => a.category === 'domestic');
  const internationalAirports = EIGHT_AIRPORTS.filter((a) => a.category === 'international');

  const handleSnapScenicPostcard = () => {
    const dataUrl = onCaptureScenicSnapshot();
    if (!dataUrl) {
      onNotifyToast('📸 3D ക്യാമറ ദൃശ്യം തയ്യാറാകുന്നതേയുള്ളൂ — അല്പം കഴിഞ്ഞ് ശ്രമിക്കൂ!');
      return;
    }
    const regionObj = INTER_STATE_REGIONS.find((r) => r.id === activeRegionId);
    const nextItem: PhoneGalleryItem = {
      id: `scenic_${Date.now()}`,
      album: 'camera',
      kind: 'photo',
      orientation: 'landscape',
      dataUrl,
      captionMl: `${regionObj?.nameMl ?? 'കൈരളി'} · ${currentLocationMl} (സീനിക് ആൽബം)`,
      locationNameMl: currentLocationMl,
      worldX: Math.round(playerX),
      worldZ: Math.round(playerZ),
      createdAtMs: Date.now(),
    };
    const updated = addGalleryItem(nextItem);
    setAlbumItems(updated.filter((i) => i.album === 'camera'));
    onNotifyToast('📸 സീനിക് ഫോട്ടോ ആൽബത്തിലും ഫോൺ ഗാലറിയിലും സേവ് ചെയ്തു!');
  };

  return (
    <div
      data-hud-block
      className="fixed inset-0 z-[115] bg-slate-950/88 flex items-center justify-center p-2 sm:p-4"
    >
      <div className="w-full max-w-3xl max-h-[88vh] rounded-3xl bg-slate-900 border border-sky-400/40 shadow-2xl flex flex-col overflow-hidden text-white">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 px-4 py-3 bg-slate-950/90 border-b border-white/10">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-2xl bg-sky-500/20 border border-sky-400/50 flex items-center justify-center shrink-0">
              <Globe2 className="w-5 h-5 text-sky-300" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-black truncate">
                ഉരുണ്ട ഭൂമി (3D ഗ്ലോബ്) · കേരള ജില്ല & ഫാമിലി ഹബ്
              </div>
              <div className="text-[10.5px] text-slate-300 truncate">
                7 ഭൂഖണ്ഡങ്ങൾ (മണൽ/ഗ്രൗണ്ട് തീരം) · കേരളത്തിലെ ഏക നിർമ്മിത ജില്ല · വാട്ടർ മെട്രോ · 100 ചുരുളുകൾ
              </div>
            </div>
          </div>
          <button
            type="button"
            aria-label="അടയ്ക്കുക"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/15 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 5 Clean Separated Tabs */}
        <div className="flex items-center gap-1 px-3 py-2 bg-slate-950/60 border-b border-white/10 overflow-x-auto">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`shrink-0 px-3 py-1.5 rounded-xl text-[11px] font-black inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
                  active
                    ? 'bg-sky-400 text-slate-950 border-white'
                    : 'bg-slate-800/80 hover:bg-slate-800 text-slate-200 border-white/10'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.labelMl}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Content Body */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-3">
          {/* TAB 1: 3D SPHERICAL GLOBE LAUNCHER + 7 CONTINENTS OVERVIEW */}
          {tab === 'globe' && (
            <div className="space-y-3">
              <div className="rounded-2xl bg-gradient-to-br from-sky-950 via-slate-900 to-indigo-950 border border-sky-400/40 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-sm font-black text-sky-200">
                    ഉരുണ്ട ഭൂമി · 3D സ്ഫെറിക്കൽ ഗ്ലോബ് (7 ഭൂഖണ്ഡങ്ങൾ)
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    7 ഭൂഖണ്ഡങ്ങളുടെയും യഥാർത്ഥ കടൽത്തീരങ്ങൾ (മണൽപരപ്പ് / ഗ്രൗണ്ട് മാത്രം), കേരളത്തിലെ ഏക നിർമ്മിത ജില്ല (മലബാർ — അൽ ബയാൻ), തത്സമയ പകൽ-രാത്രി സൂര്യപ്രകാശം, ചന്ദ്രൻ, 360° തടസ്സരഹിത ഭ്രമണം എന്നിവ കാണാം.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpen3DGlobe();
                  }}
                  className="shrink-0 px-4 py-2.5 rounded-2xl bg-sky-400 hover:bg-sky-300 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 shadow-lg cursor-pointer"
                >
                  <Globe2 className="w-4 h-4" />
                  <span>3D ഗ്ലോബ് തുറക്കുക</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {SEVEN_CONTINENTS.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-2xl bg-slate-800/75 border border-white/10 p-3 flex items-start justify-between gap-2"
                  >
                    <div>
                      <div className="text-xs font-black text-white">
                        {c.nameMl}{' '}
                        <span className="text-amber-300 font-bold">({c.arabicName})</span>
                      </div>
                      <div className="text-[10.5px] text-slate-300 mt-0.5">{c.summaryMl}</div>
                    </div>
                    <span
                      className="w-3 h-3 rounded-full shrink-0 mt-1"
                      style={{ backgroundColor: c.colorHex }}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 2: 8 AIRPORTS (4 DOMESTIC + 4 INTERNATIONAL SIC HUBS) + SEAPLANE */}
          {tab === 'airports' && (
            <div className="space-y-3">
              {/* Seaplane & Water Metro Highlight Bar */}
              <div className="rounded-2xl bg-sky-950/75 border border-sky-400/40 p-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-black text-sky-200">
                    സീപ്ലെയിൻ & വാട്ടർ മെട്രോ (കായൽ & കടൽ യാത്ര)
                  </div>
                  <div className="text-[10.5px] text-slate-300">
                    വെള്ളത്തിൽ നിന്ന് പറന്നുയരാനും ഇറങ്ങാനും സീപ്ലെയിൻ അല്ലെങ്കിൽ ഇലക്ട്രിക് വാട്ടർ മെട്രോ തിരഞ്ഞെടുക്കാം.
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onBoardSeaplane();
                      onClose();
                    }}
                    className="px-3 py-1.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 text-[11px] font-black inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plane className="w-3.5 h-3.5" />
                    <span>സീപ്ലെയിൻ</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onBoardWaterMetro();
                      onClose();
                    }}
                    className="px-3 py-1.5 rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 text-[11px] font-black inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Ship className="w-3.5 h-3.5" />
                    <span>വാട്ടർ മെട്രോ</span>
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-black text-sky-300">
                  4 ആഭ്യന്തര വിമാനത്താവളങ്ങൾ (Domestic Airports)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {domesticAirports.map((ap) => (
                    <div
                      key={ap.code}
                      className="rounded-2xl bg-slate-800/80 border border-white/10 p-3 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-black text-white truncate">
                          [{ap.code}] {ap.nameMl}
                        </div>
                        <div className="text-[10.5px] text-amber-300 font-bold">
                          {ap.arabicName} · {ap.flightDurationLabelMl}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onFlyToAirport(ap);
                          onClose();
                        }}
                        className="shrink-0 px-2.5 py-1.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 text-[10.5px] font-black cursor-pointer"
                      >
                        യാത്ര
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-black text-amber-300">
                  4 അന്താരാഷ്ട്ര SIC എയർപോർട്ടുകൾ (دُبَيْ · جُدَّة · اَلدَّوْحَة · اَلرِّيَاض)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {internationalAirports.map((ap) => (
                    <div
                      key={ap.code}
                      className="rounded-2xl bg-slate-800/80 border border-amber-400/25 p-3 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-black text-white truncate">
                          [{ap.code}] {ap.nameMl}
                        </div>
                        <div className="text-[10.5px] text-amber-300 font-bold">
                          {ap.arabicName} · +{ap.rewardCoins} കോയിൻ
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onFlyToAirport(ap);
                          onClose();
                        }}
                        className="shrink-0 px-2.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[10.5px] font-black cursor-pointer"
                      >
                        ഫ്ലൈറ്റ്
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: 4 INTER-STATE REGIONS & REGIONAL MISSIONS */}
          {tab === 'regions' && (
            <div className="space-y-2.5">
              {INTER_STATE_REGIONS.map((reg) => {
                const isCurrent = reg.id === activeRegionId;
                return (
                  <div
                    key={reg.id}
                    className={`rounded-2xl p-3.5 border space-y-2 ${
                      isCurrent
                        ? 'bg-emerald-950/60 border-emerald-400/60'
                        : 'bg-slate-800/75 border-white/10'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-black text-white flex items-center gap-2">
                          <span>{reg.nameMl}</span>
                          <span className="text-xs text-amber-300 font-bold">
                            ({reg.arabicName})
                          </span>
                          {isCurrent && (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-400 text-slate-950 text-[10px] font-black">
                              ഇപ്പോൾ ഇവിടെ
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-300 mt-0.5">
                          {reg.climateNoteMl}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectRegion(reg.id);
                          onClose();
                        }}
                        className="px-3 py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-[11px] font-black cursor-pointer"
                      >
                        {isCurrent ? 'വീണ്ടും പ്രവേശിക്കുക' : 'ഈ മേഖലയിലേക്ക് പോകുക'}
                      </button>
                    </div>

                    {/* Regional Missions */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                      {reg.missions.map((m) => {
                        const done = completedRegionMissionIds.includes(m.id);
                        return (
                          <div
                            key={m.id}
                            className="rounded-xl bg-slate-950/70 border border-white/10 p-2.5 flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="text-[11px] font-black text-amber-200 truncate flex items-center gap-1">
                                {done && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                                <span>{m.titleMl}</span>
                              </div>
                              <div className="text-[10px] text-slate-400 line-clamp-2 mt-0.5">
                                {m.descriptionMl}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                onStartRegionMission(m);
                                onClose();
                              }}
                              className="shrink-0 px-2.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[10px] font-black cursor-pointer"
                            >
                              തുടങ്ങുക
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 4: 100 COLLECTIBLE HISTORY SCROLLS */}
          {tab === 'scrolls' && (
            <div className="space-y-3">
              <div className="rounded-2xl bg-amber-950/50 border border-amber-400/40 p-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-black text-amber-200">
                    100 ചരിത്ര ചുരുളുകൾ (Collectible History Scrolls)
                  </div>
                  <div className="text-[11px] text-slate-200">
                    ശേഖരിച്ചത്:{' '}
                    <span className="text-amber-300 font-black tabular-nums">
                      {collectedScrollIds.length} / 100
                    </span>{' '}
                    (ഓരോ ചുരുളിനും +15 കോയിൻ!)
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  {INTER_STATE_REGIONS.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setScrollRegionFilter(r.id)}
                      className={`px-2 py-1 rounded-lg text-[10px] font-black border cursor-pointer ${
                        scrollRegionFilter === r.id
                          ? 'bg-amber-400 text-slate-950 border-white'
                          : 'bg-slate-800 text-slate-200 border-white/10'
                      }`}
                    >
                      {r.nameMl.split(' ')[0]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {filteredScrolls.map((sc) => {
                  const found = collectedSet.has(sc.id);
                  return (
                    <div
                      key={sc.id}
                      className={`rounded-xl p-2.5 border flex items-start justify-between gap-2 ${
                        found
                          ? 'bg-emerald-950/50 border-emerald-400/40'
                          : 'bg-slate-800/75 border-white/10'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-[11px] font-black text-white flex items-center gap-1">
                          {found ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          ) : (
                            <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                          )}
                          <span className="truncate">{sc.titleMl}</span>
                        </div>
                        <div className="text-[10px] text-slate-300 mt-0.5">
                          {found ? sc.factMl : `${sc.arabicHeader} · ശേഖരിക്കാൻ GPS ലൊക്കേറ്റ് ചെയ്യൂ`}
                        </div>
                      </div>
                      {!found && (
                        <button
                          type="button"
                          onClick={() => {
                            onLocateScroll(sc);
                            onClose();
                          }}
                          className="shrink-0 px-2 py-1 rounded-lg bg-sky-400 hover:bg-sky-300 text-slate-950 text-[10px] font-black inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Navigation className="w-3 h-3" />
                          <span>GPS</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 5: KIDS EASY-DRIVE MODE & SCENIC PHOTO ALBUM */}
          {tab === 'family' && (
            <div className="space-y-3">
              {/* Kids Easy-Drive Mode Card */}
              <div className="rounded-2xl bg-emerald-950/60 border border-emerald-400/45 p-3.5 flex items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="text-xs font-black text-emerald-200 inline-flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-300" />
                    <span>കുട്ടികളുടെ ഈസി ഡ്രൈവ് മോഡ് (Kids Easy-Drive Mode)</span>
                  </div>
                  <p className="text-[11px] text-slate-300">
                    കൊച്ചുകുട്ടികൾക്കും കുടുംബങ്ങൾക്കും എളുപ്പത്തിൽ ഓടിക്കാൻ മൃദുവായ സ്റ്റിയറിംഗ്, റോഡ് സെന്ററിംഗ് അസിസ്റ്റ്, സുരക്ഷിത വേഗത നിയന്ത്രണം എന്നിവ ഓൺ ആക്കാം.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleKidsEasyDrive(!kidsEasyDriveMode)}
                  className={`shrink-0 px-4 py-2 rounded-xl text-xs font-black border cursor-pointer transition-colors ${
                    kidsEasyDriveMode
                      ? 'bg-emerald-400 text-slate-950 border-white'
                      : 'bg-slate-800 text-slate-200 border-white/20'
                  }`}
                >
                  {kidsEasyDriveMode ? 'ON (സജീവം)' : 'OFF'}
                </button>
              </div>

              {/* Optional Strictly Aniconic Mechanical Humanoid Robot Helper Card */}
              {onToggleRobotHelper && (
                <div className="rounded-2xl bg-cyan-950/55 border border-cyan-400/45 p-3.5 flex items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="text-xs font-black text-cyan-200 inline-flex items-center gap-1.5">
                      <Cpu className="w-4 h-4 text-cyan-300" />
                      <span>മെക്കാനിക്കൽ റോബോട്ട് സഹായി (Mechanical Robot Helper)</span>
                    </div>
                    <p className="text-[11px] text-slate-300">
                      നടന്നു സഞ്ചരിക്കുമ്പോൾ കൂടെ വരുന്ന 100% മെക്കാനിക്കൽ ഹ്യൂമനോയിഡ് യൂട്ടിലിറ്റി റോബോട്ട് സഹായി (ഓപ്ഷണൽ).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleRobotHelper(!robotHelperEnabled)}
                    className={`shrink-0 px-4 py-2 rounded-xl text-xs font-black border cursor-pointer transition-colors ${
                      robotHelperEnabled
                        ? 'bg-cyan-400 text-slate-950 border-white'
                        : 'bg-slate-800 text-slate-200 border-white/20'
                    }`}
                  >
                    {robotHelperEnabled ? 'ON (സജീവം)' : 'OFF'}
                  </button>
                </div>
              )}

              {/* Scenic Photo Album Integration */}
              <div className="rounded-2xl bg-slate-800/75 border border-white/10 p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-black text-sky-200 inline-flex items-center gap-1.5">
                      <Camera className="w-4 h-4 text-sky-300" />
                      <span>സീനിക് ഫോട്ടോ ആൽബം (Scenic Photo Album)</span>
                    </div>
                    <div className="text-[10.5px] text-slate-300">
                      നിലവിലെ സ്ഥലം: <span className="text-amber-300 font-bold">{currentLocationMl}</span> · ആകെ ചിത്രങ്ങൾ: {albumItems.length}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleSnapScenicPostcard}
                    className="px-3 py-1.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 text-[11px] font-black inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>ഇപ്പോൾ ഫോട്ടോ എടുക്കുക</span>
                  </button>
                </div>

                {albumItems.length === 0 ? (
                  <div className="rounded-xl bg-slate-950/60 border border-dashed border-white/15 p-5 text-center text-xs text-slate-400">
                    ഇതുവരെ ഫോട്ടോകൾ സേവ് ചെയ്തിട്ടില്ല — മുകളിലെ ബട്ടൺ അല്ലെങ്കിൽ ഫോൺ ക്യാമറ ഉപയോഗിച്ച് മനോഹരമായ 3D ദൃശ്യങ്ങൾ പകർത്തൂ!
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {albumItems.slice(0, 9).map((ph) => (
                      <div
                        key={ph.id}
                        className="rounded-xl overflow-hidden bg-slate-950 border border-white/10"
                      >
                        <img
                          src={ph.dataUrl}
                          alt={ph.captionMl}
                          className="w-full h-24 object-cover"
                        />
                        <div className="p-1.5 text-[9.5px] text-slate-200 font-bold truncate flex items-center gap-1">
                          <MapPin className="w-2.5 h-2.5 text-sky-300 shrink-0" />
                          <span className="truncate">{ph.captionMl}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
