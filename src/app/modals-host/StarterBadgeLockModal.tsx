import React from 'react';
import { Award, CheckCircle2, Lock, X } from 'lucide-react';
import { sound } from '../../audio/ui-sfx/sound';

export interface StarterBadgeLockModalProps {
  isOpen: boolean;
  nameInput: string;
  unitInput: string;
  lockError: string | null;
  onConfirmLock: () => void;
  onDismiss: () => void;
}

export const StarterBadgeLockModal: React.FC<StarterBadgeLockModalProps> = ({
  isOpen,
  nameInput,
  unitInput,
  lockError,
  onConfirmLock,
  onDismiss,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="പാഠം 5 ഔദ്യോഗിക ബാഡ്ജ് & സ്ഥിരമായ പേര് ലോക്ക്"
    >
      <div className="w-full max-w-md rounded-3xl bg-white border-2 border-amber-400 shadow-2xl overflow-hidden my-auto">
        <div className="bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-900 text-white px-5 py-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-10 h-10 rounded-2xl bg-amber-400 text-slate-950 inline-flex items-center justify-center shrink-0 shadow-md">
              <Award className="w-6 h-6" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-black text-amber-300 uppercase tracking-wider">
                പാഠം 5 പൂർത്തിയായി!
              </p>
              <h2 className="text-base sm:text-lg font-black leading-tight">
                ആദ്യ ഔദ്യോഗിക ബാഡ്ജ് അൺലോക്ക്!
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="പിന്നീട്"
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-3.5">
          <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 px-3.5 py-2.5 flex items-start gap-2.5">
            <Lock className="w-4 h-4 text-amber-800 shrink-0 mt-0.5" />
            <p className="text-xs font-black text-amber-950 leading-relaxed">
              ഈ പേര് നിങ്ങളുടെ 32-അക്ക ID-യുമായി സ്ഥിരമായി ലോക്ക് ആകും — പിന്നീട് മാറ്റാൻ കഴിയില്ല!
            </p>
          </div>

          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 space-y-2">
            <p className="text-xs font-black text-emerald-950">
              നിങ്ങളുടെ പേരും സ്ഥലവും പ്രൊഫൈലിൽ ഒരിക്കൽ മാത്രം രജിസ്റ്റർ ചെയ്താൽ മതി — എല്ലാ ബാഡ്ജുകളിലും സർട്ടിഫിക്കറ്റുകളിലും പോസ്റ്റുകളിലും അത് തനിയെ വരും.
            </p>
            {nameInput.trim().length >= 2 && (
              <p className="text-xs font-extrabold text-slate-800">
                നിലവിലെ പേര്: <span className="text-emerald-800">{nameInput}</span>
                {unitInput.trim() ? ` · ${unitInput}` : ''}
              </p>
            )}
          </div>

          {lockError && (
            <p className="text-xs font-extrabold text-rose-800 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
              {lockError}
            </p>
          )}

          <div className="flex flex-col sm:flex-row gap-2 pt-1">
            {nameInput.trim().length >= 2 ? (
              <button
                type="button"
                onClick={onConfirmLock}
                className="flex-1 min-h-[46px] px-4 py-2.5 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-black shadow-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>സ്ഥിരീകരിച്ച് ബാഡ്ജ് &amp; DP ഉണ്ടാക്കാം</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  window.dispatchEvent(new CustomEvent('skssf:open-profile-registration'));
                }}
                className="flex-1 min-h-[46px] px-4 py-2.5 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-black shadow-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>🪪 പ്രൊഫൈലിൽ പേരും സ്ഥലവും രജിസ്റ്റർ ചെയ്യാം →</span>
              </button>
            )}
            <button
              type="button"
              onClick={onDismiss}
              className="min-h-[44px] px-3.5 py-2 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-black cursor-pointer"
            >
              പിന്നീട്
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
