/**
 * Single-Toast In-Game HUD Notifications Banner
 * Strictly displays ONE non-blocking notification pill at a time with instant tap-to-dismiss
 * and automatic timeout retraction so it never stacks or occludes the 3D viewport.
 */

import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';

export interface NotificationsBannerProps {
  message: string | null;
  tone?: 'info' | 'warning' | 'success';
  onDismiss?: () => void;
}

export const NotificationsBanner: React.FC<NotificationsBannerProps> = ({
  message,
  tone = 'info',
  onDismiss,
}) => {
  const toneClasses =
    tone === 'warning'
      ? 'bg-rose-950/92 border-rose-400/85 text-rose-100'
      : tone === 'success'
      ? 'bg-emerald-950/92 border-emerald-400/85 text-emerald-100'
      : 'bg-slate-950/92 border-sky-400/75 text-sky-100';

  return (
    <AnimatePresence>
      {message && (
        <motion.div
          key={message}
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.18 }}
          className="pointer-events-none fixed top-11 left-1/2 -translate-x-1/2 z-[62] max-w-[88vw] sm:max-w-md px-2"
        >
          <div
            className={`pointer-events-auto inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border shadow-2xl text-[10.5px] sm:text-[11px] font-black ${toneClasses}`}
          >
            <span className="leading-snug">{message}</span>
            {onDismiss && (
              <button
                type="button"
                onClick={onDismiss}
                aria-label="അടയ്ക്കൂ"
                className="p-0.5 rounded-md hover:bg-white/10 cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
