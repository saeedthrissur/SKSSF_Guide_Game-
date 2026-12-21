import React from 'react';
import { ChevronDown } from 'lucide-react';
import { sound } from '../../../audio/ui-sfx/sound';

export interface SwitchRowProps {
  title: string;
  desc: string;
  checked: boolean;
  accentWarn?: boolean;
  onToggle: () => void;
}

export const SettingsSwitchRow: React.FC<SwitchRowProps> = ({
  title,
  desc,
  checked,
  accentWarn = false,
  onToggle,
}) => (
  <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 flex items-center justify-between gap-3">
    <div className="min-w-0">
      <p className="text-xs font-black text-slate-900 dark:text-slate-100 leading-snug">{title}</p>
      <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
        {desc}
      </p>
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={title}
      onClick={onToggle}
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
        checked
          ? accentWarn
            ? 'bg-amber-600 border-amber-700'
            : 'bg-emerald-600 border-emerald-700'
          : 'bg-slate-200 dark:bg-slate-700 border-slate-300 dark:border-slate-600'
      }`}
    >
      <span
        className={`inline-block h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  </div>
);

export interface SettingsAccordionProps {
  id: string;
  title: string;
  subtitle: string;
  Icon: React.ComponentType<{ className?: string }>;
  badgeText?: string;
  badgeWarn?: boolean;
  isOpen: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}

export const SettingsAccordionSection: React.FC<SettingsAccordionProps> = ({
  id,
  title,
  subtitle,
  Icon,
  badgeText,
  badgeWarn = false,
  isOpen,
  onToggle,
  children,
}) => (
  <section
    id={`settings-accordion-${id}`}
    className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden shadow-2xs"
  >
    <button
      type="button"
      onClick={() => {
        sound.playClick();
        onToggle();
      }}
      aria-expanded={isOpen}
      className="w-full px-3.5 py-3 flex items-center gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
    >
      <span className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
        <Icon className="w-5 h-5" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 min-w-0">
          <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-slate-100 truncate">
            {title}
          </p>
          {badgeText && (
            <span
              className={`px-1.5 py-0.5 rounded-md text-[10px] font-black shrink-0 ${
                badgeWarn
                  ? 'bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300'
                  : 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300'
              }`}
            >
              {badgeText}
            </span>
          )}
        </div>
        <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate mt-0.5">
          {subtitle}
        </p>
      </div>
      <ChevronDown
        className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-200 ${
          isOpen ? 'rotate-180 text-emerald-700 dark:text-emerald-300' : ''
        }`}
      />
    </button>
    {isOpen && (
      <div className="px-3.5 pb-4 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3">
        {children}
      </div>
    )}
  </section>
);
