import React, { useEffect, useState } from 'react';
import { Bell, Menu, MessageCircle, Settings, Volume2, VolumeX, WifiOff, X } from 'lucide-react';
import { GuideGameBrandLogo } from '../../components/GameLivesHud';
import type { CommunityPeerProfile } from '../../utils/communityPeersEngine';
import { ProfileAvatarBadge } from '../../utils/profileAvatar';
import { hasUnbackedUpProgress } from '../../storage/nuclear-cache-reset/siteDataReset';
import { sound } from '../../audio/ui-sfx/sound';
import { Z_CLASS } from '../../utils/zIndexScale';

export interface AppTopHeaderProps {
  sideDrawerOpen: boolean;
  onOpenSideDrawer: () => void;
  chatEnabled: boolean;
  onOpenDirectChat: () => void;
  unreadChatCount?: number;
  hasSocialUnreadDot: boolean;
  unreadLiveCount: number;
  isFridayDoubleXp: boolean;
  onOpenNotifications: () => void;
  onOpenSettings: () => void;
  isOnline: boolean;
  showRegistrationTicker: boolean;
  tickerEvent: { peer: CommunityPeerProfile; textMl: string };
  onInspectTickerPeer: (peer: CommunityPeerProfile) => void;
  onDismissTicker: () => void;
}

