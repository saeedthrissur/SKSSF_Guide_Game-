import React, { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Award,
  BookMarked,
  Calendar,
  ChevronRight,
  Compass,
  HardDriveDownload,
  HelpCircle,
  Info,
  Landmark,
  Mail,
  Settings,
  Store,
  Ticket,
  X,
} from 'lucide-react';
import { GuideGameBrandLogo } from './GameLivesHud';
import { DiamondGemSvg, GoldCoinSvg, SilverCoinSvg } from '../ui/artwork/CurrencyIcons';
import { ProfileAvatarBadge } from '../utils/profileAvatar';
import { useRegisterModal } from '../utils/modalStack';
import { Z_CLASS } from '../utils/zIndexScale';
import { sound } from '../audio/ui-sfx/sound';

export type SideDrawerActionId =
  | 'open_profile'
  | 'lucky_vault'
  | 'knowledge_market'
  | 'pass_14'
  | 'heritage_album'
  | 'certificate_studio'
  | 'greeting_studio'
  | 'official_resources'
  | 'backup_restore'
  | 'settings'
  | 'help_faq'
  | 'replay_tour'
  | 'about';

export interface AppSideDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectAction: (action: SideDrawerActionId) => void;
  playerName: string;
  avatarEmblemId?: string;
  rankTier: 1 | 2 | 3 | 4 | 5 | 6;
  rankTitleMl: string;
  completedLessonsCount: number;
  totalLessonsCount: number;
  silver: number;
  gold: number;
  diamond: number;
  silverTickets?: number;
  royalTickets?: number;
}

interface DrawerMenuItem {
  id: SideDrawerActionId;
  label: string;
  subtitle: string;
  Icon: React.FC<{ className?: string }>;
  accentClass: string;
  badgeText?: string;
}

/**
 * Slide-out Navigation Side Drawer triggered from the top-left App Logo (`data-tour-target="menu-drawer"`).
 * Houses all secondary studios, rewards, resources, .skbkp backup/restore, settings, tour replay, and About
 * so Home and Profile tabs stay decluttered above the fold.
 */
