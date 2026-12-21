import React from 'react';
import { Bell, Smartphone } from 'lucide-react';
import { sound } from '../../../audio/ui-sfx/sound';
import { type ProfilePrivacySettings } from '../../../utils/gameStorage';
import {
  detectBrowserInstallEnvironment,
  requestSocialNotificationPermission,
} from '../../../utils/communityPeersEngine';
import { saveNotificationPrefs, type NotificationPreferences } from '../../../utils/liveNotificationBus';
import { SettingsAccordionSection, SettingsSwitchRow } from './SettingsPrimitives';

interface SettingsNotificationsSectionProps {
  notifPrefs: NotificationPreferences;
  setNotifPrefs: React.Dispatch<React.SetStateAction<NotificationPreferences>>;
  notifPerm: NotificationPermission | 'unsupported';
  setNotifPerm: React.Dispatch<React.SetStateAction<NotificationPermission | 'unsupported'>>;
  iosSafariNeedsPwa: boolean;
  currentPrivacy: ProfilePrivacySettings;
  onTogglePrivacyKey: (key: keyof ProfilePrivacySettings) => void;
  isOpen: boolean;
  onToggle: () => void;
  onToast: (msg: string) => void;
}

export const SettingsNotificationsSection: React.FC<SettingsNotificationsSectionProps> = ({
  notifPrefs,
  setNotifPrefs,
  notifPerm,
  setNotifPerm,
  iosSafariNeedsPwa,
  currentPrivacy,
  onTogglePrivacyKey,
  isOpen,
  onToggle,
  onToast,
}) => {
  const installEnv = detectBrowserInstallEnvironment();

  return (
    <SettingsAccordionSection
      id="notifications"
      title="നോട്ടിഫിക്കേഷൻ & ആപ്പ് ഇൻസ്റ്റാൾ"
      subtitle="അറിയിപ്പുകൾ, DND, ബ്രൗസർ പുഷ്, ആപ്പ് ഇൻസ്റ്റാൾ ഗൈഡ്"
      Icon={Bell}
      badgeText={!notifPrefs.allEnabled ? 'OFF' : notifPrefs.dndMuted ? 'DND' : undefined}
      badgeWarn={!notifPrefs.allEnabled || notifPrefs.dndMuted}
      isOpen={isOpen}
      onToggle={onToggle}
    >
      <SettingsSwitchRow
        title="എല്ലാ നോട്ടിഫിക്കേഷനുകളും (ഓൺ / ഓഫ്)"
        desc="ഓഫ് ആക്കിയാൽ ചാറ്റ്, സമ്മാനം, സൗഹൃദം, പോസ്റ്റ് ഉൾപ്പെടെ എല്ലാ അറിയിപ്പുകളും പൂർണ്ണമായി നിൽക്കും."
        checked={notifPrefs.allEnabled}
        onToggle={() => {
          sound.playClick();
          const next = saveNotificationPrefs({
            ...notifPrefs,
            allEnabled: !notifPrefs.allEnabled,
          });
          setNotifPrefs(next);
          onToast(
            next.allEnabled
              ? 'എല്ലാ നോട്ടിഫിക്കേഷനുകളും ഓൺ ആക്കി.'
              : 'എല്ലാ നോട്ടിഫിക്കേഷനുകളും പൂർണ്ണമായി ഓഫ് ആക്കി.'
          );
        }}
      />
      <SettingsSwitchRow
        title="മ്യൂട്ട് / ശല്യപ്പെടുത്തരുത് (DND മോഡ്)"
        desc="ഫോൺ ഓഫ് ആക്കാതെ ശബ്ദവും മുകളിലെ പോപ്പ്-അപ്പ് ബാനറുകളും മ്യൂട്ട് ചെയ്ത് അറിയിപ്പുകൾ ബെൽ ഐക്കണിൽ മാത്രം ശാന്തമായി സൂക്ഷിക്കും."
        checked={notifPrefs.dndMuted}
        accentWarn
        onToggle={() => {
          sound.playClick();
          const next = saveNotificationPrefs({
            ...notifPrefs,
            dndMuted: !notifPrefs.dndMuted,
          });
          setNotifPrefs(next);
          onToast(
            next.dndMuted
              ? 'മ്യൂട്ട് (DND) മോഡ് ഓൺ ആക്കി — ശബ്ദവും പോപ്പ്-അപ്പും നിശ്ശബ്ദമാക്കി.'
              : 'മ്യൂട്ട് (DND) മോഡ് ഓഫ് ആക്കി.'
          );
        }}
      />

      <SettingsSwitchRow
        title="2-സെക്കൻഡ് പുതിയ രജിസ്ട്രേഷൻ ബാനർ"
        desc="പുതിയ പഠിതാക്കൾ ചേരുമ്പോൾ മുകളിൽ 2 സെക്കൻഡ് കാണിക്കുന്ന അറിയിപ്പ്."
        checked={currentPrivacy.showRegistrationTicker}
        onToggle={() => onTogglePrivacyKey('showRegistrationTicker')}
      />
      <SettingsSwitchRow
        title="ഫ്രണ്ട് റിക്വസ്റ്റ് അലർട്ടുകൾ"
        desc="പുതിയ സൗഹൃദ ക്ഷണങ്ങൾ വരുമ്പോൾ ബെൽ ഐക്കണിൽ അറിയിപ്പ് കാണിക്കുക."
        checked={currentPrivacy.friendRequestAlerts}
        onToggle={() => onTogglePrivacyKey('friendRequestAlerts')}
      />
      <SettingsSwitchRow
        title="കമ്മ്യൂണിറ്റി ഫീഡ് റിയാക്ഷൻ അലർട്ടുകൾ"
        desc="നിങ്ങളുടെ നേട്ടങ്ങൾക്ക് ദുആയും ആശംസയും ലഭിക്കുമ്പോൾ അറിയിക്കുക."
        checked={currentPrivacy.wallReactionAlerts}
        onToggle={() => onTogglePrivacyKey('wallReactionAlerts')}
      />

      {/* Browser Push Permission */}
      {notifPerm !== 'unsupported' && (
        <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 p-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-bold text-emerald-950 dark:text-emerald-100">
            {notifPerm === 'granted'
              ? 'ബ്രൗസർ നോട്ടിഫിക്കേഷനുകൾ പ്രവർത്തനസജ്ജമാണ്.'
              : 'പുതിയ ക്ഷണങ്ങളും സമ്മാനങ്ങളും ലഭിക്കാൻ ബ്രൗസർ നോട്ടിഫിക്കേഷൻ ഓൺ ആക്കാം.'}
          </p>
          {notifPerm !== 'granted' && (
            <button
              type="button"
              onClick={async () => {
                sound.playClick();
                const p = await requestSocialNotificationPermission();
                setNotifPerm(p);
                if (p === 'granted') onToast('നോട്ടിഫിക്കേഷൻ ഓൺ ആക്കി!');
              }}
              className="min-h-[38px] px-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black cursor-pointer"
            >
              ഓൺ ആക്കൂ
            </button>
          )}
        </div>
      )}

      {/* True Browser-Detected Install Guide */}
      {installEnv === 'ios_safari' ? (
        <div className="rounded-xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 p-3 flex items-start gap-2.5">
          <Smartphone className="w-4 h-4 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5" />
          <div className="text-[11px] font-semibold text-amber-950 dark:text-amber-100 leading-relaxed">
            <p className="font-black">iPhone Safari ഹോം സ്ക്രീൻ ഗൈഡ്</p>
            <p className="mt-0.5">
              {iosSafariNeedsPwa ? 'ഇപ്പോൾ Safari ബ്രൗസറിലാണ് തുറന്നിരിക്കുന്നത്. ' : ''}
              Offline വേഗതയും അറിയിപ്പുകളും ലഭിക്കാൻ താഴെയുള്ള Share ബട്ടൺ അമർത്തി{' '}
              <strong>Add to Home Screen</strong> തിരഞ്ഞെടുക്കുക.
            </p>
          </div>
        </div>
      ) : (
        <div className="rounded-xl bg-emerald-50/90 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 p-3 flex items-start gap-2.5">
          <Smartphone className="w-4 h-4 text-emerald-700 dark:text-emerald-300 shrink-0 mt-0.5" />
          <div className="text-[11px] font-semibold text-emerald-950 dark:text-emerald-100 leading-relaxed">
            <p className="font-black">Chrome ആപ്പ് ഇൻസ്റ്റാൾ ഗൈഡ്</p>
            <p className="mt-0.5">
              Offline വേഗതയും മികച്ച അനുഭവവും ലഭിക്കാൻ Chrome മെനുവിൽ (⋮) തൊട്ട്{' '}
              <strong>Install App</strong> തിരഞ്ഞെടുക്കുക.
            </p>
          </div>
        </div>
      )}
    </SettingsAccordionSection>
  );
};
