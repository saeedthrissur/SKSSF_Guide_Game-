import React from 'react';
import { Sparkles, X } from 'lucide-react';
import { dismissFirstStartPrompt } from '../../storage/nuclear-cache-reset/siteDataReset';
import { sound } from '../../audio/ui-sfx/sound';

export interface FreshInstallBackupModalProps {
  isOpen: boolean;
  onDismiss: () => void;
  onRestoreBackup: () => void;
}

export const FreshInstallBackupModal: React.FC<FreshInstallBackupModalProps> = ({
  isOpen,
  onDismiss,
  onRestoreBackup,
}) => {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="SKSSF ഗൈഡ് ഗെയിം സ്വാഗതം"
      className="fixed inset-0 z-[125] bg-slate-950/78 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border-2 border-emerald-500 shadow-2xl p-5 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-[11px] font-black">
              <Sparkles className="w-3.5 h-3.5" /> SKSSF ഗൈഡ് ഗെയിം
            </span>
            <h2 className="text-lg font-black text-slate-900 dark:text-white leading-snug">
              സ്വാഗതം! എങ്ങനെ തുടങ്ങാം?
            </h2>
          </div>
          <button
            type="button"
            aria-label="അടയ്ക്കുക"
            onClick={() => {
              dismissFirstStartPrompt();
              onDismiss();
            }}
            className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 leading-relaxed">
          നിങ്ങളുടെ പക്കൽ മുൻപ് സേവ് ചെയ്ത{' '}
          <strong className="text-emerald-700 dark:text-emerald-300">.skbkp ബാക്കപ്പ് ഫയൽ</strong>{' '}
          ഉണ്ടെങ്കിൽ ഇപ്പോൾ തന്നെ മുഴുവൻ പുരോഗതിയും തിരിച്ചെടുക്കാം, അല്ലെങ്കിൽ പുതിയ യാത്ര തുടങ്ങാം.
        </p>
        <div className="grid grid-cols-1 gap-2.5">
          <button
            type="button"
            onClick={() => {
              sound.unlockAudio();
              sound.playClick();
              dismissFirstStartPrompt();
              onRestoreBackup();
            }}
            className="min-h-[46px] px-4 py-2.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs sm:text-sm font-black inline-flex items-center justify-center gap-2 cursor-pointer shadow-sm"
          >
            <span>📂 പഴയ .skbkp ബാക്കപ്പ് റീസ്റ്റോർ ചെയ്യൂ</span>
          </button>
          <button
            type="button"
            onClick={() => {
              sound.unlockAudio();
              sound.playPop();
              dismissFirstStartPrompt();
              onDismiss();
            }}
            className="min-h-[46px] px-4 py-2.5 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-black inline-flex items-center justify-center gap-2 cursor-pointer shadow-sm"
          >
            <span>🚀 പുതിയ ഗെയിം തുടങ്ങൂ</span>
          </button>
        </div>
      </div>
    </div>
  );
};
