import React from 'react';
import { ArrowRight, Sparkles, X } from 'lucide-react';
import {
  getFeatureSpec,
  type KeralaCityVehicleId,
  type UnlockableFeatureId,
} from '../storage/passes-rewards/featureUnlockStore';
import { sound } from '../audio/ui-sfx/sound';
import { Z_CLASS } from '../utils/zIndexScale';

export interface FeatureUnlockSpotlightModalProps {
  featureId: UnlockableFeatureId | null;
  onTryNow: (featureId: UnlockableFeatureId, vehicleId?: KeralaCityVehicleId) => void;
  onDismiss: (featureId: UnlockableFeatureId) => void;
}

/**
 * 1-Step Celebratory Unlock Spotlight Tutorial:
 * Appears whenever a player earns a new 3D vehicle or bonus sticker feature,
 * explaining in 1 short Malayalam sentence what they received and where to tap to use it.
 */
export const FeatureUnlockSpotlightModal: React.FC<FeatureUnlockSpotlightModalProps> = ({
  featureId,
  onTryNow,
  onDismiss,
}) => {
  if (!featureId) return null;
  const spec = getFeatureSpec(featureId);

  return (
    <div
      className={`fixed inset-0 ${Z_CLASS.MODAL_BACKDROP} bg-slate-950/75 flex items-center justify-center p-4`}
      role="dialog"
      aria-modal="true"
      aria-label="പുതിയ സൗകര്യം തുറന്നുകിട്ടി"
      onClick={() => {
        sound.playClick();
        onDismiss(featureId);
      }}
    >
      <div
        className="w-full max-w-md rounded-3xl border-2 border-amber-400 bg-gradient-to-br from-emerald-950 via-emerald-900 to-slate-950 text-white shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 pt-4 pb-2 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/60 text-amber-300 text-xs font-black">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{spec.category === 'vehicle' ? 'ബോണസ് 3D മിനി ഗെയിം സമ്മാനം!' : 'പുതിയ സമ്മാനം തുറന്നുകിട്ടി!'}</span>
          </span>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onDismiss(featureId);
            }}
            aria-label="അടയ്ക്കുക"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 pb-5 pt-2 text-center space-y-4">
          {/* Glowing Unlock Emblem */}
          <div className="mx-auto w-24 h-24 rounded-3xl bg-gradient-to-br from-amber-300 via-amber-400 to-emerald-500 p-1 shadow-[0_0_28px_rgba(251,191,36,0.45)]">
            <div className="w-full h-full rounded-[20px] bg-emerald-950 flex items-center justify-center text-5xl">
              {spec.emoji}
            </div>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-lg sm:text-xl font-black text-amber-200 leading-snug">
              {spec.titleMl}
            </h3>
            <p className="text-xs sm:text-sm font-bold text-emerald-100 leading-relaxed">
              {spec.subtitleMl}
            </p>
          </div>

          {/* 1-Step Spotlight Instruction Box */}
          <div className="rounded-2xl bg-slate-950/75 border border-emerald-400/50 p-3.5 text-left space-y-1">
            <p className="text-[11px] font-black text-amber-300 tracking-wide">
              {spec.category === 'vehicle'
                ? 'എന്താണ് ഈ കളി? (അധിക XP & നാണയങ്ങൾക്കുള്ള ബോണസ് മിഷൻ)'
                : 'എങ്ങനെ ഉപയോഗിക്കാം?'}
            </p>
            <p className="text-xs font-bold text-white leading-relaxed">
              {spec.howToUseMl}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                sound.unlockAudio();
                sound.playSuccess();
                onTryNow(featureId, spec.vehicleId);
              }}
              className="flex-1 min-h-[46px] px-4 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs sm:text-sm font-black inline-flex items-center justify-center gap-1.5 shadow-lg cursor-pointer"
            >
              <span>{spec.buttonLabelMl}</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onDismiss(featureId);
              }}
              className="min-h-[44px] px-4 rounded-2xl bg-white/10 hover:bg-white/20 text-emerald-100 text-xs font-black cursor-pointer"
            >
              പിന്നീട് നോക്കാം
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
