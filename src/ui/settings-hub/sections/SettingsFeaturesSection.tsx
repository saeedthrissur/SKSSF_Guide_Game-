import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { sound } from '../../../audio/ui-sfx/sound';
import {
  resetAllFeatureFlagsToDefault,
  type AppFeatureFlags,
  type AppFeatureSettingsState,
} from '../../../storage/prefs/appFeatureSettings';
import { FeatureSettingsAccentIcon } from '../../icons/SettingsAccentIcons';
import { SettingsAccordionSection, SettingsSwitchRow } from './SettingsPrimitives';

interface SettingsFeaturesSectionProps {
  featureSettings: AppFeatureSettingsState;
  anyFeatureDisabled: boolean;
  isOpen: boolean;
  onToggle: () => void;
  onToggleFeatureFlag: (key: keyof AppFeatureFlags, labelMl: string) => void;
  onToast: (msg: string) => void;
}

export const SettingsFeaturesSection: React.FC<SettingsFeaturesSectionProps> = ({
  featureSettings,
  anyFeatureDisabled,
  isOpen,
  onToggle,
  onToggleFeatureFlag,
  onToast,
}) => (
  <SettingsAccordionSection
    id="features"
    title="ഫീച്ചർ നിയന്ത്രണം (ON / OFF)"
    subtitle={
      anyFeatureDisabled
        ? 'ചില ഫീച്ചറുകൾ ഓഫ് ആണ് — സർട്ടിഫിക്കറ്റ് ലോക്ക്'
        : 'ചാറ്റ്, 2D/3D ഗെയിം, ക്വിസ്, കോയിൻ, കമ്മ്യൂണിറ്റി'
    }
    Icon={FeatureSettingsAccentIcon}
    badgeText={anyFeatureDisabled ? 'ലോക്ക്' : undefined}
    badgeWarn={anyFeatureDisabled}
    isOpen={isOpen}
    onToggle={onToggle}
  >
    <div className="flex items-center justify-end">
      {anyFeatureDisabled && (
        <button
          type="button"
          onClick={() => {
            sound.playSuccess(1);
            resetAllFeatureFlagsToDefault();
            onToast('എല്ലാ ഫീച്ചറുകളും തിരികെ ഓൺ ആക്കി!');
          }}
          className="px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[10px] font-black cursor-pointer"
        >
          എല്ലാം ഓൺ ആക്കൂ
        </button>
      )}
    </div>

    <div
      className={`rounded-xl border p-3 flex items-start gap-2.5 text-[11px] font-bold leading-relaxed ${
        anyFeatureDisabled
          ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-100'
          : 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-950 dark:text-emerald-100'
      }`}
    >
      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
      <p>
        പ്രധാന നിയമം: താഴെയുള്ള ഏതെങ്കിലും ഒരു ഫീച്ചർ (പ്രത്യേകിച്ച് <strong>ക്വിസ്</strong>) ഓഫ് ആക്കിയാൽ{' '}
        <strong>സർട്ടിഫിക്കറ്റ്, ബാഡ്ജുകൾ, കമ്മ്യൂണിറ്റി / ഓൺലൈൻ ഷെയറിംഗ്</strong> എന്നിവ താൽക്കാലികമായി ലോക്ക് ആകും. പാഠങ്ങൾ പഠിച്ചതിന്റെ തെളിവായ ക്വിസ് പൂർത്തിയാക്കിയാൽ മാത്രമേ സർട്ടിഫിക്കറ്റും ബാഡ്ജും ലഭിക്കൂ.
      </p>
    </div>

    <div className="space-y-2">
      <SettingsSwitchRow
        title="💬 ചാറ്റ് (Chat Hub)"
        desc="ഓഫ് ആക്കിയാൽ ആപ്പിലെ എല്ലാ ചാറ്റ് ബട്ടണുകളും ചാറ്റ് ഹബ്ബും മറയും."
        checked={featureSettings.features.chat}
        onToggle={() => onToggleFeatureFlag('chat', 'ചാറ്റ്')}
      />
      <SettingsSwitchRow
        title="🎮 ഗെയിമുകൾ മൊത്തത്തിൽ (All Games)"
        desc="ഓഫ് ആക്കിയാൽ പാഠങ്ങൾക്കുള്ളിലെ ഗെയിമുകളും ക്വിക്ക് ഗെയിമും മറയും — വായനയും ക്വിസും മാത്രം."
        checked={featureSettings.features.allGames}
        onToggle={() => onToggleFeatureFlag('allGames', 'ഗെയിമുകൾ മൊത്തത്തിൽ')}
      />
      <SettingsSwitchRow
        title="🚐 2D ഗെയിമുകൾ (2D Games)"
        desc="ഓഫ് ആക്കിയാൽ എവിടെയും 2D ഗെയിം ചോദിക്കുകയോ 2D സ്വിച്ച് കാണിക്കുകയോ ഇല്ല."
        checked={featureSettings.features.games2d}
        onToggle={() => onToggleFeatureFlag('games2d', '2D ഗെയിമുകൾ')}
      />
      <SettingsSwitchRow
        title="🚗 3D ഗെയിമുകൾ (3D Games)"
        desc="ഓഫ് ആക്കിയാൽ 3D ഗെയിമുകൾക്ക് പകരം 2D ക്ലാസിക് ഗെയിമുകൾ മാത്രം പ്രവർത്തിക്കും."
        checked={featureSettings.features.games3d}
        onToggle={() => onToggleFeatureFlag('games3d', '3D ഗെയിമുകൾ')}
      />
      <SettingsSwitchRow
        title="📝 ക്വിസ് (Lesson Quizzes)"
        desc="ഓഫ് ആക്കിയാൽ ഗെയിം മാത്രം കളിക്കാം; എന്നാൽ ക്വിസ് ഇല്ലാത്തതിനാൽ അടുത്ത പാഠം അൺലോക്ക്, ബാഡ്ജ്, സർട്ടിഫിക്കറ്റ് എന്നിവ ലഭിക്കില്ല."
        checked={featureSettings.features.quizzes}
        accentWarn={!featureSettings.features.quizzes}
        onToggle={() => onToggleFeatureFlag('quizzes', 'ക്വിസ്')}
      />
      <SettingsSwitchRow
        title="🪙 കോയിൻ & ഡയമണ്ട് സമ്മാനങ്ങൾ"
        desc="ഓഫ് ആക്കിയാൽ വാലറ്റ്, കോയിൻ, ഡയമണ്ട് എന്നിവ സ്ക്രീനിൽ കാണിക്കില്ല."
        checked={featureSettings.features.coinsRewards}
        onToggle={() => onToggleFeatureFlag('coinsRewards', 'കോയിൻ & ഡയമണ്ട്')}
      />
      <SettingsSwitchRow
        title="🌐 കമ്മ്യൂണിറ്റി & ഓൺലൈൻ ഫീച്ചറുകൾ"
        desc="ഓഫ് ആക്കിയാൽ കമ്മ്യൂണിറ്റി പോസ്റ്റുകൾ, കൂട്ടായ്മകൾ, ഓൺലൈൻ ഷെയറിംഗ് എന്നിവ മറയും."
        checked={featureSettings.features.communityOnline}
        onToggle={() => onToggleFeatureFlag('communityOnline', 'കമ്മ്യൂണിറ്റി & ഓൺലൈൻ')}
      />
    </div>
  </SettingsAccordionSection>
);
