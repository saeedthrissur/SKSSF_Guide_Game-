import React from 'react';
import { ChevronDown, ChevronRight, Keyboard, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { sound } from '../../../audio/ui-sfx/sound';
import { triggerReplayPrologue } from '../../../education/story/prologueProgressStore';
import {
  displayPrefs,
  type DisplayPrefsSnapshot,
  type PlayerAvatarMode,
} from '../../../storage/prefs/displayPrefs';
import {
  updatePerGameSettings,
  type AppFeatureSettingsState,
} from '../../../storage/prefs/appFeatureSettings';
import { KeyboardBindingsPanel } from '../../../controls/KeyboardBindingsPanel';
import { HudVisibilityPanel } from '../../../controls/HudVisibilityPanel';
import { GameSettingsAccentIcon } from '../../icons/SettingsAccentIcons';
import { SettingsAccordionSection, SettingsSwitchRow } from './SettingsPrimitives';
import type { ExpandedGameSubKey } from './settingsTypes';

interface SettingsGameSectionProps {
  prefs: DisplayPrefsSnapshot;
  featureSettings: AppFeatureSettingsState;
  expandedGameSub: ExpandedGameSubKey;
  setExpandedGameSub: React.Dispatch<React.SetStateAction<ExpandedGameSubKey>>;
  isSearching: boolean;
  matchesQuery: (...keywords: string[]) => boolean;
  isOpen: boolean;
  onToggle: () => void;
  onOpenSymbolWalkthrough: () => void;
  onCloseSettings?: () => void;
  onToast: (msg: string) => void;
}

export const SettingsGameSection: React.FC<SettingsGameSectionProps> = ({
  prefs,
  featureSettings,
  expandedGameSub,
  setExpandedGameSub,
  isSearching,
  matchesQuery,
  isOpen,
  onToggle,
  onOpenSymbolWalkthrough,
  onCloseSettings,
  onToast,
}) => (
  <SettingsAccordionSection
    id="game_settings"
    title="ഗെയിം സെറ്റിംഗ്സ് (ഓരോ ഗെയിമിനും)"
    subtitle="അനൗൺസ്‌മെന്റ് ജീപ്പ്, അൽബിർറ് പൂന്തോട്ടം, ക്വിസ്, കീബോർഡ് കീകൾ"
    Icon={GameSettingsAccentIcon}
    isOpen={isOpen}
    onToggle={onToggle}
  >
    {/* Mechanical Character Swap (Strictly Aniconic — Eye-Only / Mechanical Robot / Robotic Dog) */}
    <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/30 p-3 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-black text-emerald-950 dark:text-emerald-100">
          🤖 കഥാപാത്രം മാറ്റുക (Character Swap — മെക്കാനിക്കൽ മാത്രം)
        </p>
        <span className="px-2 py-0.5 rounded-md bg-emerald-700 text-white text-[10px] font-black">
          {prefs.playerAvatarMode === 'robot_unit'
            ? 'UNIT-01'
            : prefs.playerAvatarMode === 'robo_dog'
            ? 'K9-MECH'
            : 'Eye-Only'}
        </span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
        {(
          [
            {
              id: 'eye_only' as PlayerAvatarMode,
              label: '👁️ ക്ലാസിക് ഐ-വ്യൂ',
              sub: 'രൂപരഹിത ഫസ്റ്റ്-പേഴ്‌സൺ',
            },
            {
              id: 'robot_unit' as PlayerAvatarMode,
              label: '🤖 മെറ്റൽ റോബോട്ട് (UNIT-01)',
              sub: 'യാന്ത്രിക മെറ്റൽ റോബോട്ട്',
            },
            {
              id: 'robo_dog' as PlayerAvatarMode,
              label: '🦾 റോബോട്ടിക് ഡോഗ് (K9-MECH)',
              sub: 'യാന്ത്രിക മെറ്റൽ റോബോ-ഡോഗ്',
            },
          ] as const
        ).map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => {
              sound.playClick();
              displayPrefs.setPlayerAvatarMode(opt.id);
              onToast(`കഥാപാത്രം മാറ്റി: ${opt.label}`);
            }}
            className={`p-2.5 rounded-xl border text-left cursor-pointer transition-colors ${
              prefs.playerAvatarMode === opt.id
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700'
            }`}
          >
            <p className="text-[11px] font-black leading-tight">{opt.label}</p>
            <p
              className={`text-[10px] mt-0.5 ${
                prefs.playerAvatarMode === opt.id ? 'text-emerald-100' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {opt.sub}
            </p>
          </button>
        ))}
      </div>
    </div>

    {/* Symbol Names Interactive Spotlight Walkthrough */}
    <button
      type="button"
      onClick={() => {
        sound.playClick();
        onOpenSymbolWalkthrough();
      }}
      className="w-full rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100/80 px-3.5 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer"
    >
      <div className="min-w-0">
        <p className="text-xs font-black text-amber-950 dark:text-amber-100">
          ✨ സിംബൽ നെയിംസ് (Symbol Names Walkthrough)
        </p>
        <p className="text-[10.5px] font-semibold text-amber-800 dark:text-amber-300">
          ഓരോ സിംബലും ഹൈലൈറ്റ് ചെയ്ത് നെക്സ്റ്റ് വഴി പേരും ഉപയോഗവും പഠിക്കാം
        </p>
      </div>
      <ChevronRight className="w-4 h-4 text-amber-700 dark:text-amber-300 shrink-0" />
    </button>

    {/* Replay Section 23 Story Prologue from 05:35 AM */}
    <button
      type="button"
      onClick={() => {
        sound.playClick();
        triggerReplayPrologue();
        onToast('05:35 AM സുബഹി പ്രോലോഗ് മുതൽ കഥ വീണ്ടും ആരംഭിക്കുന്നു!');
        onCloseSettings?.();
      }}
      className="w-full rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100/80 px-3.5 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer"
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <RotateCcw className="w-4 h-4 text-emerald-700 dark:text-emerald-300 shrink-0" />
        <div className="min-w-0">
          <p className="text-xs font-black text-emerald-950 dark:text-emerald-100">
            ആദ്യം മുതൽ കഥ കാണുക (Replay Prologue)
          </p>
          <p className="text-[10.5px] font-semibold text-emerald-800 dark:text-emerald-300">
            05:35 AM സുബഹി പ്രോലോഗ്, മസ്ജിദ് &amp; മജ്‌ലിസുന്നൂർ മുതൽ വീണ്ടും കളിക്കാം
          </p>
        </div>
      </div>
      <ChevronRight className="w-4 h-4 text-emerald-700 dark:text-emerald-300 shrink-0" />
    </button>

    {/* Game 1: Announcement Jeep */}
    <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
      <button
        type="button"
        onClick={() => {
          sound.playClick();
          setExpandedGameSub((prev) => (prev === 'jeep' ? null : 'jeep'));
        }}
        className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/80 flex items-center justify-between gap-2 text-left cursor-pointer"
      >
        <div className="min-w-0">
          <p className="text-xs font-black text-slate-900 dark:text-slate-100">
            🚙 പാഠം 1 · അനൗൺസ്‌മെന്റ് ജീപ്പ് ഗെയിം
          </p>
          <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
            സ്റ്റിയറിംഗ്, ട്യൂട്ടോറിയൽ, സിനിമാറ്റിക് ടൂർ വേഗത
          </p>
        </div>
        <ChevronDown
          className={`w-4 h-4 text-slate-500 transition-transform ${
            expandedGameSub === 'jeep' ? 'rotate-180' : ''
          }`}
        />
      </button>
      {expandedGameSub === 'jeep' && (
        <div className="p-3 space-y-2.5 bg-white dark:bg-slate-900">
          <SettingsSwitchRow
            title="സാവധാനമുള്ള സിനിമാറ്റിക് ടൂർ"
            desc="അടുത്ത പാർക്കിംഗ് ബേ കാണിക്കുന്ന ആനിമേഷൻ കാണാൻ സൗകര്യപ്രദമായ വേഗതയിൽ."
            checked={featureSettings.perGame.jeepSlowCinematic}
            onToggle={() => {
              sound.playClick();
              updatePerGameSettings({
                jeepSlowCinematic: !featureSettings.perGame.jeepSlowCinematic,
              });
            }}
          />
        </div>
      )}
    </div>

    {/* Game 2: Al-Birr Garden */}
    <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
      <button
        type="button"
        onClick={() => {
          sound.playClick();
          setExpandedGameSub((prev) => (prev === 'garden' ? null : 'garden'));
        }}
        className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/80 flex items-center justify-between gap-2 text-left cursor-pointer"
      >
        <div className="min-w-0">
          <p className="text-xs font-black text-slate-900 dark:text-slate-100">
            🌱 പാഠം 2 · അൽബിർറ് പൂന്തോട്ടം (3D / 2D)
          </p>
          <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
            നടക്കാനും നോക്കാനുമുള്ള ഡ്യുവൽ ഡി-പാഡ് &amp; നോട്ട വേഗത
          </p>
        </div>
        <ChevronDown
          className={`w-4 h-4 text-slate-500 transition-transform ${
            expandedGameSub === 'garden' ? 'rotate-180' : ''
          }`}
        />
      </button>
      {expandedGameSub === 'garden' && (
        <div className="p-3 space-y-2.5 bg-white dark:bg-slate-900">
          <div className="space-y-1.5">
            <p className="text-[11px] font-black text-slate-700 dark:text-slate-300">
              തല തിരിച്ചു നോക്കുന്ന വേഗത
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'slow' as const, label: 'പതുക്കെ' },
                  { id: 'normal' as const, label: 'സാധാരണ' },
                  { id: 'fast' as const, label: 'വേഗം' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    updatePerGameSettings({ gardenLookSensitivity: opt.id });
                  }}
                  className={`min-h-[36px] px-2 rounded-xl border text-xs font-black cursor-pointer ${
                    featureSettings.perGame.gardenLookSensitivity === opt.id
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
          <SettingsSwitchRow
            title="ഡ്യുവൽ ഡി-പാഡ് (നടക്കാൻ + നോക്കാൻ)"
            desc="ഇടത് ഭാഗത്ത് നടക്കാനുള്ള കീകളും വലത് ഭാഗത്ത് തല തിരിക്കാനുള്ള കീകളും കാണിക്കുക."
            checked={featureSettings.perGame.gardenShowDualPads}
            onToggle={() => {
              sound.playClick();
              updatePerGameSettings({
                gardenShowDualPads: !featureSettings.perGame.gardenShowDualPads,
              });
            }}
          />
        </div>
      )}
    </div>

    {/* Game 3: Quiz & Study Settings */}
    <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
      <button
        type="button"
        onClick={() => {
          sound.playClick();
          setExpandedGameSub((prev) => (prev === 'quiz' ? null : 'quiz'));
        }}
        className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/80 flex items-center justify-between gap-2 text-left cursor-pointer"
      >
        <div className="min-w-0">
          <p className="text-xs font-black text-slate-900 dark:text-slate-100">
            📝 പാഠം &amp; ക്വിസ് സെറ്റിംഗ്സ്
          </p>
          <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
            ലളിത ക്വിസ് രീതി, ഓട്ടോ വോയ്സ് വായന
          </p>
        </div>
        <ChevronDown
          className={`w-4 h-4 text-slate-500 transition-transform ${
            expandedGameSub === 'quiz' ? 'rotate-180' : ''
          }`}
        />
      </button>
      {expandedGameSub === 'quiz' && (
        <div className="p-3 space-y-2.5 bg-white dark:bg-slate-900">
          <SettingsSwitchRow
            title="ലളിത ക്വിസ് മോഡ് (1 പ്രധാന ചോദ്യം)"
            desc="ക്ലാസിക് വേർഷനിലെ പോലെ ഒരു പ്രധാന ചോദ്യത്തിന് ശരിയുത്തരം നൽകി പാഠം ജയിക്കാം."
            checked={
              featureSettings.appVersion === 'classic_2d' ||
              featureSettings.perGame.quizSimpleOneQuestion
            }
            onToggle={() => {
              sound.playClick();
              updatePerGameSettings({
                quizSimpleOneQuestion: !featureSettings.perGame.quizSimpleOneQuestion,
              });
            }}
          />
        </div>
      )}
    </div>

    {/* Game 3B: On-Screen HUD Control Visibility */}
    <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
      <button
        type="button"
        onClick={() => {
          sound.playClick();
          setExpandedGameSub((prev) => (prev === 'hud' ? null : 'hud'));
        }}
        aria-expanded={expandedGameSub === 'hud'}
        className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/80 flex items-center justify-between gap-2 text-left cursor-pointer"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-lg bg-sky-100 dark:bg-sky-950/70 border border-sky-200 dark:border-sky-800 text-sky-700 dark:text-sky-300 flex items-center justify-center shrink-0">
            <SlidersHorizontal className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-black text-slate-900 dark:text-slate-100 truncate">
              സ്ക്രീൻ HUD കൺട്രോളുകൾ കാണിക്കുക / മറയ്ക്കുക
            </p>
            <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 truncate">
              ഡെസ്ക്ടോപ്പിന് സ്റ്റിയറിംഗ് വീൽ മറയ്ക്കാം · മാപ്പ്, ഗിയർ, ബ്രേക്ക്, ഗ്യാസ്, ആക്ഷൻ
            </p>
          </div>
        </div>
        <ChevronDown
          className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
            expandedGameSub === 'hud' ? 'rotate-180' : ''
          }`}
        />
      </button>
      {(expandedGameSub === 'hud' ||
        (isSearching &&
          matchesQuery('hud', 'steering', 'wheel', 'hide', 'minimap', 'സ്റ്റിയറിംഗ്', 'മറയ്ക്കുക'))) && (
        <div className="p-3 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800">
          <HudVisibilityPanel onNotice={onToast} />
        </div>
      )}
    </div>

    {/* Game 4: Universal Custom Keyboard Controls */}
    <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
      <button
        type="button"
        onClick={() => {
          sound.playClick();
          setExpandedGameSub((prev) => (prev === 'keyboard' ? null : 'keyboard'));
        }}
        aria-expanded={expandedGameSub === 'keyboard'}
        className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/80 flex items-center justify-between gap-2 text-left cursor-pointer"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
            <Keyboard className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-black text-slate-900 dark:text-slate-100 truncate">
              കീബോർഡ് കീകൾ തിരഞ്ഞെടുക്കുക (Keyboard Controls)
            </p>
            <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 truncate">
              സ്റ്റിയറിംഗ്, ഗ്യാസ്, ഗിയർ, നടത്തം, ആക്ഷൻ, വിമാനം &amp; HUD കീകൾ
            </p>
          </div>
        </div>
        <ChevronDown
          className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
            expandedGameSub === 'keyboard' ? 'rotate-180' : ''
          }`}
        />
      </button>
      {(expandedGameSub === 'keyboard' ||
        (isSearching &&
          matchesQuery('keyboard', 'key', 'keybinding', 'remap', 'wasd', 'കീബോർഡ്', 'കീ'))) && (
        <div className="p-3 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800">
          <KeyboardBindingsPanel surface="adaptive" onNotice={onToast} />
        </div>
      )}
    </div>
  </SettingsAccordionSection>
);
