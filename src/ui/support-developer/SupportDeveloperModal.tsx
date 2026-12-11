import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Copy, ExternalLink, QrCode, X } from 'lucide-react';
import QRCode from 'qrcode';
import { sound } from '../../audio/ui-sfx/sound';

const DEVELOPER_UPI_ID = 'saeed.anchangadi@okicici';
// Clean lowercase personal-VPA UPI URI without restrictive tn= parameters so camera QR scans succeed across all UPI apps
const STANDARD_UPI_URI = 'upi://pay?pa=saeed.anchangadi@okicici&pn=Muhammed%20Saeed&cu=INR';

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall back to execCommand inside restricted iframes
    }
  }
  if (typeof document !== 'undefined') {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.left = '-9999px';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    } catch {
      return false;
    }
  }
  return false;
}

export interface SupportDeveloperModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SupportDeveloperModal: React.FC<SupportDeveloperModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setCopied(false);
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    void QRCode.toDataURL(STANDARD_UPI_URI, {
      width: 220,
      margin: 2,
      color: { dark: '#064E3B', light: '#FFFFFF' },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  const handleCopyUpi = async () => {
    sound.unlockAudio();
    sound.playPop();
    const ok = await copyTextToClipboard(DEVELOPER_UPI_ID);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="support-developer-heading"
          className="fixed inset-0 z-[120] bg-slate-950/65 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto overscroll-contain"
        >
          <motion.div
            initial={{ scale: 0.94, y: 12, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.95, y: 8, opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-sm max-h-[88vh] overflow-y-auto overscroll-contain my-auto rounded-3xl border-2 border-amber-300 bg-white shadow-2xl p-5 space-y-4"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  aria-hidden="true"
                  className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-300 flex items-center justify-center text-lg shrink-0"
                >
                  🎁
                </span>
                <div className="min-w-0">
                  <h2
                    id="support-developer-heading"
                    className="text-base sm:text-lg font-black text-slate-900 leading-snug"
                  >
                    ഒരു ഹദിയ നൽകാം
                  </h2>
                  <p className="text-[11px] font-bold text-emerald-800">
                    Muhammed Saeed · SKSSF Guide Game
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  sound.unlockAudio();
                  sound.playClick();
                  onClose();
                }}
                aria-label="അടയ്ക്കുക"
                className="min-w-[40px] min-h-[40px] rounded-xl text-slate-500 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs sm:text-sm font-semibold text-slate-700 leading-relaxed">
              ഈ സൗജന്യ പഠന ഗെയിം ഇഷ്ടമായെങ്കിൽ ഇതിന്റെ നിർമ്മാതാവിനെ പ്രോത്സാഹിപ്പിക്കാൻ നിങ്ങളുടെ സ്നേഹോപഹാരം (ഹദിയ) നൽകാവുന്നതാണ്.
            </p>

            {/* Primary CTA: 1-Tap Copy UPI ID */}
            <div className="rounded-2xl border-2 border-emerald-300 bg-emerald-50/70 p-3.5 space-y-2.5">
              <div className="text-center">
                <span className="block text-[10px] font-extrabold uppercase tracking-wider text-emerald-800">
                  ഔദ്യോഗിക UPI ID
                </span>
                <code className="notranslate select-all text-sm sm:text-base font-black text-slate-950 break-all">
                  {DEVELOPER_UPI_ID}
                </code>
              </div>

              <button
                type="button"
                onClick={handleCopyUpi}
                className={`w-full min-h-[46px] px-4 py-2.5 rounded-xl font-black text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer shadow-xs ${
                  copied
                    ? 'bg-emerald-800 text-white ring-2 ring-emerald-400'
                    : 'bg-emerald-700 hover:bg-emerald-800 text-white'
                }`}
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 shrink-0" />
                    <span>UPI ID കോപ്പി ചെയ്തു! (GPay / PhonePe-യിൽ പേസ്റ്റ് ചെയ്യാം)</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 shrink-0" />
                    <span>1-Tap Copy UPI ID ({DEVELOPER_UPI_ID})</span>
                  </>
                )}
              </button>

              <p className="text-[11px] font-bold text-slate-700 leading-relaxed text-center">
                UPI ID കോപ്പി ചെയ്ത് Google Pay / PhonePe-യിൽ പേസ്റ്റ് ചെയ്ത് അയക്കാം, അല്ലെങ്കിൽ മറ്റൊരു ഫോണിൽ നിന്ന് ഈ QR നേരിട്ട് സ്കാൻ ചെയ്യാം.
              </p>
            </div>

            {/* Clean Camera-Scannable UPI QR Code (No restrictive tn= parameter) */}
            {qrDataUrl && (
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 flex flex-col items-center gap-2">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-black text-emerald-900">
                  <QrCode className="w-3.5 h-3.5" />
                  <span>നേരിട്ട് സ്കാൻ ചെയ്യാനുള്ള UPI QR</span>
                </div>
                <img
                  src={qrDataUrl}
                  alt="Muhammed Saeed UPI QR Code"
                  className="w-44 h-44 rounded-xl bg-white p-2 border-2 border-emerald-200 shadow-2xs"
                />
                <span className="text-[10px] font-bold text-slate-500">
                  Google Pay · PhonePe · Paytm · BHIM UPI
                </span>
              </div>
            )}

            {/* Secondary Standard UPI Deep-Link */}
            <a
              href={STANDARD_UPI_URI}
              target="_top"
              onClick={() => {
                sound.unlockAudio();
                sound.playClick();
              }}
              className="w-full min-h-[42px] py-2.5 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-extrabold text-xs inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
              <span>UPI ആപ്പ് നേരിട്ട് തുറക്കാൻ ശ്രമിക്കാം</span>
            </a>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
