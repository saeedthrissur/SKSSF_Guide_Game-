/**
 * Free Roam Overview & "Start Game" Launcher — SKSSF Guide Game & Digital Ecosystem
 *
 * Presents a clean, high-craft Free Roam Overview Page explaining everything inside
 * Free Roam (open gates, unlocked vehicles, Al-Bayan Township 13-zone district,
 * 7 Continents Globe, Phone Fleet Dialer & Smart Shuttle Taxis, 10m compounds &
 * internal parking, Smartphone Weather/Clock/Hijri Calendar, crash-safe auto-save),
 * with spawn preset choice and a primary "Start Game" (ഗെയിം തുടങ്ങാം) CTA.
 */

import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Compass,
  Globe2,
  MapPin,
  Phone,
  Play,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { AnnouncementVehicleActivity } from '../../components/LazyAnnouncementVehicleActivity';
import { AL_BAYAN_DISTRICT_SPEC } from '../../world/districts/al-bayan-township/alBayanTownshipSpecs';

export type FreeRoamSpawnPreset = 'resume' | 'malabar' | 'al_bayan';

export const FREE_ROAM_SAVE_STORAGE_KEY = 'skssf_free_roam_saved_state_v1';

export interface SavedFreeRoamState {
  x: number;
  y: number;
  z: number;
  headingRad: number;
  onFootMode: boolean;
  vehicleKind?: string;
  savedAt: number;
}