export const AppSideDrawer: React.FC<AppSideDrawerProps> = ({
  isOpen,
  onClose,
  onSelectAction,
  playerName,
  avatarEmblemId,
  rankTier,
  rankTitleMl,
  completedLessonsCount,
  totalLessonsCount,
  silver,
  gold,
  diamond,
  silverTickets = 0,
  royalTickets = 0,
}) => {
  useRegisterModal('side-drawer', isOpen, onClose);

  const totalTickets = Math.max(0, silverTickets) + Math.max(0, royalTickets);

  const primaryTools: DrawerMenuItem[] = [
    {
      id: 'lucky_vault',
      label: 'ലക്കി വോൾട്ട്',
      subtitle: 'ഭാഗ്യ ടിക്കറ്റും രാജകീയ സമ്മാനങ്ങളും',
      Icon: Ticket,
      accentClass: 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200',
      badgeText: totalTickets > 0 ? `${totalTickets} ടിക്കറ്റ്` : undefined,
    },
    {
      id: 'knowledge_market',
      label: 'Market & Wallet',
      subtitle: 'നാണയ വിനിമയം (10:1) & Wallet',
      Icon: Store,
      accentClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200',
    },
    {
      id: 'pass_14',
      label: '14-ദിവസ പാസ്',
      subtitle: 'പ്രതിദിന ഹാജരും തുടർസമ്മാനങ്ങളും',
      Icon: Calendar,
      accentClass: 'bg-teal-100 text-teal-800 dark:bg-teal-900/50 dark:text-teal-200',
    },
    {
      id: 'heritage_album',
      label: 'ഹെറിറ്റേജ് ആൽബം',
      subtitle: 'ചരിത്ര കാർഡുകളും പൈതൃക നേട്ടങ്ങളും',
      Icon: Landmark,
      accentClass: 'bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-200',
    },
  ];

  const studioTools: DrawerMenuItem[] = [
    {
      id: 'certificate_studio',
      label: 'സർട്ടിഫിക്കറ്റ് സ്റ്റുഡിയോ',
      subtitle: 'ഔദ്യോഗിക സാക്ഷ്യപത്രവും ഫോട്ടോ ബാഡ്ജും',
      Icon: Award,
      accentClass: 'bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200',
    },
    {
      id: 'greeting_studio',
      label: 'ഗ്രീറ്റിംഗ് സ്റ്റുഡിയോ',
      subtitle: 'ആശംസാ കാർഡുകളും സമ്മാന ലിങ്കുകളും',
      Icon: Mail,
      accentClass: 'bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-200',
    },
    {
      id: 'official_resources',
      label: 'ഒഫീഷ്യൽ റിസോഴ്സ് ഹബ്',
      subtitle: 'സമസ്ത · SKSSF ഔദ്യോഗിക പോർട്ടലുകൾ',
      Icon: BookMarked,
      accentClass: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/50 dark:text-indigo-200',
    },
  ];

  const systemTools: DrawerMenuItem[] = [
    {
      id: 'backup_restore',
      label: '.skbkp ബാക്കപ്പ് & റീസ്റ്റോർ',
      subtitle: 'പുരോഗതി സുരക്ഷിതമായി എടുക്കാനും മാറ്റാനും',
      Icon: HardDriveDownload,
      accentClass: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/50 dark:text-emerald-200',
    },
    {
      id: 'settings',
      label: 'Settings',
      subtitle: 'ശബ്ദം, തീം, ഭാഷ & ആപ്പ് ക്രമീകരണങ്ങൾ',
      Icon: Settings,
      accentClass: 'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200',
    },
    {
      id: 'help_faq',
      label: '❓ സഹായം & FAQ',
      subtitle: 'ഗെയിം, ഫോൺ OS, മജ്‌ലിസുന്നൂർ സംശയ നിവാരണം',
      Icon: HelpCircle,
      accentClass: 'bg-sky-100 text-sky-900 dark:bg-sky-900/50 dark:text-sky-200',
    },
    {
      id: 'replay_tour',
      label: 'ആപ്പ് ഗൈഡ് റീപ്ലേ',
      subtitle: 'പ്രധാന സ്വിച്ചുകൾ പരിചയപ്പെടാം',
      Icon: Compass,
      accentClass: 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200',
    },
    {
      id: 'about',
      label: 'ആപ്പിനെക്കുറിച്ച്',
      subtitle: 'പതിപ്പ്, സുരക്ഷിത കൂട്ടായ്മ മര്യാദകൾ & കടപ്പാട്',
      Icon: Info,
      accentClass: 'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200',
    },
  ];

  const pickTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (pickTimerRef.current !== null) {
        window.clearTimeout(pickTimerRef.current);
      }
    };
  }, []);

  const handlePick = (id: SideDrawerActionId) => {
    sound.unlockAudio();
    sound.playClick();
    onClose();
    if (pickTimerRef.current !== null) {
      window.clearTimeout(pickTimerRef.current);
    }
    pickTimerRef.current = window.setTimeout(() => {
      pickTimerRef.current = null;
      onSelectAction(id);
    }, 110);
  };

  const renderSection = (title: string, items: DrawerMenuItem[]) => (
    <div className="py-2">
      <p className="px-4 pb-1.5 text-[11px] font-black text-slate-500 dark:text-slate-400">
        {title}
      </p>
      <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
        {items.map((item) => {
          const RowIcon = item.Icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handlePick(item.id)}
              className="w-full min-h-[54px] px-4 py-2.5 flex items-center gap-3 text-left hover:bg-emerald-50/70 dark:hover:bg-slate-800/80 active:bg-emerald-100/70 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-600"
            >
              <span
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${item.accentClass}`}
              >
                <RowIcon className="w-4.5 h-4.5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-black text-slate-900 dark:text-slate-100 truncate">
                    {item.label}
                  </span>
                  {item.badgeText && (
                    <span className="text-[11px] font-black text-amber-700 dark:text-amber-300 tabular-nums shrink-0">
                      {item.badgeText}
                    </span>
                  )}
                </div>
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  {item.subtitle}
                </p>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            key="side-drawer-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            aria-hidden="true"
            className={`fixed inset-0 ${Z_CLASS.DRAWER_BACKDROP} bg-slate-950/60`}
          />

          <motion.aside
            key="side-drawer-panel"
            id="app-side-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="പ്രധാന മെനു"
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            className={`fixed top-0 bottom-0 left-0 ${Z_CLASS.DRAWER_PANEL} w-[min(86vw,340px)] bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col`}
            style={{
              paddingTop: 'env(safe-area-inset-top)',
              paddingBottom: 'env(safe-area-inset-bottom)',
            }}
          >
            {/* Top Brand & Back Header */}
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
              <GuideGameBrandLogo size="sm" />
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onClose();
                }}
                aria-label="മെനു അടയ്ക്കുക"
                className="min-h-[40px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-black inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
                <span>അടയ്ക്കുക</span>
              </button>
            </div>

            {/* Compact Learner Identity (Tapping opens Profile directly) & Wallet Summary */}
            <div className="px-4 py-3 bg-emerald-950 text-white border-b border-emerald-800 shrink-0 space-y-2.5">
              <button
                type="button"
                onClick={() => handlePick('open_profile')}
                aria-label="എന്റെ Profile തുറക്കാം"
                className="w-full flex items-center gap-3 min-w-0 text-left rounded-2xl p-1.5 -m-1.5 hover:bg-white/10 active:bg-white/15 transition-colors cursor-pointer"
              >
                <ProfileAvatarBadge
                  avatarEmblemId={avatarEmblemId}
                  displayName={playerName || 'പഠിതാവ്'}
                  rankTier={rankTier}
                  size="sm"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-black text-white truncate">
                    {playerName || 'പഠിതാവ്'}
                  </p>
                  <p className="text-[11px] font-bold text-amber-300 truncate tabular-nums">
                    {rankTitleMl} · {completedLessonsCount}/{totalLessonsCount} പാഠങ്ങൾ
                  </p>
                </div>
                <span className="text-[10px] font-black text-emerald-200 inline-flex items-center gap-0.5 shrink-0">
                  <span>Profile</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </span>
              </button>
              <div className="flex items-center justify-between gap-2 text-xs font-black tabular-nums pt-1 border-t border-white/10">
                <span className="inline-flex items-center gap-1 text-slate-200">
                  <SilverCoinSvg className="w-4 h-4 shrink-0" />
                  <span>{silver}</span>
                </span>
                <span className="inline-flex items-center gap-1 text-amber-300">
                  <GoldCoinSvg className="w-4 h-4 shrink-0" />
                  <span>{gold}</span>
                </span>
                <span className="inline-flex items-center gap-1 text-sky-300">
                  <DiamondGemSvg className="w-4 h-4 shrink-0" />
                  <span>{diamond}</span>
                </span>
              </div>
            </div>

            {/* Scrollable Drawer Items */}
            <div className="flex-1 overflow-y-auto overscroll-contain divide-y divide-slate-200 dark:divide-slate-800">
              {renderSection('സമ്മാനങ്ങളും Market-ഉം', primaryTools)}
              {renderSection('സ്റ്റുഡിയോകളും വിവര കേന്ദ്രവും', studioTools)}
              {renderSection('ബാക്കപ്പും ക്രമീകരണങ്ങളും', systemTools)}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
};
