import React from 'react';
import { Globe, Moon, Sun, Type } from 'lucide-react';
import { sound } from '../../../audio/ui-sfx/sound';
import {
  ACCENT_PRESET_META,
  displayPrefs,
  ensureGoogleTranslateMounted,
  FONT_LEVEL_META,
  type AccentPreset,
  type AppLanguageCode,
  type DisplayPrefsSnapshot,
  type MapScriptMode,
  type ThemeMode,
} from '../../../storage/prefs/displayPrefs';
import { GraphicsTierSelector } from '../GraphicsTierSelector';
import { SettingsAccordionSection, SettingsSwitchRow } from './SettingsPrimitives';

interface SettingsDisplaySectionProps {
  prefs: DisplayPrefsSnapshot;
  isOpen: boolean;
  onToggle: () => void;
  onToast: (msg: string) => void;
}

export const SettingsDisplaySection: React.FC<SettingsDisplaySectionProps> = ({
  prefs,
  isOpen,
  onToggle,
  onToast,
}) => (
  <SettingsAccordionSection
    id="display"
    title="ഡിസ്‌പ്ലേ, ഭാഷ, ഫോണ്ട് & ഗ്രാഫിക്സ്"
    subtitle="ഗ്രാഫിക്സ് ടയർ, മലയാളം/English/الْعَرَبِيَّةُ, ഫോണ്ട് സൈസ്, ഡാർക്ക് മോഡ്"
    Icon={Globe}
    isOpen={isOpen}
    onToggle={onToggle}
  >
    {/* 4-Tier Smart Auto-Detect Graphics Mode Selector */}
    <GraphicsTierSelector onSelectToast={onToast} />

    {/* Language Selector */}
    <div className="space-y-1.5">
      <p className="text-xs font-black text-slate-700 dark:text-slate-300">ആപ്പ് ഭാഷ</p>
      <div className="grid grid-cols-3 gap-2">
        {(
          [
            { code: 'ml' as AppLanguageCode, label: 'മലയാളം' },
            { code: 'en' as AppLanguageCode, label: 'English' },
            { code: 'ar' as AppLanguageCode, label: 'الْعَرَبِيَّةُ' },
          ] as const
        ).map(({ code, label }) => {
          const active = prefs.language === code;
          return (
            <button
              key={code}
              type="button"
              onClick={() => {
                sound.playClick();
                displayPrefs.setLanguage(code);
                onToast(`ഭാഷ മാറ്റി: ${label}`);
              }}
              className={`min-h-[42px] px-3 rounded-xl border text-xs font-black cursor-pointer transition-colors ${
                active
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>
    </div>

    {/* Font Size Adjuster */}
    <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Type className="w-4 h-4 text-emerald-700 shrink-0" />
          <span className="text-xs font-black text-slate-900 dark:text-slate-100">
            ഫോണ്ട് സൈസ് കൂട്ടുക / കുറയ്ക്കുക
          </span>
        </div>
        <span className="text-xs font-black text-emerald-700 dark:text-emerald-300 tabular-nums">
          {FONT_LEVEL_META[prefs.fontLevel].label}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={prefs.fontLevel <= 1}
          onClick={() => {
            sound.playClick();
            displayPrefs.stepFontLevel(-1);
          }}
          className="flex-1 min-h-[42px] rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-xs font-black text-slate-900 dark:text-slate-100 cursor-pointer disabled:opacity-40"
        >
          A- കുറയ്ക്കുക
        </button>
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            displayPrefs.setFontLevel(2);
          }}
          className="min-h-[42px] px-3 rounded-xl bg-slate-200 dark:bg-slate-700 text-xs font-black text-slate-800 dark:text-slate-100 cursor-pointer"
        >
          100%
        </button>
        <button
          type="button"
          disabled={prefs.fontLevel >= 5}
          onClick={() => {
            sound.playClick();
            displayPrefs.stepFontLevel(1);
          }}
          className="flex-1 min-h-[42px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black cursor-pointer disabled:opacity-40"
        >
          A+ കൂട്ടുക
        </button>
      </div>
    </div>

    {/* Google Translate Option */}
    <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3 space-y-2">
      <SettingsSwitchRow
        title="🌐 Google Translate (അധിക ഭാഷകൾ)"
        desc="മലയാളം, English, الْعَرَبِيَّةُ എന്നിവയ്ക്ക് പുറമെ മറ്റ് ലോകഭാഷകളിലേക്ക് തർജ്ജമ ചെയ്യാം."
        checked={prefs.googleTranslateEnabled}
        onToggle={() => {
          sound.playClick();
          const next = !prefs.googleTranslateEnabled;
          displayPrefs.setGoogleTranslateEnabled(next);
          if (next) {
            window.setTimeout(() => ensureGoogleTranslateMounted('skssf_google_translate_el'), 120);
            onToast('Google Translate ഓൺ ആക്കി — താഴെ ഭാഷ തിരഞ്ഞെടുക്കാം.');
          } else {
            onToast('Google Translate ഓഫ് ആക്കി.');
          }
        }}
      />
      {prefs.googleTranslateEnabled && (
        <div className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-2 text-xs">
          <div id="skssf_google_translate_el" className="min-h-[32px]" />
        </div>
      )}
    </div>

    {/* Theme Controls */}
    <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3 space-y-3">
      <div className="flex items-center gap-2">
        <span className="w-8 h-8 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-emerald-700 dark:text-amber-300 shrink-0">
          {prefs.themeMode === 'light' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </span>
        <div className="min-w-0">
          <p className="text-xs font-black text-slate-900 dark:text-slate-100">
            തീം മോഡ് (Light / Dark / AMOLED)
          </p>
          <p className="text-[10.5px] font-semibold text-slate-500 dark:text-slate-400">
            പ്രകാശം, ഇരുണ്ടത്, അല്ലെങ്കിൽ പ്യുവർ ബ്ലാക്ക് AMOLED തീം തിരഞ്ഞെടുക്കുക
          </p>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {(
          [
            { id: 'light' as ThemeMode, label: '☀️ ലൈറ്റ്' },
            { id: 'dark' as ThemeMode, label: '🌙 ഡാർക്ക്' },
            { id: 'amoled' as ThemeMode, label: '⬛ AMOLED' },
          ] as const
        ).map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => {
              sound.playClick();
              displayPrefs.setThemeMode(opt.id);
            }}
            className={`min-h-[38px] px-2.5 rounded-xl border text-xs font-black cursor-pointer ${
              prefs.themeMode === opt.id
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <div className="space-y-1.5">
        <p className="text-[11px] font-black text-slate-700 dark:text-slate-300">
          പ്രധാന നിറം (Accent Color)
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          {(Object.keys(ACCENT_PRESET_META) as AccentPreset[]).map((preset) => {
            const meta = ACCENT_PRESET_META[preset];
            const active = prefs.accentPreset === preset;
            return (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  sound.playClick();
                  displayPrefs.setAccentPreset(preset);
                }}
                className={`min-h-[36px] px-2.5 rounded-xl border text-[11px] font-black inline-flex items-center gap-1.5 cursor-pointer ${
                  active
                    ? 'border-slate-900 dark:border-amber-300 bg-white dark:bg-slate-900 text-slate-900 dark:text-white'
                    : 'border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-slate-900/60 text-slate-700 dark:text-slate-300'
                }`}
              >
                <span
                  className="w-3.5 h-3.5 rounded-full shrink-0 border border-black/15"
                  style={{ background: prefs.gradientAccent ? meta.grad : meta.hex }}
                />
                <span className="truncate">{meta.labelMl}</span>
              </button>
            );
          })}
        </div>
      </div>

      <SettingsSwitchRow
        title="ഗ്രേഡിയന്റ് നിറം (Gradient Accent)"
        desc="ബാനറുകളിലും കാർഡുകളിലും മനോഹരമായ ഗ്രേഡിയന്റ് നിറങ്ങൾ ഉപയോഗിക്കുക."
        checked={prefs.gradientAccent}
        onToggle={() => {
          sound.playClick();
          displayPrefs.setGradientAccent(!prefs.gradientAccent);
        }}
      />
    </div>

    {/* Map Language & Navigation Settings */}
    <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3 space-y-2.5">
      <p className="text-xs font-black text-slate-900 dark:text-slate-100">
        🗺️ മാപ്പ് ഭാഷ &amp; നാവിഗേഷൻ (Map Language &amp; Navigation)
      </p>
      <div className="grid grid-cols-2 gap-2">
        {(
          [
            { id: 'local_script' as MapScriptMode, label: 'പ്രാദേശിക ലിപി (Google Maps രീതി)' },
            { id: 'unified' as MapScriptMode, label: 'ഒരൊറ്റ ആപ്പ് ഭാഷ (Unified)' },
          ] as const
        ).map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => {
              sound.playClick();
              displayPrefs.setMapScriptMode(opt.id);
            }}
            className={`min-h-[38px] px-2.5 rounded-xl border text-[11px] font-black cursor-pointer ${
              prefs.mapScriptMode === opt.id
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>
      <SettingsSwitchRow
        title="വേഗതയ്ക്കനുസരിച്ച് മിനി-മാപ്പ് ഓട്ടോ-സൂം"
        desc="നടക്കുമ്പോൾ അടുത്ത കാഴ്ചയും വേഗത്തിൽ ഓടിക്കുമ്പോൾ വിശാല കാഴ്ചയും കാണിക്കും."
        checked={prefs.mapNavAutoZoom}
        onToggle={() => {
          sound.playClick();
          displayPrefs.setMapNavPrefs({ mapNavAutoZoom: !prefs.mapNavAutoZoom });
        }}
      />
      <SettingsSwitchRow
        title="മാപ്പ് സ്ഥലപ്പേരുകൾ കാണിക്കുക"
        desc="2D മാപ്പിലും 3D ഗ്ലോബിലും പ്രാദേശിക സ്ഥലപ്പേരുകൾ പ്രദർശിപ്പിക്കുക."
        checked={prefs.mapNavShowLabels}
        onToggle={() => {
          sound.playClick();
          displayPrefs.setMapNavPrefs({ mapNavShowLabels: !prefs.mapNavShowLabels });
        }}
      />
    </div>
  </SettingsAccordionSection>
);
