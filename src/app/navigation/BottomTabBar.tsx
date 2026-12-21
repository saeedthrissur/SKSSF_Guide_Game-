import React from 'react';
import { BookOpen, Gamepad2, Globe, User, Users } from 'lucide-react';
import { ProfileAvatarBadge, type AvatarEmblemId } from '../../utils/profileAvatar';
import type { RankTierNumber } from '../../utils/rankSystem';
import { sound } from '../../audio/ui-sfx/sound';
import { Z_CLASS } from '../../utils/zIndexScale';
import type { BottomNavTabId } from './levelMeta';

export interface BottomTabBarProps {
  visible: boolean;
  activeBottomTab: BottomNavTabId;
  studyOnlyTrack: boolean;
  onlineCommunityEligible: boolean;
  chatEnabled: boolean;
  hasSocialUnreadDot: boolean;
  socialUnreadCount?: number;
  avatarEmblemId?: AvatarEmblemId | string;
  playerDisplayName: string;
  rankTier?: RankTierNumber;
  onSelectTab: (tab: BottomNavTabId) => void;
}

export const BottomTabBar: React.FC<BottomTabBarProps> = ({
  visible,
  activeBottomTab,
  studyOnlyTrack,
  onlineCommunityEligible,
  chatEnabled,
  hasSocialUnreadDot,
  socialUnreadCount,
  avatarEmblemId,
  playerDisplayName,
  rankTier,
  onSelectTab,
}) => {
  if (!visible) return null;

  const resolvedSocialBadgeCount =
    typeof socialUnreadCount === 'number'
      ? socialUnreadCount
      : hasSocialUnreadDot
      ? 1
      : 0;

  const tabs = [
    {
      id: 'game' as const,
      label: studyOnlyTrack ? 'പഠനം' : 'ഗെയിം',
      Icon: studyOnlyTrack ? BookOpen : Gamepad2,
      unreadCount: 0,
      tourTarget: undefined,
      show: true,
    },
    {
      id: 'home' as const,
      label: 'കമ്മ്യൂണിറ്റി',
      Icon: Globe,
      unreadCount: 0,
      tourTarget: 'community-tab',
      show: onlineCommunityEligible,
    },
    {
      id: 'community' as const,
      label: 'സൗഹൃദം',
      Icon: Users,
      unreadCount: resolvedSocialBadgeCount,
      tourTarget: undefined,
      show: chatEnabled,
    },
    {
      id: 'profile' as const,
      label: 'Profile',
      Icon: User,
      unreadCount: 0,
      tourTarget: 'profile-tab',
      show: true,
    },
  ].filter((item) => item.show);

  return (
    <nav
      aria-label="പ്രധാന നാവിഗേഷൻ"
      className={`fixed bottom-0 left-0 right-0 ${Z_CLASS.BOTTOM_NAV} bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 shadow-[0_-4px_18px_rgba(15,23,42,0.08)] pb-[env(safe-area-inset-bottom)]`}
    >
      <div
        className="max-w-2xl mx-auto grid h-16 px-1"
        style={{
          gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))`,
        }}
      >
        {tabs.map((item) => {
          const active = activeBottomTab === item.id;
          const TabIcon = item.Icon;
          return (
            <button
              key={item.id}
              type="button"
              data-tour-target={item.tourTarget}
              onClick={() => {
                sound.unlockAudio();
                sound.playClick();
                onSelectTab(item.id);
              }}
              aria-current={active ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl mx-0.5 my-1 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                active
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 font-black'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 font-bold'
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-1 rounded-full bg-emerald-700"
                />
              )}
              <span className="relative inline-flex items-center justify-center">
                {item.id === 'profile' ? (
                  <ProfileAvatarBadge
                    avatarEmblemId={avatarEmblemId}
                    displayName={playerDisplayName || 'പഠിതാവ്'}
                    rankTier={rankTier}
                    size="xs"
                  />
                ) : (
                  <TabIcon className="w-5 h-5" />
                )}
                {item.unreadCount > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-black leading-none flex items-center justify-center ring-2 ring-white dark:ring-slate-900 tabular-nums">
                    {item.unreadCount}
                  </span>
                )}
              </span>
              <span className="text-[11px] leading-tight truncate max-w-full px-1">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
