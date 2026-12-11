import React from 'react';
import { Cpu, Gauge, Layers, Sparkles, Smartphone, Zap } from 'lucide-react';
import {
  GRAPHICS_TIER_PROFILES,
  setGraphicsQualityPref,
  useGraphicsQuality,
  type GraphicsQualityPref,
} from '../../storage/prefs/graphicsModePrefs';
import { sound } from '../../audio/ui-sfx/sound';

export interface GraphicsTierSelectorProps {
  /** Compact inline mode for Vehicle Launchers; full grid mode for Settings Hub */
  compact?: boolean;
  onSelectToast?: (msg: string) => void;
}

const TIER_OPTIONS: {
  id: GraphicsQualityPref;
  titleMl: string;
  subtitleEn: string;
  descMl: string;
  Icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: 'auto',
    titleMl: 'ഓട്ടോ (സ്മാർട്ട്)',
    subtitleEn: 'Smart Auto-Detect',
    descMl: 'ഉപകരണവും നെറ്റ്‌വർക്കും നോക്കി മികച്ചത് (ഹൈ 3D മുൻഗണന) സ്വയം തിരഞ്ഞെടുക്കുന്നു.',
    Icon: Zap,
  },
  {
    id: 'high',
    titleMl: 'ഹൈ / അൾട്രാ 3D',
    subtitleEn: 'High 3D',
    descMl: 'പൂർണ്ണ നിഴലുകൾ, മഴ/പ്രളയ ഇഫക്റ്റുകൾ, വിശാലമായ കാഴ്ച & കെട്ടിട ഇന്റീരിയറുകൾ.',
    Icon: Sparkles,
  },
  {
    id: 'medium',
    titleMl: 'മീഡിയം 3D',
    subtitleEn: 'Medium 3D',
    descMl: 'മൊബൈലുകൾക്ക് സന്തുലിത വെളിച്ചവും സുഗമമായ FPS-ഉം.',
    Icon: Smartphone,
  },
  {
    id: 'low',
    titleMl: 'ലോ 3D ലൈറ്റ് (2G)',
    subtitleEn: 'Low 3D Lite',
    descMl: 'കുറഞ്ഞ റാം PC & 2G നെറ്റ്‌വർക്കിനായി നിഴലുകൾ ഒഴിവാക്കി വേഗത്തിൽ ലോഡ് ചെയ്യുന്നു.',
    Icon: Gauge,
  },
  {
    id: '2d',
    titleMl: '2D ക്ലാസിക് മോഡ്',
    subtitleEn: '2D Equivalent',
    descMl: 'Three.js / WebGL ലോഡ് ചെയ്യാതെ നേരിട്ട് 2D മോഡിൽ കളിക്കാം.',
    Icon: Layers,
  },
];

/**
 * Compact badge showing the currently active / auto-detected graphics tier
 * (e.g. "Auto (High 3D Active)" or "Auto (Low 3D Lite — 2G Mode)").
 */
export const ActiveGraphicsModeBadge: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { resolvedTier, badgeEn, badgeMl } = useGraphicsQuality();
  const toneClass =
    resolvedTier === 'high'
      ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200'
      : resolvedTier === 'medium'
      ? 'border-sky-300 dark:border-sky-700 bg-sky-50 dark:bg-sky-950/60 text-sky-900 dark:text-sky-200'
      : resolvedTier === 'low'
      ? 'border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/60 text-amber-950 dark:text-amber-200'
      : 'border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200';

  return (
    <div
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-extrabold ${toneClass} ${className}`}
      title={badgeMl}
    >
      <Cpu className="w-3.5 h-3.5 shrink-0" />
      <span>{badgeEn}</span>
    </div>
  );
};

export const GraphicsTierSelector: React.FC<GraphicsTierSelectorProps> = ({
  compact = false,
  onSelectToast,
}) => {
  const { pref, resolvedTier, autoReport, badgeEn, badgeMl } = useGraphicsQuality();

  const handleSelect = (nextPref: GraphicsQualityPref) => {
    sound.playClick();
    setGraphicsQualityPref(nextPref, true);
    if (!onSelectToast) return;
    if (nextPref === 'auto') {
      onSelectToast(`സ്മാർട്ട് ഓട്ടോ-ഡിറ്റക്റ്റ് സജീവം — ${autoReport.reasonMl}`);
    } else {
      onSelectToast(`${GRAPHICS_TIER_PROFILES[nextPref].labelMl} തിരഞ്ഞെടുത്തു.`);
    }
  };

  if (compact) {
    return (
      <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/60 p-2.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <ActiveGraphicsModeBadge />
          <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            {badgeMl}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {TIER_OPTIONS.map(({ id, titleMl, Icon }) => {
            const isSelected = pref === id;
            const disabled = id !== '2d' && id !== 'auto' && !autoReport.webglSupported;
            return (
              <button
                key={id}
                type="button"
                disabled={disabled}
                onClick={() => handleSelect(id)}
                className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-[11px] font-black inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                  isSelected
                    ? id === '2d'
                      ? 'bg-amber-400 text-slate-950 border-amber-500 shadow-2xs'
                      : 'bg-emerald-700 text-white border-emerald-700 shadow-2xs'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{titleMl}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Layers className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-slate-100">
              4-ടയർ ഗ്രാഫിക്സ് &amp; പെർഫോമൻസ് എഞ്ചിൻ
            </p>
            <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {badgeMl}
            </p>
          </div>
        </div>
        <ActiveGraphicsModeBadge />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
        {TIER_OPTIONS.map(({ id, titleMl, subtitleEn, descMl, Icon }) => {
          const isSelected = pref === id;
          const isAutoActiveTier = pref === 'auto' && resolvedTier === id;
          const disabled = id !== '2d' && id !== 'auto' && !autoReport.webglSupported;
          return (
            <button
              key={id}
              type="button"
              disabled={disabled}
              onClick={() => handleSelect(id)}
              className={`min-h-[60px] px-3 py-2.5 rounded-xl border text-left transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                isSelected
                  ? id === '2d'
                    ? 'bg-amber-400 text-slate-950 border-amber-500 shadow-xs'
                    : 'bg-emerald-700 text-white border-emerald-700 shadow-xs'
                  : isAutoActiveTier
                  ? 'bg-emerald-50/80 dark:bg-emerald-950/40 text-slate-900 dark:text-slate-100 border-emerald-400 dark:border-emerald-600'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-black">
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{titleMl}</span>
                </span>
                <span
                  className={`text-[10px] font-bold ${
                    isSelected
                      ? id === '2d'
                        ? 'text-amber-950'
                        : 'text-emerald-100'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {subtitleEn}
                </span>
              </div>
              <span
                className={`block text-[10px] font-semibold mt-1 leading-snug ${
                  isSelected
                    ? id === '2d'
                      ? 'text-amber-950'
                      : 'text-emerald-100'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {descMl}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-800 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
        <span>
          സജീവ നില: <strong className="text-slate-800 dark:text-slate-200">{badgeEn}</strong>
        </span>
        <span className="tabular-nums">
          WebGL2: {autoReport.webgl2Supported ? 'OK' : autoReport.webglSupported ? 'WebGL1' : 'No'}
          {autoReport.deviceMemoryGb !== null ? ` · RAM: ${autoReport.deviceMemoryGb}GB` : ''}
          {autoReport.hardwareCores !== null ? ` · CPU: ${autoReport.hardwareCores}c` : ''}
          {autoReport.effectiveNetwork ? ` · Net: ${autoReport.effectiveNetwork.toUpperCase()}` : ''}
        </span>
      </div>
    </div>
  );
};
