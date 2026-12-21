import React from 'react';
import { Vibrate, Volume2, VolumeX } from 'lucide-react';
import { sound, SOUND_PACKS, type SoundStateSnapshot } from '../../../audio/ui-sfx/sound';
import {
  displayPrefs,
  type AudioCategoryKey,
  type DisplayPrefsSnapshot,
  type TrainHornStyle,
  type VehicleHornStyle,
} from '../../../storage/prefs/displayPrefs';
import { SettingsAccordionSection, SettingsSwitchRow } from './SettingsPrimitives';
import { saveHapticsEnabled } from './settingsTypes';

interface SettingsAudioSectionProps {
  prefs: DisplayPrefsSnapshot;
  soundSnap: SoundStateSnapshot;
  hapticsOn: boolean;
  setHapticsOn: React.Dispatch<React.SetStateAction<boolean>>;
  isOpen: boolean;
  onToggle: () => void;
}

export const SettingsAudioSection: React.FC<SettingsAudioSectionProps> = ({
  prefs,
  soundSnap,
  hapticsOn,
  setHapticsOn,
  isOpen,
  onToggle,
}) => (
  <SettingsAccordionSection
    id="audio"
    title="ശബ്ദവും വൈബ്രേഷനും"
    subtitle={
      soundSnap.muted
        ? 'ഇപ്പോൾ എല്ലാ ശബ്ദവും നിശ്ശബ്ദമാണ് (Sound OFF)'
        : 'മാസ്റ്റർ മ്യൂട്ട്, ഓട്ടോ വോയ്സ് വായന, SFX, സൗണ്ട് പാക്ക്'
    }
    Icon={soundSnap.muted ? VolumeX : Volume2}
    badgeText={soundSnap.muted ? 'OFF' : undefined}
    badgeWarn={soundSnap.muted}
    isOpen={isOpen}
    onToggle={onToggle}
  >
    <SettingsSwitchRow
      title="എല്ലാ ശബ്ദങ്ങളും നിശ്ശബ്ദമാക്കുക"
      desc="ഓൺ ആക്കിയാൽ ഗെയിം ശബ്ദങ്ങളും വായനയും നിശ്ശബ്ദമാകും."
      checked={soundSnap.muted}
      accentWarn
      onToggle={() => {
        sound.setMuted(!soundSnap.muted);
      }}
    />

    <SettingsSwitchRow
      title="ഓട്ടോ വോയ്സ് വായന"
      desc="പാഠങ്ങൾ തുറക്കുമ്പോൾ ശബ്ദവായന സ്വയം തുടങ്ങാം."
      checked={soundSnap.autoNarrate}
      onToggle={() => {
        sound.playClick();
        sound.setAutoNarrate(!soundSnap.autoNarrate);
      }}
    />

    <SettingsSwitchRow
      title="ബട്ടൺ & വിജയ ശബ്ദങ്ങൾ"
      desc="ക്വിസ് ശരിയുത്തരങ്ങൾക്കും സമ്മാനങ്ങൾക്കുമുള്ള ശബ്ദങ്ങൾ."
      checked={soundSnap.sfxEnabled}
      onToggle={() => {
        sound.setBalance({ sfxEnabled: !soundSnap.sfxEnabled });
        sound.playClick();
      }}
    />

    <SettingsSwitchRow
      title="ടച്ച് വൈബ്രേഷൻ"
      desc="ഉത്തരം തൊടുമ്പോഴും സമ്മാനം ലഭിക്കുമ്പോഴും നേരിയ വൈബ്രേഷൻ."
      checked={hapticsOn}
      onToggle={() => {
        const next = !hapticsOn;
        setHapticsOn(next);
        saveHapticsEnabled(next);
        if (next && typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate(25);
        }
      }}
    />

    <div className="space-y-1.5 pt-1">
      <p className="text-xs font-black text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
        <Vibrate className="w-3.5 h-3.5 text-emerald-700" />
        <span>സൗണ്ട് പാക്ക്</span>
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {SOUND_PACKS.map((pack) => {
          const active = soundSnap.soundPack === pack.id;
          return (
            <button
              key={pack.id}
              type="button"
              onClick={() => {
                sound.setSoundPack(pack.id);
                sound.playSuccess(1);
              }}
              className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-black cursor-pointer ${
                active
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700'
              }`}
            >
              {pack.label.replace(/^[^\s]+\s/, '')}
            </button>
          );
        })}
      </div>
    </div>

    {/* Selectable Indian Train & Vehicle Horn Styles */}
    <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3 space-y-2.5">
      <p className="text-xs font-black text-slate-900 dark:text-slate-100">
        📯 ഇന്ത്യൻ ട്രെയിൻ &amp; വാഹന ഹോൺ ശബ്ദങ്ങൾ
      </p>
      <div className="space-y-1">
        <p className="text-[10.5px] font-bold text-slate-500 dark:text-slate-400">ട്രെയിൻ ഹോൺ ശൈലി</p>
        <div className="grid grid-cols-3 gap-1.5">
          {(
            [
              { id: 'classic_wap' as TrainHornStyle, label: 'ക്ലാസിക് WAP' },
              { id: 'vande_bharat' as TrainHornStyle, label: 'വന്ദേ ഭാരത്' },
              { id: 'double_chime' as TrainHornStyle, label: 'ഡബിൾ ചൈം' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                sound.playClick();
                displayPrefs.setTrainHornStyle(opt.id);
              }}
              className={`min-h-[34px] px-2 rounded-xl border text-[11px] font-black cursor-pointer ${
                prefs.trainHornStyle === opt.id
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
      <div className="space-y-1">
        <p className="text-[10.5px] font-bold text-slate-500 dark:text-slate-400">വാഹന ഹോൺ ശൈലി</p>
        <div className="grid grid-cols-3 gap-1.5">
          {(
            [
              { id: 'dual_jeep' as VehicleHornStyle, label: 'ജീപ്പ് ഡ്യുവൽ' },
              { id: 'city_beep' as VehicleHornStyle, label: 'സിറ്റി ബീപ്പ്' },
              { id: 'bus_air' as VehicleHornStyle, label: 'ബസ് എയർ ഹോൺ' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                sound.playClick();
                displayPrefs.setVehicleHornStyle(opt.id);
              }}
              className={`min-h-[34px] px-2 rounded-xl border text-[11px] font-black cursor-pointer ${
                prefs.vehicleHornStyle === opt.id
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    </div>

    {/* Per-Category Spatial Soundscape Mixer */}
    <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3 space-y-2.5">
      <p className="text-xs font-black text-slate-900 dark:text-slate-100">
        🎚️ ഓരോ ശബ്ദ വിഭാഗവും (On/Off &amp; Volume)
      </p>
      {(
        [
          { key: 'horns' as AudioCategoryKey, label: '📯 ഹോണുകൾ (ട്രെയിൻ / വാഹനം / കപ്പൽ)' },
          { key: 'emergencyBeep' as AudioCategoryKey, label: '🚨 എമർജൻസി ബ്രേക്ക് ബീപ്പ് (ടി ടി ടി)' },
          { key: 'enginesTransit' as AudioCategoryKey, label: '🚆 എഞ്ചിൻ, റെയിൽ കടകടക്ക്, മെട്രോ, വിമാനം' },
          { key: 'footsteps' as AudioCategoryKey, label: '👣 കാൽപ്പാദ ശബ്ദം (Footsteps)' },
          { key: 'natureWater' as AudioCategoryKey, label: '🌊 പ്രകൃതി (പക്ഷി ശബ്ദം മാത്രം, കാറ്റ്, മഴ, കടൽ, പുഴ, വെള്ളച്ചാട്ടം)' },
          { key: 'seaportCrane' as AudioCategoryKey, label: '⚓ തുറമുഖം & ക്രെയിൻ ശബ്ദങ്ങൾ' },
          { key: 'cityAmbience' as AudioCategoryKey, label: '🏙️ നഗര പശ്ചാത്തല ശബ്ദം' },
        ] as const
      ).map(({ key, label }) => {
        const cat = prefs.audioCategories[key];
        return (
          <div key={key} className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-2.5 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-black text-slate-800 dark:text-slate-100">
                {label}
              </span>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  displayPrefs.setAudioCategory(key, { enabled: !cat.enabled });
                }}
                className={`px-2 py-0.5 rounded-lg text-[10px] font-black cursor-pointer ${
                  cat.enabled
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {cat.enabled ? 'ON' : 'OFF'}
              </button>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                disabled={!cat.enabled}
                value={Math.round(cat.volume * 100)}
                aria-label={label}
                onChange={(e) =>
                  displayPrefs.setAudioCategory(key, { volume: Number(e.target.value) / 100 })
                }
                className="flex-1 h-1.5 accent-emerald-600 cursor-pointer disabled:opacity-40"
              />
              <span className="w-8 text-right text-[10px] font-black text-slate-500 tabular-nums">
                {Math.round(cat.volume * 100)}%
              </span>
            </div>
          </div>
        );
      })}
    </div>
  </SettingsAccordionSection>
);
