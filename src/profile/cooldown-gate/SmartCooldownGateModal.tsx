import React, { useEffect, useState } from 'react';
import { BookOpen, Clock, Search, X, Zap } from 'lucide-react';
import { ANTI_INFLATION_CAPS, useEcosystem } from '../../storage/ecosystemStore';
import { sound } from '../../audio/ui-sfx/sound';
import { DiamondGemSvg, GoldCoinSvg } from '../../ui/artwork/CurrencyIcons';

// ==================== SMART 1-HOUR COOLDOWN GATE MODAL ====================

export const SmartCooldownGateModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
}> = ({ isOpen, onClose }) => {
  const { state, skipCooldown, clearCooldownNow } = useEcosystem();
  const [now, setNow] = useState(() => Date.now());
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [isOpen]);

  const remainingMs = Math.max(0, state.progression.cooldownUntil - now);
  if (!isOpen || remainingMs <= 0) return null;

  const mins = Math.floor(remainingMs / 60000);
  const secs = Math.floor((remainingMs % 60000) / 1000);

  return (
    <div
      className="fixed inset-0 z-[112] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto overscroll-contain"
      role="dialog"
      aria-modal="true"
      aria-label="പഠന വിശ്രമം"
    >
      <div className="max-w-md w-full my-auto rounded-3xl border-2 border-amber-400 bg-white shadow-2xl p-5 text-center space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-black text-emerald-800">സ്മാർട്ട് പഠന വിശ്രമം</span>
          <button
            type="button"
            onClick={() => {
              clearCooldownNow();
              onClose();
            }}
            aria-label="അടയ്ക്കുക"
            className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <Clock className="w-10 h-10 text-amber-500 mx-auto" />
        <div className="space-y-1">
          <h3 className="text-lg font-black text-slate-900">
            മികച്ച പഠന പുരോഗതി!
          </h3>
          <p className="text-xs font-semibold text-slate-600 leading-relaxed">
            ചെറിയൊരു വിശ്രമം എടുക്കാം — അല്ലെങ്കിൽ തടസ്സമില്ലാതെ ഇപ്പോൾ തന്നെ അടുത്ത പാഠത്തിലേക്ക് തുടരാം!
          </p>
        </div>

        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 py-3">
          <p className="text-[11px] font-bold text-emerald-800">വിശ്രമ സമയം</p>
          <p className="text-2xl font-black font-mono text-emerald-950 tabular-nums">
            {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
          </p>
        </div>

        {msg && <p className="text-xs font-extrabold text-rose-700">{msg}</p>}

        <button
          type="button"
          onClick={() => {
            sound.unlockAudio();
            sound.playUnlock();
            clearCooldownNow();
            onClose();
          }}
          className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-black shadow-sm cursor-pointer"
        >
          ▶ ഇപ്പോൾ തന്നെ ഗെയിം തുടരാം
        </button>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              const res = skipCooldown('gold');
              if (res.ok) {
                sound.playUnlock();
                onClose();
              } else {
                sound.playError();
                setMsg(res.message);
              }
            }}
            className="min-h-[42px] px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <GoldCoinSvg className="w-4 h-4 shrink-0" />
            <span>
              {ANTI_INFLATION_CAPS.COOLDOWN_SKIP_GOLD} സ്വർണ്ണം ({state.wallet.gold})
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              const res = skipCooldown('diamond');
              if (res.ok) {
                sound.playUnlock();
                onClose();
              } else {
                sound.playError();
                setMsg(res.message);
              }
            }}
            className="min-h-[42px] px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <DiamondGemSvg className="w-4 h-4 shrink-0" />
            <span>
              {ANTI_INFLATION_CAPS.COOLDOWN_SKIP_DIAMOND} വജ്രം ({state.wallet.diamond})
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};