export const AppTopHeader: React.FC<AppTopHeaderProps> = ({
  sideDrawerOpen,
  onOpenSideDrawer,
  chatEnabled,
  onOpenDirectChat,
  unreadChatCount = 0,
  hasSocialUnreadDot,
  unreadLiveCount,
  isFridayDoubleXp,
  onOpenNotifications,
  onOpenSettings,
  isOnline,
  showRegistrationTicker,
  tickerEvent,
  onInspectTickerPeer,
  onDismissTicker,
}) => {
  const [isSoundMuted, setIsSoundMuted] = useState<boolean>(() => sound.isMuted());

  useEffect(() => {
    return sound.subscribe((snap) => {
      setIsSoundMuted(snap.muted);
    });
  }, []);

  const handleToggleMasterSound = () => {
    const nextMuted = !isSoundMuted;
    sound.setMuted(nextMuted);
    if (!nextMuted) {
      sound.unlockAudio();
      sound.playClick();
    }
  };

  return (
    <>
      {/* Universal Minimal Top Header — Left: App Logo (Side Drawer Trigger) · Right: Notification Bell + Settings */}
      <header
        className={`sticky top-0 ${Z_CLASS.STICKY_HEADER} bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shadow-2xs`}
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-1.5 flex flex-nowrap items-center justify-between gap-2">
          <button
            type="button"
            data-tour-target="menu-drawer"
            onClick={() => {
              sound.unlockAudio();
              sound.playClick();
              onOpenSideDrawer();
            }}
            aria-label="പ്രധാന മെനു തുറക്കാം"
            aria-expanded={sideDrawerOpen}
            aria-controls="app-side-drawer"
            title="പ്രധാന മെനു"
            className="inline-flex items-center gap-2 text-left shrink-0 min-h-[44px] pr-2 rounded-xl hover:bg-emerald-50/70 dark:hover:bg-slate-800 active:scale-95 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200/80 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 shrink-0">
              <Menu className="w-4 h-4" />
            </span>
            <GuideGameBrandLogo size="sm" />
            <span className="hidden xs:inline sm:inline text-sm font-black tracking-tight text-emerald-950 dark:text-white leading-none truncate">
              SKSSF Quiz Game
            </span>
          </button>

          <div className="flex flex-nowrap items-center justify-end gap-1.5 sm:gap-2 shrink-0">
            {/* Top-Right Direct Full-Screen Chat Icon (hidden when Chat feature is OFF) */}
            {chatEnabled && (
              <button
                type="button"
                onClick={() => {
                  sound.unlockAudio();
                  sound.playClick();
                  onOpenDirectChat();
                }}
                aria-label="നേരിട്ട് Chat തുറക്കാം"
                title="Chat & സന്ദേശങ്ങൾ"
                className="relative inline-flex items-center justify-center w-11 h-11 rounded-xl border border-emerald-200 dark:border-emerald-700 bg-white dark:bg-slate-800 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-50 hover:border-emerald-400 shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
              >
                <MessageCircle className="w-5 h-5" />
                {unreadChatCount > 0 ? (
                  <span
                    aria-hidden="true"
                    className="absolute -top-1 -right-1 min-w-[19px] h-[19px] px-1 rounded-full bg-emerald-600 text-white text-[10px] font-black leading-none flex items-center justify-center ring-2 ring-white dark:ring-slate-800 tabular-nums"
                  >
                    {unreadChatCount}
                  </span>
                ) : hasSocialUnreadDot ? (
                  <span
                    aria-hidden="true"
                    className="absolute -top-1 -right-1 min-w-[19px] h-[19px] px-1 rounded-full bg-emerald-600 text-white text-[10px] font-black leading-none flex items-center justify-center ring-2 ring-white dark:ring-slate-800 tabular-nums"
                  >
                    1
                  </span>
                ) : null}
              </button>
            )}

            {/* Top-Right Notification Bell with Exact Numeric Unread Badge */}
            <button
              type="button"
              data-tour-target="bell"
              onClick={() => {
                sound.unlockAudio();
                sound.playClick();
                onOpenNotifications();
              }}
              aria-label="അറിയിപ്പുകൾ തുറക്കാം"
              title="അറിയിപ്പുകൾ"
              className="relative inline-flex items-center justify-center w-11 h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-100 hover:bg-emerald-50 hover:border-emerald-300 shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            >
              <Bell className="w-5 h-5 text-emerald-800 dark:text-emerald-300" />
              {unreadLiveCount > 0 ? (
                <span
                  aria-hidden="true"
                  className="absolute -top-1 -right-1 min-w-[19px] h-[19px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-black leading-none flex items-center justify-center ring-2 ring-white dark:ring-slate-800 tabular-nums"
                >
                  {unreadLiveCount}
                </span>
              ) : isFridayDoubleXp ? (
                <span
                  aria-hidden="true"
                  className="absolute top-2 right-2 w-2.5 h-2.5 rounded-full bg-amber-500 ring-2 ring-white dark:ring-slate-800"
                />
              ) : null}
            </button>

            {/* Quick Top-Bar Sound Off / Mute All Shortcut right beside Bell & Settings */}
            <button
              type="button"
              onClick={handleToggleMasterSound}
              aria-pressed={isSoundMuted}
              aria-label={isSoundMuted ? 'ശബ്ദം ഓൺ ആക്കാം (Sound ON)' : 'എല്ലാ ശബ്ദവും ഓഫ് ആക്കാം (Sound OFF)'}
              title={isSoundMuted ? 'Sound OFF ആണ് — ഓൺ ആക്കാൻ തൊടൂ' : 'Sound OFF — എല്ലാ ശബ്ദവും ഒറ്റ ടാപ്പിൽ നിർത്താം'}
              className={`relative inline-flex items-center justify-center w-11 h-11 rounded-xl border shrink-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                isSoundMuted
                  ? 'border-rose-400 dark:border-rose-600 bg-rose-50 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300 hover:bg-rose-100'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-50 hover:border-emerald-300'
              }`}
            >
              {isSoundMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </button>

            {/* Top-Right Settings Gear (with subtle Amber Unsaved-Backup Reminder Dot when progress isn't backed up!) */}
            <button
              type="button"
              data-tour-target="settings-gear"
              onClick={() => {
                sound.unlockAudio();
                sound.playClick();
                onOpenSettings();
              }}
              aria-label="Settings"
              title={
                hasUnbackedUpProgress()
                  ? 'Settings · പുതിയ പുരോഗതി .skbkp ബാക്കപ്പ് ചെയ്യൂ'
                  : 'Settings'
              }
              className="relative inline-flex items-center justify-center w-11 h-11 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 hover:bg-emerald-100 shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            >
              <Settings className="w-5 h-5" />
              {hasUnbackedUpProgress() && (
                <span
                  aria-hidden="true"
                  className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-amber-400 ring-2 ring-white dark:ring-slate-900"
                />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Offline Mode Indicator Banner */}
      {!isOnline && (
        <div
          role="status"
          aria-live="polite"
          className="bg-amber-50 border-b border-amber-300 px-3 py-1.5 text-center text-[11px] sm:text-xs font-extrabold text-amber-950 flex items-center justify-center gap-1.5"
        >
          <WifiOff className="w-3.5 h-3.5 text-amber-700 shrink-0" />
          <span>Offline മോഡ് — സേവ് ചെയ്ത പാഠങ്ങളും ഗെയിമുകളും ഇന്റർനെറ്റില്ലാതെ തുടരാം</span>
        </div>
      )}

      {/* Ephemeral 2-Second New Registration Banner (Auto-hides after 2s; Tap opens Full-Screen Profile naturally) */}
      {showRegistrationTicker && (
        <div className="bg-emerald-50/95 border-b border-emerald-200/80 px-3 sm:px-6 py-1.5 transition-opacity duration-300">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                sound.unlockAudio();
                sound.playClick();
                onInspectTickerPeer(tickerEvent.peer);
              }}
              className="flex items-center gap-2 min-w-0 text-left group cursor-pointer"
              title="Profile കാണാൻ തൊടുക"
            >
              <ProfileAvatarBadge
                avatarEmblemId={tickerEvent.peer.avatarEmblemId}
                displayName={tickerEvent.peer.displayName}
                rankTier={tickerEvent.peer.rankTier}
                size="sm"
              />
              <span className="text-[11px] sm:text-xs font-bold text-emerald-950 truncate group-hover:underline">
                {tickerEvent.textMl}
              </span>
            </button>
              <button
                type="button"
                onClick={onDismissTicker}
                aria-label="രജിസ്ട്രേഷൻ അറിയിപ്പ് മറയ്ക്കാം"
                className="w-7 h-7 rounded-lg text-emerald-700 hover:bg-emerald-100 inline-flex items-center justify-center shrink-0 cursor-pointer"
              >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </>
  );
};
