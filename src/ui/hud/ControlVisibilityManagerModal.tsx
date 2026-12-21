import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X } from 'lucide-react';
import { sound } from '../../audio/ui-sfx/sound';
import {
  getControlsForVehicle,
  saveHudScale,
  saveHudVisibilityMap,
  type HudControlId,
  type HudControlVisibilityMode,
  type HudVehicleContext,
  type HudVisibilityMap,
} from '../../utils/hudControlRegistry';

interface ControlVisibilityManagerModalProps {
  open: boolean;
  onClose: () => void;
  activeHudVehicleCtx: HudVehicleContext;
  hudScale: number;
  setHudScale: React.Dispatch<React.SetStateAction<number>>;
  setLayoutEditMode: React.Dispatch<React.SetStateAction<boolean>>;
  visOf: (id: HudControlId) => HudControlVisibilityMode;
  setControlVisibilityMode: (
    ctx: HudVehicleContext,
    ctrlId: HudControlId,
    mode: HudControlVisibilityMode
  ) => void;
  setHudVisibilityMap: React.Dispatch<React.SetStateAction<HudVisibilityMap>>;
  onToast: (msg: string) => void;
}

export const ControlVisibilityManagerModal: React.FC<ControlVisibilityManagerModalProps> = ({
  open,
  onClose,
  activeHudVehicleCtx,
  hudScale,
  setHudScale,
  setLayoutEditMode,
  visOf,
  setControlVisibilityMode,
  setHudVisibilityMap,
  onToast,
}) => (
  <AnimatePresence>
    {open && (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="pointer-events-auto fixed inset-0 z-[155] bg-slate-950/90 flex items-center justify-center p-3"
      >
        <motion.div
          initial={{ scale: 0.94, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.94, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-lg max-h-[85vh] overflow-hidden rounded-2xl bg-slate-900 border-2 border-sky-400/80 text-white shadow-2xl flex flex-col"
        >
          <div className="flex items-center justify-between gap-2 px-4 py-3 bg-slate-950 border-b border-slate-800">
            <div>
              <h3 className="text-sm font-black text-sky-300">
                🎛️ കൺട്രോൾ &amp; സ്വിച്ച് വിസിബിലിറ്റി ({activeHudVehicleCtx.toUpperCase()})
              </h3>
              <p className="text-[10.5px] font-bold text-slate-400">
                സ്റ്റിയറിംഗ് ഉൾപ്പെടെ ഓരോ സ്വിച്ചും സ്ക്രീനിൽ / ഡ്രോയറിൽ / ഹൈഡ് ആയി ക്രമീകരിക്കാം
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="px-4 py-2.5 bg-slate-950/60 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-1 min-w-[180px]">
              <span className="text-[11px] font-black text-slate-200 whitespace-nowrap">
                സ്വിച്ച് വലുപ്പം ({Math.round(hudScale * 100)}%)
              </span>
              <input
                type="range"
                min={0.75}
                max={1.25}
                step={0.05}
                value={hudScale}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setHudScale(val);
                  saveHudScale(val);
                }}
                className="flex-1 h-2 accent-sky-400 cursor-pointer"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onClose();
                setLayoutEditMode(true);
              }}
              className="px-2.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[10.5px] font-black cursor-pointer"
            >
              ✋ ഡ്രാഗ് &amp; ഡ്രോപ്പ് എഡിറ്റ്
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
            {getControlsForVehicle(activeHudVehicleCtx).map((ctrl) => {
              const curMode = visOf(ctrl.id);
              return (
                <div
                  key={ctrl.id}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-950/85 border border-slate-800"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-base shrink-0">{ctrl.icon}</span>
                    <span className="text-xs font-black text-slate-100 truncate">
                      {ctrl.labelMl}
                    </span>
                  </div>
                  <div className="inline-flex items-center gap-1 shrink-0">
                    {(
                      [
                        { id: 'hud', label: 'HUD' },
                        { id: 'drawer', label: 'ഡ്രോയർ' },
                        { id: 'hidden', label: 'ഹൈഡ്' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          setControlVisibilityMode(activeHudVehicleCtx, ctrl.id, opt.id);
                        }}
                        className={`px-2 py-1 rounded-lg text-[10px] font-black border cursor-pointer ${
                          curMode === opt.id
                            ? opt.id === 'hud'
                              ? 'bg-emerald-400 text-slate-950 border-white'
                              : opt.id === 'drawer'
                              ? 'bg-sky-400 text-slate-950 border-white'
                              : 'bg-rose-500 text-white border-rose-200'
                            : 'bg-slate-900 hover:bg-slate-800 text-slate-400 border-slate-700'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="px-4 py-2.5 bg-slate-950 border-t border-slate-800 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setHudVisibilityMap({});
                saveHudVisibilityMap({});
                setHudScale(1);
                saveHudScale(1);
                onToast('🎛️ എല്ലാ സ്വിച്ച് വിസിബിലിറ്റി ക്രമീകരണങ്ങളും ഡിഫോൾട്ടാക്കി.');
              }}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-black cursor-pointer"
            >
              ↺ ഡിഫോൾട്ട് റീസെറ്റ്
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black cursor-pointer"
            >
              ✓ സേവ് &amp; അടയ്ക്കൂ
            </button>
          </div>
        </motion.div>
      </motion.div>
    )}
  </AnimatePresence>
);
