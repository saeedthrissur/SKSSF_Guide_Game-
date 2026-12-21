import React from 'react';
import { ChevronRight, Keyboard } from 'lucide-react';
import { sound } from '../../../audio/ui-sfx/sound';
import {
  saveAccelScale,
  saveDriverSide,
  saveKidsEasyDriveMode,
  saveShowButtonLabels,
  saveSpeedDisplayMode,
  saveSteeringMode,
  saveSteerSens,
  saveTutorialPreference,
  type SpeedDisplayMode,
  type SteeringControlMode,
} from '../../../controls/hudLayoutPersistence';
import { VehicleSettingsAccentIcon } from '../../icons/SettingsAccentIcons';
import { SettingsAccordionSection, SettingsSwitchRow } from './SettingsPrimitives';

interface SettingsControllerSectionProps {
  steeringMode: SteeringControlMode;
  setSteeringModeState: React.Dispatch<React.SetStateAction<SteeringControlMode>>;
  accelScale: number;
  setAccelScaleState: React.Dispatch<React.SetStateAction<number>>;
  steerSens: number;
  setSteerSensState: React.Dispatch<React.SetStateAction<number>>;
  driverSide: 'left' | 'right';
  setDriverSideState: React.Dispatch<React.SetStateAction<'left' | 'right'>>;
  speedDisplayMode: SpeedDisplayMode;
  setSpeedDisplayModeState: React.Dispatch<React.SetStateAction<SpeedDisplayMode>>;
  showButtonLabels: boolean;
  setShowButtonLabelsState: React.Dispatch<React.SetStateAction<boolean>>;
  drivingTutorialOn: boolean;
  setDrivingTutorialOnState: React.Dispatch<React.SetStateAction<boolean>>;
  kidsEasyDrive: boolean;
  setKidsEasyDriveState: React.Dispatch<React.SetStateAction<boolean>>;
  isOpen: boolean;
  onToggle: () => void;
  onJumpToKeyboard: () => void;
}

