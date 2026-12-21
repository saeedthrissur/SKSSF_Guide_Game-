import React from 'react';
import { Sparkles } from 'lucide-react';
import { sound } from '../../../audio/ui-sfx/sound';
import { setAppVersionMode, type AppFeatureSettingsState } from '../../../storage/prefs/appFeatureSettings';
import { SettingsAccordionSection } from './SettingsPrimitives';

interface SettingsVersionSectionProps {
  featureSettings: AppFeatureSettingsState;
  isOpen: boolean;
  onToggle: () => void;
  onToast: (msg: string) => void;
}

export const SettingsVersionSection: React.FC<SettingsVersionSectionProps> = ({
  featureSettings,
  isOpen,
  onToggle,
  onToast,
}) => (
  <SettingsAccordionSection
    id="version"
    title="സെലക്ട് വേർഷൻ (Classic 2D / Updated 3D)"
    subtitle="നിങ്ങളുടെ ഫോണിന് അനുയോജ്യമായ 2D അല്ലെങ്കിൽ 3D വേർഷൻ തിരഞ്ഞെടുക്കുക"
    Icon={Sparkles}
    badgeText={featureSettings.appVersion === 'classic_2d' ? '2D' : '3D'}
    isOpen={isOpen}
    onToggle={onToggle}
  >
    <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 leading-relaxed">
      നിങ്ങളുടെ ഫോണിനും ഇഷ്ടത്തിനും അനുയോജ്യമായ ആപ്പ് വേർഷൻ ഇവിടെ തിരഞ്ഞെടുക്കാം. എപ്പോൾ വേണമെങ്കിലും മാറാൻ കഴിയും — നിങ്ങളുടെ പുരോഗതി നഷ്ടപ്പെടില്ല.
    </p>

    <div className="space-y-2.5">
      <button
        type="button"
        onClick={() => {
          sound.playSuccess(1);
          setAppVersionMode('updated_3d');
          onToast('അപ്‌ഡേറ്റഡ് 3D വേർഷൻ സജീവമാക്കി.');
        }}
        className={`w-full rounded-2xl border-2 p-3.5 text-left space-y-1 cursor-pointer transition-colors ${
          featureSettings.appVersion === 'updated_3d'
            ? 'border-emerald-600 bg-emerald-50/80 dark:bg-emerald-950/40'
            : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 hover:border-emerald-400'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs sm:text-sm font-black text-emerald-950 dark:text-emerald-100">
            അപ്‌ഡേറ്റഡ് 3D വേർഷൻ (Full Edition)
          </span>
          {featureSettings.appVersion === 'updated_3d' && (
            <span className="px-2 py-0.5 rounded-lg bg-emerald-700 text-white text-[10px] font-black">
              സജീവം
            </span>
          )}
        </div>
        <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 leading-snug">
          3D അനൗൺസ്‌മെന്റ് ജീപ്പ്, 3D അൽബിർറ് പൂന്തോട്ടം, 2D/3D സ്വിച്ച്, സമ്പൂർണ്ണ ക്വിസ്, കമ്മ്യൂണിറ്റി, സർട്ടിഫിക്കറ്റുകൾ — എല്ലാ പുതിയ ഫീച്ചറുകളും.
        </p>
      </button>

      <button
        type="button"
        onClick={() => {
          sound.playSuccess(1);
          setAppVersionMode('classic_2d');
          onToast('ക്ലാസിക് 2D വേർഷൻ സജീവമാക്കി — 2D ഗെയിമുകളും ലളിത ക്വിസും.');
        }}
        className={`w-full rounded-2xl border-2 p-3.5 text-left space-y-1 cursor-pointer transition-colors ${
          featureSettings.appVersion === 'classic_2d'
            ? 'border-amber-500 bg-amber-50/85 dark:bg-amber-950/40'
            : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 hover:border-amber-400'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs sm:text-sm font-black text-amber-950 dark:text-amber-100">
            ക്ലാസിക് 2D വേർഷൻ (Classic Light Edition)
          </span>
          {featureSettings.appVersion === 'classic_2d' && (
            <span className="px-2 py-0.5 rounded-lg bg-amber-600 text-white text-[10px] font-black">
              സജീവം
            </span>
          )}
        </div>
        <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 leading-snug">
          ശുദ്ധമായ 2D ഗെയിമുകൾ + പാഠങ്ങൾ + ലളിതമായ ഒരു ചോദ്യമുള്ള ക്വിസ്. ആ ക്വിസ് ശരിയായി ജയിച്ചാൽ മാത്രം അടുത്ത പാഠം തുറക്കും. സാധാരണ ഫോണുകളിൽ അതിവേഗം പ്രവർത്തിക്കും.
        </p>
      </button>
    </div>
  </SettingsAccordionSection>
);
