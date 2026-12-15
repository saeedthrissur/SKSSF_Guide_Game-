/**
 * Collapsible ⚙️ Secondary Vehicle Switches Slide-Drawer
 * Auto-collapsed off-screen by default; obeys universal HUD Auto-Hide and 3-state visibility.
 */

import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { VehicleSettingsAccentIcon } from '../ui/icons/SettingsAccentIcons';

export interface ControlsSlideDrawerProps {
  open: boolean;
  autoFaded: boolean;
  onToggleOpen: () => void;
  onClose: () => void;
  onOpenCustomize: () => void;
  onWakeHud: () => void;
  children: React.ReactNode;
}

export const ControlsSlideDrawer: React.FC<ControlsSlideDrawerProps> = ({
  open,
  autoFaded,
  onToggleOpen,
  onClose,
  onOpenCustomize,
  onWakeHud,
  children,
}) => {
  return (
    <div
      onPointerDown={onWakeHud}
      className={`pointer-events-none fixed right-0 top-1/2 -translate-y-1/2 z-[45] flex items-center transition-opacity duration-300 ${
        autoFaded ? 'opacity-35 hover:opacity-100' : 'opacity-100'
      }`}
    >
      <button
        type="button"
        data-symbol-id="vehicle_settings"
        onClick={onToggleOpen}
        aria-expanded={open}
        aria-label="വാഹന സ്വിച്ചുകൾ ഡ്രോയർ തുറക്കൂ"
        title="വാഹന സ്വിച്ചുകൾ & ഓട്ടോ-റൈഡ്"
        className="pointer-events-auto flex flex-col items-center justify-center gap-1 px-1.5 py-2.5 rounded-l-2xl bg-slate-950/92 hover:bg-slate-900 border-l-2 border-y-2 border-emerald-400/80 text-emerald-300 shadow-2xl cursor-pointer"
      >
        <VehicleSettingsAccentIcon className="w-4 h-4 shrink-0" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ x: 260, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 260, opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="pointer-events-auto w-[272px] sm:w-[300px] max-h-[72vh] overflow-y-auto bg-slate-950/96 border-l-2 border-y-2 border-emerald-400/75 rounded-l-2xl p-2.5 shadow-2xl text-white flex flex-col gap-2"
          >
            <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-1.5">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-black text-emerald-300">
                <VehicleSettingsAccentIcon className="w-4 h-4 shrink-0" />
                <span>വാഹന സ്വിച്ചുകൾ &amp; അസിസ്റ്റ്</span>
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={onOpenCustomize}
                  className="px-2 py-0.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/60 text-sky-200 text-[9.5px] font-black cursor-pointer"
                >
                  🎛️ കസ്റ്റമൈസ്
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
