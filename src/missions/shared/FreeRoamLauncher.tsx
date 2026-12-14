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

      {/* Main Split Overview Content */}
      <div className="flex-1 p-5 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Primary Column — Overview & Highlights */}
        <div className="lg:col-span-7 space-y-5">
          <div className="space-y-2">
            <p className="text-xs font-extrabold tracking-widest uppercase text-amber-300">
              مَدِينَةُ الْبَيَانِ وَمَلَبَارْ · FREE ROAM SANDBOX
            </p>
            <h1 className="text-2xl sm:text-3xl font-black text-white leading-tight">
              മലബാർ & അൽ ബയാൻ ടൗൺഷിപ്പ് ഫ്രീ റോമിംഗ്
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              മിഷനുകളോ ടൈമറോ ഗെയിം-ഓവറോ ഇല്ലാതെ പൂർണ്ണ സ്വാതന്ത്ര്യത്തോടെ നടക്കാനും, എല്ലാ കര-വ്യോമ-ജല
              വാഹനങ്ങളും ഓടിക്കാനും, പുതിയ 13-മേഖല അൽ ബയാൻ ടൗൺഷിപ്പ് ചുറ്റിക്കാണാനുമുള്ള തുറന്ന 3D ലോകം.
            </p>
          </div>

          {/* Crisp Uncluttered Feature List (Zero Pill Clutter) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-1.5">
              <div className="flex items-center gap-2 text-emerald-300 font-extrabold text-sm">
                <Sparkles className="w-4 h-4 shrink-0" />
                അൽ ബയാൻ ടൗൺഷിപ്പ് (13 മേഖലകൾ)
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                ഗ്രാൻഡ് മസ്ജിദ് & സൂഫി ലൈബ്രറി, ഷീ ക്യാമ്പസ്, യൂണിവേഴ്സിറ്റി, ആശുപത്രി, ഓഫ്-ഗ്രിഡ് സൂഫി വില്ലേജ്,
                സോളാർ-വിൻഡ് പാർക്ക്, വാനനിരീക്ഷണാലയം, ഫുട്ബോൾ അക്കാദമി & എമർജൻസി ഹെലിപാഡ്.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-1.5">
              <div className="flex items-center gap-2 text-sky-300 font-extrabold text-sm">
                <Compass className="w-4 h-4 shrink-0" />
                എല്ലാ ഗേറ്റുകളും തുറന്നു · മുഴുവൻ വാഹനങ്ങളും
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                എല്ലാ കോമ്പൗണ്ട് ഗേറ്റുകളും തുറന്നുകിടക്കും. 10m ചുറ്റുമതിൽ സൗകര്യവും ഉള്ളിൽ കാർ പാർക്കിംഗും.
                കാർ, ബസ്, ട്രക്ക്, ആംബുലൻസ്, ഫയർഫോഴ്സ്, ഹെലികോപ്റ്റർ, ബോട്ട്, മെട്രോ എല്ലാം ലഭ്യം.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-1.5">
              <div className="flex items-center gap-2 text-amber-300 font-extrabold text-sm">
                <Phone className="w-4 h-4 shrink-0" />
                ഫോൺ വാഹന കോൾ & ഷട്ടിൽ ടാക്സി
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                ഇൻ-ഗെയിം ഫോണിലൂടെ ഏത് വാഹനവും വിളിച്ചുവരുത്താം. വിമാനത്താവളം, ബോട്ട് ജെട്ടി, തുറമുഖം
                എന്നിവിടങ്ങളിലേക്ക് ഓട്ടോ-ഡ്രൈവ് ഷട്ടിൽ ടാക്സി സൗകര്യവും.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-1.5">
              <div className="flex items-center gap-2 text-indigo-300 font-extrabold text-sm">
                <Globe2 className="w-4 h-4 shrink-0" />
                7 ഭൂഖണ്ഡ ഗ്ലോബ് & സ്മാർട്ട്ഫോൺ ആപ്പുകൾ
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                ഉയരത്തിൽ ഹെലികോപ്റ്റർ പറത്തുമ്പോൾ ഗോളാകൃതിയിലുള്ള ഭൂമിയും 7 ഭൂഖണ്ഡങ്ങളും കാണാം.
                കാലാവസ്ഥ, ലൈവ് ക്ലോക്ക്, ഹിജ്‌രി കലണ്ടർ (تَقْوِيمٌ هِجْرِيّ) ആപ്പുകൾ ഫോണിൽ ലഭ്യം.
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

        {/* Right Action Column — Spawn Location Selector & Dominant Start Game CTA */}
        <div className="lg:col-span-5 rounded-2xl bg-slate-900/95 border border-emerald-500/30 p-5 sm:p-6 space-y-5">
          <div className="space-y-1">
            <h2 className="text-base font-black text-white flex items-center gap-2">
              <MapPin className="w-4 h-4 text-emerald-400" />
              യാത്ര തുടങ്ങേണ്ട സ്ഥലം തിരഞ്ഞെടുക്കുക
            </h2>
            <p className="text-xs text-slate-400">
              എപ്പോൾ വേണമെങ്കിലും മാപ്പിൽ നിന്നോ ഫോണിൽ നിന്നോ മറ്റു മേഖലകളിലേക്ക് യാത്ര ചെയ്യാം.
            </p>
          </div>

          <div className="space-y-2.5">
            {savedPose && (
              <button
                type="button"
                onClick={() => setSpawnPreset('resume')}
                className={`w-full text-left p-3.5 rounded-xl border transition-all ${
                  spawnPreset === 'resume'
                    ? 'bg-emerald-950/80 border-emerald-400 text-white'
                    : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold text-sm">നിർത്തിയ ഇടത്തുനിന്ന് തുടരുക</span>
                  <span className="text-[11px] font-bold text-emerald-300">Auto-Saved</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  അവസാനം സഞ്ചരിച്ച സ്ഥാനത്ത് ({Math.round(savedPose.x)}m, {Math.round(savedPose.z)}m) നേരിട്ട് പുനരാരംഭിക്കാം.
                </p>
              </button>
            )}

            <button
              type="button"
              onClick={() => setSpawnPreset('al_bayan')}
              className={`w-full text-left p-3.5 rounded-xl border transition-all ${
                spawnPreset === 'al_bayan'
                  ? 'bg-emerald-950/80 border-emerald-400 text-white'
                  : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-600'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-extrabold text-sm">അൽ ബയാൻ ടൗൺഷിപ്പ് · ഗ്രാൻഡ് മസ്ജിദ് അവന്യൂ</span>
                <span className="text-[11px] font-bold text-amber-300">പുതിയ ജില്ല</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                13 മേഖലകളും സൂഫി വില്ലേജും വാനനിരീക്ഷണാലയവും നേരിട്ട് കാണാൻ ഇവിടെ തുടങ്ങൂ.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setSpawnPreset('malabar')}
              className={`w-full text-left p-3.5 rounded-xl border transition-all ${
                spawnPreset === 'malabar'
                  ? 'bg-emerald-950/80 border-emerald-400 text-white'
                  : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-600'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-extrabold text-sm">മലബാർ സിറ്റി · SKSSF ഓഫീസ് സ്ക്വയർ</span>
                <span className="text-[11px] font-bold text-sky-300">നഗരകേന്ദ്രം</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                മലബാർ നഗരം, വിമാനത്താവളം, വാട്ടർ മെട്രോ, കുന്നുംമൽ വെള്ളച്ചാട്ടം എന്നിവിടങ്ങളിലേക്ക്.
              </p>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setStarted(true)}
            className="w-full py-4 px-6 rounded-2xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] text-slate-950 font-black text-base shadow-lg shadow-emerald-900/40 transition-all flex items-center justify-center gap-2.5"
          >
            <Play className="w-5 h-5 fill-slate-950" />
            ഗെയിം തുടങ്ങാം · Start Game
          </button>
        </div>
      </div>
    </div>
  );
};
