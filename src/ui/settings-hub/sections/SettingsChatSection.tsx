import React from 'react';
import { sound } from '../../../audio/ui-sfx/sound';
import { updateAppFeatureFlags, type AppFeatureSettingsState } from '../../../storage/prefs/appFeatureSettings';
import { saveChatPreferences, type ChatPreferences } from '../../../social/chat/chatPreferencesStore';
import { ChatSettingsSheet } from '../../../social/chat/ChatSettingsDrawer';
import { ChatSettingsIcon } from '../../icons/SettingsAccentIcons';
import { SettingsAccordionSection } from './SettingsPrimitives';

interface SettingsChatSectionProps {
  featureSettings: AppFeatureSettingsState;
  chatPrefs: ChatPreferences;
  setChatPrefs: React.Dispatch<React.SetStateAction<ChatPreferences>>;
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
  onResetActiveSection: () => void;
  onToast: (msg: string) => void;
}

export const SettingsChatSection: React.FC<SettingsChatSectionProps> = ({
  featureSettings,
  chatPrefs,
  setChatPrefs,
  isOpen,
  onToggle,
  onClose,
  onResetActiveSection,
  onToast,
}) => (
  <SettingsAccordionSection
    id="chat_settings"
    title="ചാറ്റ് സെറ്റിംഗ്സ്"
    subtitle="ചാറ്റ് തീം, വാൾപേപ്പർ, സ്റ്റിക്കർ, ടൈമർ, ഫോർവേർഡ് സുരക്ഷ"
    Icon={ChatSettingsIcon}
    isOpen={isOpen}
    onToggle={onToggle}
  >
    <div className="flex items-center justify-end">
      {featureSettings.features.chat && (
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onClose();
            window.dispatchEvent(
              new CustomEvent('skssf:open-chat-hub', { detail: { tab: 'settings' } })
            );
          }}
          className="px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[10px] font-black cursor-pointer"
        >
          ചാറ്റ് ഹബ്ബിൽ തുറക്കൂ →
        </button>
      )}
    </div>
    {!featureSettings.features.chat ? (
      <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 p-3 text-xs font-bold text-amber-950 dark:text-amber-100 space-y-2">
        <p>നിലവിൽ ചാറ്റ് ഫീച്ചർ ഓഫ് ആക്കിയിരിക്കുകയാണ്. ചാറ്റ് ഉപയോഗിക്കാൻ അത് ഓൺ ആക്കൂ.</p>
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            updateAppFeatureFlags({ chat: true });
            onToast('ചാറ്റ് ഫീച്ചർ ഓൺ ആക്കി!');
          }}
          className="px-3 py-1.5 rounded-xl bg-emerald-700 text-white text-xs font-black cursor-pointer"
        >
          ചാറ്റ് ഓൺ ആക്കൂ
        </button>
      </div>
    ) : (
      <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden max-h-[420px] flex flex-col">
        <ChatSettingsSheet
          prefs={chatPrefs}
          onChangePrefs={(next) => {
            setChatPrefs(next);
            saveChatPreferences(next);
          }}
          onClose={onResetActiveSection}
          embedded
        />
      </div>
    )}
  </SettingsAccordionSection>
);
