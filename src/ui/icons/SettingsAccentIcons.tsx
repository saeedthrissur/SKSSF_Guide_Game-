import React, { useRef, useState } from 'react';

export interface AccentIconProps {
  className?: string;
}

/** Main Global Settings Icon (classic primary gear) */
export const GlobalSettingsGearIcon: React.FC<AccentIconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="3.2" />
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
  </svg>
);

/** Game Settings Icon — Gamepad with subtle gear accent in top-right */
export const GameSettingsAccentIcon: React.FC<AccentIconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M6 12h3M7.5 10.5v3" />
    <circle cx="13.8" cy="11.5" r="0.8" fill="currentColor" />
    <path d="M11.5 7.5H6.8A4.3 4.3 0 0 0 2.5 11.8l-.6 4.1a2.4 2.4 0 0 0 4.2 1.9l1.8-1.8h6.2l1.2 1.2" />
    {/* Subtle corner gear accent */}
    <circle cx="18.2" cy="17.8" r="2.1" />
    <path d="M18.2 14.3v1.1M18.2 20.2v1.1M14.7 17.8h1.1M20.6 17.8h1.1M15.7 15.3l.8.8M19.9 19.5l.8.8M20.7 15.3l-.8.8M16.5 19.5l-.8.8" />
  </svg>
);

/** Feature Settings Icon — Toggle sliders with subtle gear accent */
export const FeatureSettingsAccentIcon: React.FC<AccentIconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <line x1="3" y1="6" x2="14" y2="6" />
    <circle cx="8" cy="6" r="2" />
    <line x1="3" y1="12" x2="12" y2="12" />
    <circle cx="5.5" cy="12" r="1.8" />
    <line x1="3" y1="18" x2="11" y2="18" />
    <circle cx="9" cy="18" r="1.8" />
    {/* Subtle corner gear accent */}
    <circle cx="18" cy="15.5" r="2.3" />
    <path d="M18 11.8v1.2M18 18v1.2M14.3 15.5h1.2M20.5 15.5h1.2M15.4 12.9l.85.85M19.75 17.25l.85.85M20.6 12.9l-.85.85M16.25 17.25l-.85.85" />
  </svg>
);

/** Vehicle / Controller Settings Icon — Steering wheel with subtle gear accent */
export const VehicleSettingsAccentIcon: React.FC<AccentIconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M18.2 10.6a7.5 7.5 0 1 0-7.6 8.4" />
    <circle cx="10.5" cy="11.5" r="1.8" />
    <path d="M3.5 11.5h5.2M12.3 11.5h5.2M10.5 13.3v5.4" />
    {/* Subtle corner gear accent */}
    <circle cx="18.2" cy="17.8" r="2.1" />
    <path d="M18.2 14.3v1.1M18.2 20.2v1.1M14.7 17.8h1.1M20.6 17.8h1.1M15.7 15.3l.8.8M19.9 19.5l.8.8M20.7 15.3l-.8.8M16.5 19.5l-.8.8" />
  </svg>
);

/** Chat Settings Icon — Distinct speech bubble with tuning sliders (never duplicates main gear) */
export const ChatSettingsIcon: React.FC<AccentIconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
    <line x1="8.5" y1="10" x2="15.5" y2="10" />
    <circle cx="11" cy="10" r="1.2" fill="currentColor" />
    <line x1="8.5" y1="14" x2="15.5" y2="14" />
    <circle cx="14" cy="14" r="1.2" fill="currentColor" />
  </svg>
);

export interface SymbolTooltipButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  symbolName: string;
  symbolId?: string;
  tooltipPosition?: 'top' | 'bottom';
}

/**
 * Symbol-only interactive control button that keeps the screen text-free
 * while showing the exact symbol name directly above it on double-tap, long-press, or hover.
 */
export const SymbolTooltipButton: React.FC<SymbolTooltipButtonProps> = ({
  symbolName,
  symbolId,
  tooltipPosition = 'top',
  onClick,
  onPointerDown,
  onPointerUp,
  onPointerLeave,
  children,
  className = '',
  ...rest
}) => {
  const [showTip, setShowTip] = useState(false);
  const lastTapRef = useRef<number>(0);
  const hideTimerRef = useRef<number | null>(null);
  const longPressTimerRef = useRef<number | null>(null);

  const flashTip = () => {
    setShowTip(true);
    if (hideTimerRef.current !== null) window.clearTimeout(hideTimerRef.current);
    hideTimerRef.current = window.setTimeout(() => setShowTip(false), 1800);
  };

  return (
    <div className="relative inline-flex items-center justify-center">
      {showTip && (
        <span
          role="tooltip"
          className={`pointer-events-none absolute left-1/2 -translate-x-1/2 z-[180] whitespace-nowrap rounded-lg bg-slate-950/95 border border-emerald-400/70 px-2 py-0.5 text-[10px] font-black text-emerald-100 shadow-lg ${
            tooltipPosition === 'top' ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
          }`}
        >
          {symbolName}
        </span>
      )}
      <button
        type="button"
        aria-label={symbolName}
        title={symbolName}
        data-symbol-id={symbolId}
        onPointerEnter={(e) => {
          if (e.pointerType === 'mouse') setShowTip(true);
        }}
        onPointerLeave={(e) => {
          setShowTip(false);
          if (longPressTimerRef.current !== null) {
            window.clearTimeout(longPressTimerRef.current);
            longPressTimerRef.current = null;
          }
          onPointerLeave?.(e);
        }}
        onPointerDown={(e) => {
          longPressTimerRef.current = window.setTimeout(() => {
            flashTip();
            longPressTimerRef.current = null;
          }, 420);
          onPointerDown?.(e);
        }}
        onPointerUp={(e) => {
          if (longPressTimerRef.current !== null) {
            window.clearTimeout(longPressTimerRef.current);
            longPressTimerRef.current = null;
          }
          onPointerUp?.(e);
        }}
        onClick={(e) => {
          const now = Date.now();
          if (now - lastTapRef.current < 380) {
            flashTip();
          }
          lastTapRef.current = now;
          onClick?.(e);
        }}
        className={className}
        {...rest}
      >
        {children}
      </button>
    </div>
  );
};