export const SettingsControllerSection: React.FC<SettingsControllerSectionProps> = ({
  steeringMode,
  setSteeringModeState,
  accelScale,
  setAccelScaleState,
  steerSens,
  setSteerSensState,
  driverSide,
  setDriverSideState,
  speedDisplayMode,
  setSpeedDisplayModeState,
  showButtonLabels,
  setShowButtonLabelsState,
  drivingTutorialOn,
  setDrivingTutorialOnState,
  kidsEasyDrive,
  setKidsEasyDriveState,
  isOpen,
  onToggle,
  onJumpToKeyboard,
}) => (
  <SettingsAccordionSection
    id="controller_settings"
    title="വാഹന & കൺട്രോളർ സെറ്റിംഗ്സ് (Vehicle & HUD)"
    subtitle="3D വാഹന സ്റ്റിയറിംഗ്, ആക്സിലറേഷൻ, ബട്ടൺ പേരുകൾ, ട്യൂട്ടോറിയൽ"
    Icon={VehicleSettingsAccentIcon}
    isOpen={isOpen}
    onToggle={onToggle}
  >
    <div className="space-y-1.5">
      <p className="text-xs font-black text-slate-700 dark:text-slate-300">
        സ്റ്റിയറിംഗ് മോഡ് (3D വാഹനങ്ങൾ)
      </p>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {(
          [
            { id: 'wheel' as const, label: 'സ്റ്റിയറിംഗ് വീൽ' },
            { id: 'buttons' as const, label: 'ബട്ടണുകൾ' },
            { id: 'slider' as const, label: 'സ്ലൈഡർ' },
            { id: 'tilt' as const, label: 'ടിൽറ്റ് (ഫോൺ)' },
          ] as const
        ).map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => {
              sound.playClick();
              setSteeringModeState(opt.id);
              saveSteeringMode(opt.id);
            }}
            className={`min-h-[38px] px-2.5 rounded-xl border text-xs font-black cursor-pointer transition-colors ${
              steeringMode === opt.id
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>

    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3 space-y-1.5">
        <div className="flex items-center justify-between text-xs font-black text-slate-800 dark:text-slate-200">
          <span>ആക്സിലറേഷൻ വേഗത</span>
          <span className="text-emerald-700 dark:text-emerald-300 tabular-nums">
            {Math.round(accelScale * 100)}%
          </span>
        </div>
        <input
          type="range"
          min={40}
          max={130}
          step={5}
          value={Math.round(accelScale * 100)}
          aria-label="ആക്സിലറേഷൻ വേഗത"
          onChange={(e) => {
            const next = Number(e.target.value) / 100;
            setAccelScaleState(next);
            saveAccelScale(next);
          }}
          className="w-full h-2 accent-emerald-600 cursor-pointer"
        />
      </div>

      <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3 space-y-1.5">
        <div className="flex items-center justify-between text-xs font-black text-slate-800 dark:text-slate-200">
          <span>സ്റ്റിയറിംഗ് സെൻസിറ്റിവിറ്റി</span>
          <span className="text-emerald-700 dark:text-emerald-300 tabular-nums">
            {Math.round(steerSens * 100)}%
          </span>
        </div>
        <input
          type="range"
          min={50}
          max={160}
          step={5}
          value={Math.round(steerSens * 100)}
          aria-label="സ്റ്റിയറിംഗ് സെൻസിറ്റിവിറ്റി"
          onChange={(e) => {
            const next = Number(e.target.value) / 100;
            setSteerSensState(next);
            saveSteerSens(next);
          }}
          className="w-full h-2 accent-emerald-600 cursor-pointer"
        />
      </div>
    </div>

    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
      <div className="space-y-1.5">
        <p className="text-[11px] font-black text-slate-700 dark:text-slate-300">
          കൺട്രോൾ വശം (Driver Side)
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          {(
            [
              { id: 'left' as const, label: 'ഇടത് വശം' },
              { id: 'right' as const, label: 'വലത് വശം' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                sound.playClick();
                setDriverSideState(opt.id);
                saveDriverSide(opt.id);
              }}
              className={`min-h-[36px] px-2.5 rounded-xl border text-xs font-black cursor-pointer ${
                driverSide === opt.id
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <p className="text-[11px] font-black text-slate-700 dark:text-slate-300">
          സ്പീഡ് മീറ്റർ രീതി
        </p>
        <div className="grid grid-cols-3 gap-1.5">
          {(
            [
              { id: 'number' as const, label: 'നമ്പർ' },
              { id: 'gauge' as const, label: 'മീറ്റർ' },
              { id: 'sidebar_only' as const, label: 'സൈഡ്' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                sound.playClick();
                setSpeedDisplayModeState(opt.id);
                saveSpeedDisplayMode(opt.id);
              }}
              className={`min-h-[36px] px-2 rounded-xl border text-xs font-black cursor-pointer ${
                speedDisplayMode === opt.id
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    </div>

    <SettingsSwitchRow
      title="ബട്ടൺ പേരുകൾ കാണിക്കുക (Show Button Labels)"
      desc="3D ഗെയിമിൽ ഐക്കണുകൾക്കൊപ്പം ചെറിയ മലയാളം പേരുകൾ കാണിക്കാം."
      checked={showButtonLabels}
      onToggle={() => {
        sound.playClick();
        const next = !showButtonLabels;
        setShowButtonLabelsState(next);
        saveShowButtonLabels(next);
      }}
    />

    <SettingsSwitchRow
      title="ഡ്രൈവിംഗ് ട്യൂട്ടോറിയൽ സൂചനകൾ"
      desc="പുതിയ വാഹനം ഓടിക്കുമ്പോൾ ഘട്ടംഘട്ടമായ സഹായ സൂചനകൾ കാണിക്കാം."
      checked={drivingTutorialOn}
      onToggle={() => {
        sound.playClick();
        const next = !drivingTutorialOn;
        setDrivingTutorialOnState(next);
        saveTutorialPreference(next);
      }}
    />

    <SettingsSwitchRow
      title="കുട്ടികളുടെ ഈസി ഡ്രൈവ് മോഡ് (Kids Easy-Drive)"
      desc="കുട്ടികൾക്കും കുടുംബങ്ങൾക്കും മൃദുവായ സ്റ്റിയറിംഗും സുരക്ഷിത വേഗതാ നിയന്ത്രണവും നൽകുന്നു."
      checked={kidsEasyDrive}
      onToggle={() => {
        sound.playClick();
        const next = !kidsEasyDrive;
        setKidsEasyDriveState(next);
        saveKidsEasyDriveMode(next);
      }}
    />

    <button
      type="button"
      onClick={() => {
        sound.playClick();
        onJumpToKeyboard();
      }}
      className="w-full rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/40 px-3 py-2.5 flex items-center justify-between gap-2 text-xs font-black text-emerald-900 dark:text-emerald-200 cursor-pointer"
    >
      <span className="inline-flex items-center gap-2 min-w-0 truncate">
        <Keyboard className="w-4 h-4 shrink-0" />
        <span className="truncate">കീബോർഡ് കീകൾ തിരഞ്ഞെടുക്കുക → ഗെയിം സെറ്റിംഗ്സ്</span>
      </span>
      <ChevronRight className="w-4 h-4 shrink-0" />
    </button>
  </SettingsAccordionSection>
);
