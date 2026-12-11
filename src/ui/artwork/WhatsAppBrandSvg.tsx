import React from 'react';
import { Share2 } from 'lucide-react';

export interface WhatsAppBrandSvgProps {
  className?: string;
  /** 'badge' renders the official #25D366 circular brand icon; 'glyph' renders the crisp white phone glyph */
  variant?: 'badge' | 'glyph';
}

/**
 * Official WhatsApp Brand Icon (#25D366) — pure scalable SVG with crisp viewBox
 * and zero stroke clipping at any DPR.
 */
export const WhatsAppBrandSvg: React.FC<WhatsAppBrandSvgProps> = ({
  className = 'w-5 h-5',
  variant = 'badge',
}) => {
  if (variant === 'glyph') {
    return (
      <svg
        viewBox="0 0 32 32"
        className={className}
        fill="none"
        aria-hidden="true"
      >
        <path
          fill="currentColor"
          fillRule="evenodd"
          clipRule="evenodd"
          d="M16.01 4C9.39 4 4.01 9.36 4.01 15.96c0 2.31.66 4.56 1.91 6.51L4 28l5.71-1.88a11.96 11.96 0 0 0 6.3 1.79h.01c6.62 0 12-5.36 12-11.96C28.02 9.36 22.63 4 16.01 4Zm0 21.88h-.01a9.92 9.92 0 0 1-5.06-1.39l-.36-.22-3.39 1.11 1.13-3.3-.24-.38a9.89 9.89 0 0 1-1.52-5.29c0-5.47 4.46-9.92 9.95-9.92 2.66 0 5.15 1.03 7.03 2.91a9.87 9.87 0 0 1 2.91 7.02c0 5.47-4.46 9.92-9.94 9.92Zm5.46-7.43c-.3-.15-1.77-.87-2.04-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.95 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.49s1.07 2.89 1.22 3.09c.15.2 2.11 3.22 5.11 4.51.71.31 1.27.49 1.71.63.72.23 1.37.2 1.89.12.58-.09 1.77-.72 2.02-1.42.25-.7.25-1.29.17-1.42-.07-.12-.27-.2-.57-.35Z"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 32 32"
      className={className}
      fill="none"
      aria-hidden="true"
    >
      <circle cx="16" cy="16" r="15" fill="#25D366" />
      <path
        fill="#FFFFFF"
        fillRule="evenodd"
        clipRule="evenodd"
        d="M16.01 6.8C10.94 6.8 6.82 10.9 6.82 15.96c0 1.77.5 3.49 1.46 4.99L6.8 25.2l4.38-1.44a9.16 9.16 0 0 0 4.83 1.37h.01c5.07 0 9.19-4.1 9.19-9.16 0-5.06-4.12-9.17-9.2-9.17Zm0 16.77h-.01a7.6 7.6 0 0 1-3.88-1.06l-.28-.17-2.6.85.87-2.53-.18-.29a7.58 7.58 0 0 1-1.17-4.05c0-4.19 3.42-7.6 7.62-7.6 2.04 0 3.95.79 5.39 2.23a7.56 7.56 0 0 1 2.23 5.38c0 4.19-3.42 7.6-7.62 7.6Zm4.18-5.69c-.23-.12-1.36-.67-1.56-.75-.21-.08-.36-.12-.52.12-.15.23-.59.75-.73.9-.13.15-.27.17-.5.06-.23-.12-.97-.36-1.84-1.14-.68-.61-1.14-1.36-1.27-1.59-.13-.23-.01-.35.1-.47.1-.1.23-.27.34-.4.12-.13.15-.23.23-.38.08-.15.04-.29-.02-.4-.06-.12-.51-1.24-.71-1.7-.18-.45-.37-.39-.51-.39h-.44c-.15 0-.4.06-.61.29-.21.23-.8.78-.8 1.91 0 1.12.82 2.21.93 2.36.12.15 1.62 2.47 3.92 3.46.55.24.97.38 1.31.48.55.18 1.05.15 1.45.09.44-.07 1.36-.55 1.55-1.09.19-.53.19-.99.13-1.09-.06-.09-.21-.15-.44-.27Z"
      />
    </svg>
  );
};

export interface WhatsAppShareActionPairProps {
  whatsappHref: string;
  onNativeShare: () => void;
  onWhatsAppClick?: () => void;
  whatsappLabel?: string;
  shareLabel?: string;
  compact?: boolean;
  className?: string;
}

/**
 * Reusable official WhatsApp (#25D366) + Universal Share (<Share2 />) button pair.
 */
export const WhatsAppShareActionPair: React.FC<WhatsAppShareActionPairProps> = ({
  whatsappHref,
  onNativeShare,
  onWhatsAppClick,
  whatsappLabel = 'WhatsApp',
  shareLabel = 'പങ്കുവെക്കുക',
  compact = false,
  className = '',
}) => {
  const sizeCls = compact
    ? 'min-h-[38px] px-3 py-1.5 text-xs rounded-xl'
    : 'min-h-[44px] px-4 py-2 text-xs sm:text-sm rounded-xl';

  return (
    <div className={`inline-flex flex-wrap items-center gap-2 ${className}`}>
      <a
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        onClick={onWhatsAppClick}
        className={`${sizeCls} bg-[#25D366] hover:bg-[#1ebe5d] text-slate-950 font-black inline-flex items-center justify-center gap-1.5 shadow-2xs transition-colors active:scale-95 whitespace-nowrap shrink-0 cursor-pointer`}
      >
        <WhatsAppBrandSvg variant="glyph" className={compact ? 'w-4 h-4 shrink-0' : 'w-4.5 h-4.5 shrink-0'} />
        <span>{whatsappLabel}</span>
      </a>
      <button
        type="button"
        onClick={onNativeShare}
        className={`${sizeCls} bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors active:scale-95 whitespace-nowrap shrink-0 cursor-pointer`}
      >
        <Share2 className={compact ? 'w-3.5 h-3.5 shrink-0' : 'w-4 h-4 shrink-0'} />
        <span>{shareLabel}</span>
      </button>
    </div>
  );
};
