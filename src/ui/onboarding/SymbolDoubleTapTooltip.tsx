import React, { useEffect, useRef, useState } from 'react';

interface TooltipState {
  label: string;
  x: number;
  y: number;
  key: number;
}

/**
 * Global Double-Tap / Double-Click Symbol Name Tooltip
 * Whenever a user double-taps (touch or mouse) any symbol-only button carrying
 * `data-symbol-name`, `aria-label`, or `title`, displays a crisp floating label
 * directly above that symbol for 2.2 seconds.
 */
export const SymbolDoubleTapTooltip: React.FC = () => {
  const [tip, setTip] = useState<TooltipState | null>(null);
  const lastTapRef = useRef<{ el: HTMLElement | null; time: number }>({ el: null, time: 0 });
  const hideTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const showForButton = (btn: HTMLElement) => {
      const label =
        btn.getAttribute('data-symbol-name') ||
        btn.getAttribute('aria-label') ||
        btn.getAttribute('title');
      if (!label || !label.trim()) return;

      const rect = btn.getBoundingClientRect();
      if (rect.width <= 0 && rect.height <= 0) return;

      const clampedX = Math.max(88, Math.min(window.innerWidth - 88, rect.left + rect.width * 0.5));
      const clampedY = Math.max(44, rect.top - 10);

      setTip({
        label: label.trim(),
        x: clampedX,
        y: clampedY,
        key: Date.now(),
      });

      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
      }
      hideTimerRef.current = window.setTimeout(() => {
        setTip(null);
      }, 2200);
    };

    const handleDblClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const btn = target?.closest('button, [role="button"]') as HTMLElement | null;
      if (btn) showForButton(btn);
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') return;
      const target = e.target as HTMLElement | null;
      const btn = target?.closest('button, [role="button"]') as HTMLElement | null;
      if (!btn) return;
      const now = performance.now();
      if (lastTapRef.current.el === btn && now - lastTapRef.current.time < 340) {
        showForButton(btn);
        lastTapRef.current = { el: null, time: 0 };
      } else {
        lastTapRef.current = { el: btn, time: now };
      }
    };

    window.addEventListener('dblclick', handleDblClick, true);
    window.addEventListener('pointerdown', handlePointerDown, true);
    return () => {
      window.removeEventListener('dblclick', handleDblClick, true);
      window.removeEventListener('pointerdown', handlePointerDown, true);
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
      }
    };
  }, []);

  if (!tip) return null;

  return (
    <div
      key={tip.key}
      role="status"
      aria-live="polite"
      style={{ left: tip.x, top: tip.y }}
      className="fixed z-[9999] -translate-x-1/2 -translate-y-full pointer-events-none px-3 py-1.5 rounded-xl bg-slate-950/95 text-amber-200 border border-amber-400/50 shadow-xl text-xs font-extrabold whitespace-nowrap max-w-[85vw] truncate"
    >
      {tip.label}
    </div>
  );
};
