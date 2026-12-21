import React from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Camera,
  Info,
  X,
} from 'lucide-react';
import { sound } from '../../audio/ui-sfx/sound';
import { saveShowButtonLabels } from '../../controls/hudLayoutPersistence';

interface SimulationButtonTutorialModalProps {
  open: boolean;
  onDismiss: () => void;
  showButtonLabels: boolean;
  setShowButtonLabels: React.Dispatch<React.SetStateAction<boolean>>;
}

export const SimulationButtonTutorialModal: React.FC<SimulationButtonTutorialModalProps> = ({
  open,
  onDismiss,
  showButtonLabels,
  setShowButtonLabels,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-3"
      onClick={onDismiss}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-slate-900 border-2 border-emerald-400/70 text-slate-100 shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-4 py-3 bg-slate-950 border-b border-slate-800">
          <div className="inline-flex items-center gap-2 text-sm font-black text-emerald-300">
            <BookOpen className="w-4 h-4 shrink-0" />
            <span>കൺട്രോൾ ബട്ടൺ ഗൈഡ്</span>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="അടയ്ക്കുക"
            className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 space-y-2.5 text-xs">
          <p className="text-slate-300 font-semibold leading-relaxed">
            സ്ക്രീൻ വൃത്തിയായി കാണാൻ ഡ്രൈവിംഗ്/ഫ്ലൈറ്റ് ബട്ടണുകൾ ഐക്കൺ മാത്രമായി ക്രമീകരിച്ചിരിക്കുന്നു. ആവശ്യമെങ്കിൽ{' '}
            <strong className="text-sky-300">കൺട്രോളർ സെറ്റിംഗ്സ്</strong> വഴി ബട്ടൺ പേരുകൾ ON ആക്കാം.
          </p>
          <div className="grid grid-cols-2 gap-2 text-[11px] font-bold">
            <div className="flex items-center gap-2 rounded-xl bg-slate-950/90 border border-slate-800 p-2">
              <ArrowUp className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>വേഗം / മുന്നോട്ട്</span>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-slate-950/90 border border-slate-800 p-2">
              <ArrowDown className="w-4 h-4 text-rose-400 shrink-0" />
              <span>ബ്രേക്ക് / പിന്നോട്ട്</span>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-slate-950/90 border border-slate-800 p-2">
              <ArrowLeft className="w-4 h-4 text-amber-300 shrink-0" />
              <span>ഇടത് ഇൻഡിക്കേറ്റർ</span>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-slate-950/90 border border-slate-800 p-2">
              <ArrowRight className="w-4 h-4 text-amber-300 shrink-0" />
              <span>വലത് ഇൻഡിക്കേറ്റർ</span>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-slate-950/90 border border-slate-800 p-2">
              <Info className="w-4 h-4 text-sky-400 shrink-0" />
              <span>സ്ഥലം, വാഹനം &amp; ടൈംലൈൻ</span>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-slate-950/90 border border-slate-800 p-2">
              <Camera className="w-4 h-4 text-emerald-300 shrink-0" />
              <span>സിനിമാറ്റിക് ക്യാമറ</span>
            </div>
          </div>
          <div className="flex items-center justify-between gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                const next = !showButtonLabels;
                setShowButtonLabels(next);
                saveShowButtonLabels(next);
              }}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-sky-400/50 text-sky-200 text-[11px] font-black cursor-pointer"
            >
              ബട്ടൺ പേരുകൾ: {showButtonLabels ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onDismiss();
              }}
              className="px-4 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black cursor-pointer"
            >
              മനസ്സിലായി
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