export function loadSavedFreeRoamState(): SavedFreeRoamState | null {
  try {
    const raw = window.localStorage.getItem(FREE_ROAM_SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedFreeRoamState>;
    if (
      typeof parsed.x === 'number' &&
      Number.isFinite(parsed.x) &&
      typeof parsed.z === 'number' &&
      Number.isFinite(parsed.z)
    ) {
      return {
        x: parsed.x,
        y: typeof parsed.y === 'number' && Number.isFinite(parsed.y) ? parsed.y : 0,
        z: parsed.z,
        headingRad: typeof parsed.headingRad === 'number' ? parsed.headingRad : 0,
        onFootMode: typeof parsed.onFootMode === 'boolean' ? parsed.onFootMode : true,
        vehicleKind: typeof parsed.vehicleKind === 'string' ? parsed.vehicleKind : undefined,
        savedAt: typeof parsed.savedAt === 'number' ? parsed.savedAt : Date.now(),
      };
    }
  } catch {
    // ignore corrupted storage
  }
  return null;
}

interface FreeRoamLauncherProps {
  playerDisplayName: string;
  onAwardXp: (amount: number, actionId: string) => void;
  onOpenBadgeStudio?: (presetBadgeId: string) => void;
  onToast?: (msg: string) => void;
  onExitFreeRoam?: () => void;
  onBackHome?: () => void;
}

export const FreeRoamLauncher: React.FC<FreeRoamLauncherProps> = ({
  playerDisplayName,
  onAwardXp,
  onOpenBadgeStudio,
  onExitFreeRoam,
  onBackHome,
}) => {
  const handleExit = onExitFreeRoam ?? onBackHome ?? (() => {});
  const savedPose = useMemo(() => loadSavedFreeRoamState(), []);
  const [started, setStarted] = useState<boolean>(false);
  const [spawnPreset, setSpawnPreset] = useState<FreeRoamSpawnPreset>(
    savedPose ? 'resume' : 'malabar'
  );

  if (started) {
    return (
      <div className="space-y-3">
        <AnnouncementVehicleActivity
          campaignMode="free_roam"
          initialFreeRoamSpawnPreset={spawnPreset}
          allowFreeRoam
          playerDisplayName={playerDisplayName}
          onComplete={() => {}}
          onAwardXp={onAwardXp}
          onOpenBadgeStudio={onOpenBadgeStudio}
          onExitQuickMode={() => setStarted(false)}
        />
      </div>
    );
  }

  return (
    <div className="min-h-[82vh] rounded-3xl bg-slate-950 text-slate-100 border border-emerald-500/25 shadow-2xl overflow-hidden flex flex-col">
      {/* Top Editorial Header Bar */}
      <header className="px-5 sm:px-8 pt-5 pb-4 border-b border-slate-800/90 flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-emerald-950/90 via-slate-950 to-slate-900">
        <button
          type="button"
          onClick={handleExit}
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-300 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          ഹോം മെനുവിലേക്ക്
        </button>
        <div className="text-[11px] font-bold tracking-wider uppercase text-emerald-300/90">
          ഫ്രീ റോമിംഗ് · ഓപ്പൺ വേൾഡ് · {AL_BAYAN_DISTRICT_SPEC.shortNameMl}
        </div>
      </header>

      {/* Top-Placed Primary Action Bar — Instant Start Game Switch at Top, Spawn & Description Below */}
      <div className="px-5 sm:px-8 pt-5 pb-4 bg-gradient-to-b from-emerald-950/60 to-slate-950 border-b border-emerald-500/20 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <p className="text-[11px] font-extrabold tracking-widest uppercase text-amber-300">
              SKSSF QUIZ GAME · مَدِينَةُ الْبَيَانِ وَمَلَبَارْ · FREE ROAM
            </p>
            <h1 className="text-xl sm:text-2xl font-black text-white leading-tight">
              മലബാർ &amp; അൽ ബയാൻ ടൗൺഷിപ്പ് ഫ്രീ റോമിംഗ്
            </h1>
          </div>

          <button
            type="button"
            onClick={() => setStarted(true)}
            className="w-full sm:w-auto sm:min-w-[260px] py-3.5 px-7 rounded-2xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-slate-950 font-black text-base shadow-lg shadow-emerald-900/50 transition-all flex items-center justify-center gap-2.5 cursor-pointer shrink-0"
          >
            <Play className="w-5 h-5 fill-slate-950" />
            <span>ഗെയിം തുടങ്ങാം · Start Game</span>
          </button>
        </div>

        {/* Compact Horizontal Spawn Location Selector directly beneath Top Start CTA */}
        <div className="space-y-2">
          <div className="text-xs font-extrabold text-emerald-300 flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-emerald-400" />
            <span>യാത്ര തുടങ്ങേണ്ട സ്ഥലം തിരഞ്ഞെടുക്കുക:</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {savedPose && (
              <button
                type="button"
                onClick={() => setSpawnPreset('resume')}
                className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                  spawnPreset === 'resume'
                    ? 'bg-emerald-950/85 border-emerald-400 text-white shadow-md'
                    : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold text-xs">നിർത്തിയ ഇടത്തുനിന്ന് തുടരുക</span>
                  <span className="text-[10px] font-bold text-emerald-300">Auto-Saved</span>
                </div>
                <p className="text-[10.5px] text-slate-400 mt-0.5">
                  ({Math.round(savedPose.x)}m, {Math.round(savedPose.z)}m)
                </p>
              </button>
            )}

            <button
              type="button"
              onClick={() => setSpawnPreset('al_bayan')}
              className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                spawnPreset === 'al_bayan'
                  ? 'bg-emerald-950/85 border-emerald-400 text-white shadow-md'
                  : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-600'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-extrabold text-xs">അൽ ബയാൻ ടൗൺഷിപ്പ്</span>
                <span className="text-[10px] font-bold text-amber-300">പുതിയ ജില്ല</span>
              </div>
              <p className="text-[10.5px] text-slate-400 mt-0.5">
                ഗ്രാൻഡ് മസ്ജിദ്, സൂഫി വില്ലേജ് & 13 മേഖലകൾ
              </p>
            </button>

            <button
              type="button"
              onClick={() => setSpawnPreset('malabar')}
              className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                spawnPreset === 'malabar'
                  ? 'bg-emerald-950/85 border-emerald-400 text-white shadow-md'
                  : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-600'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-extrabold text-xs">മലബാർ സിറ്റി · SKSSF ഓഫീസ്</span>
                <span className="text-[10px] font-bold text-sky-300">നഗരകേന്ദ്രം</span>
              </div>
              <p className="text-[10.5px] text-slate-400 mt-0.5">
                മെട്രോ, വിമാനത്താവളം, വാട്ടർ മെട്രോ & കുന്നുംമൽ മല
              </p>
            </button>
          </div>
        </div>
      </div>

      {/* Description & Feature Details Cleanly Below */}
      <div className="flex-1 p-5 sm:p-8 space-y-5">
        <p className="text-sm text-slate-300 leading-relaxed max-w-3xl">
          മിഷനുകളോ ടൈമറോ ഗെയിം-ഓവറോ ഇല്ലാതെ പൂർണ്ണ സ്വാതന്ത്ര്യത്തോടെ നടക്കാനും, എല്ലാ കര-വ്യോമ-ജല
          വാഹനങ്ങളും ഓടിക്കാനും, പുതിയ 13-മേഖല അൽ ബയാൻ ടൗൺഷിപ്പ് ചുറ്റിക്കാണാനുമുള്ള തുറന്ന 3D ലോകം.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-1.5">
            <div className="flex items-center gap-2 text-emerald-300 font-extrabold text-sm">
              <Sparkles className="w-4 h-4 shrink-0" />
              അൽ ബയാൻ ടൗൺഷിപ്പ് (13 മേഖലകൾ)
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              ഗ്രാൻഡ് മസ്ജിദ് & സൂഫി ലൈബ്രറി, ഷീ ക്യാമ്പസ്, യൂണിവേഴ്സിറ്റി, ആശുപത്രി, ഓഫ്-ഗ്രിഡ് സൂഫി വില്ലേജ്,
              സോളാർ-വിൻഡ് പാർക്ക്, വാനനിരീക്ഷണാലയം & എമർജൻസി ഹെലിപാഡ്.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-1.5">
            <div className="flex items-center gap-2 text-sky-300 font-extrabold text-sm">
              <Compass className="w-4 h-4 shrink-0" />
              എല്ലാ ഗേറ്റുകളും തുറന്നു · മുഴുവൻ വാഹനങ്ങളും
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              എല്ലാ കോമ്പൗണ്ട് ഗേറ്റുകളും തുറന്നുകിടക്കും. കാർ, ബസ്, ട്രക്ക്, ആംബുലൻസ്, ഫയർഫോഴ്സ്,
              ഹെലികോപ്റ്റർ, ബോട്ട്, മെട്രോ, മോണോറെയിൽ എല്ലാം ലഭ്യം.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-1.5">
            <div className="flex items-center gap-2 text-amber-300 font-extrabold text-sm">
              <Phone className="w-4 h-4 shrink-0" />
              ഫോൺ വാഹന കോൾ & ട്രാൻസ്പോർട്ട് ആപ്പ്
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              ഇൻ-ഗെയിം ഫോണിലൂടെ ഏത് വാഹനവും വിളിക്കാം. മെട്രോ, മോണോറെയിൽ, എയർപോർട്ട്, ബോട്ട് ജെട്ടി
              എന്നിവിടങ്ങളിലേക്ക് ഓട്ടോ-ഡ്രൈവ് ടാക്സി സൗകര്യവും.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-1.5">
            <div className="flex items-center gap-2 text-indigo-300 font-extrabold text-sm">
              <Globe2 className="w-4 h-4 shrink-0" />
              7 ഭൂഖണ്ഡ 3D ഗ്ലോബ് & സ്മാർട്ട്ഫോൺ ആപ്പുകൾ
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              3D ഭൂഗോളത്തിൽ 7 ഭൂഖണ്ഡങ്ങളും 21 ലോക മേഖലകളും കൈരളി സംസ്ഥാനവും കാണാം. കാലാവസ്ഥ, ലൈവ് ക്ലോക്ക്,
              ഹിജ്‌രി കലണ്ടർ (تَقْوِيمٌ هِجْرِيٌّ) ആപ്പുകൾ ഫോണിൽ ലഭ്യം.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-400 border-t border-slate-800/80 pt-3">
          <span className="inline-flex items-center gap-1.5 text-emerald-300 font-bold">
            <ShieldCheck className="w-4 h-4" />
            ഓട്ടോ-സേവ് സുരക്ഷിതം (ഗെയിം-ഓവർ ഇല്ല)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Smartphone className="w-4 h-4 text-sky-300" />
            ഡെസ്ക്ടോപ്പ് കീബോർഡ് & മൊബൈൽ ഫുൾസ്ക്രീൻ പിന്തുണ
          </span>
        </div>
      </div>
    </div>
  );
};
