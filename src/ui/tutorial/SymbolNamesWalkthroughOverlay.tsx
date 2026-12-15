/**
 * Interactive "Symbol Names" (സിംബൽ നെയിംസ്) Step-by-Step HUD Spotlight Walkthrough
 *
 * Launched from Settings to teach players every symbol-only switch on screen
 * by dimming/blurring surroundings, spotlighting the exact matching symbol in DOM
 * when visible, and advancing step-by-step via "നെക്സ്റ്റ്" (Next).
 */
import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Camera,
  Eye,
  Footprints,
  Info,
  Map as MapIcon,
  Maximize2,
  Phone,
  RotateCcw,
  X,
  ZoomIn,
} from 'lucide-react';
import {
  ChatSettingsIcon,
  GlobalSettingsGearIcon,
  VehicleSettingsAccentIcon,
} from '../icons/SettingsAccentIcons';

interface SymbolStepSpec {
  id: string;
  symbolTitleMl: string;
  meaningMl: string;
  icon: React.ReactNode;
  accentBg: string;
}

const SYMBOL_NAME_STEPS: readonly SymbolStepSpec[] = [
  {
    id: 'settings',
    symbolTitleMl: 'സെറ്റിംഗ്സ് (Global Settings)',
    meaningMl: 'പ്രധാന ആപ്പ്, ഭാഷ, തീം, ശബ്ദം, ബാക്കപ്പ് സെറ്റിംഗ്സുകൾ തുറക്കാനുള്ള ഗിയർ സിംബൽ.',
    icon: <GlobalSettingsGearIcon className="w-7 h-7" />,
    accentBg: 'bg-emerald-500/20 border-emerald-400 text-emerald-300',
  },
  {
    id: 'vehicle_settings',
    symbolTitleMl: 'വാഹന സെറ്റിംഗ്സ് (Vehicle Settings)',
    meaningMl: 'സ്റ്റിയറിംഗ്, ഗിയർ, ആക്സിലറേഷൻ, HUD കൺട്രോളുകൾ ക്രമീകരിക്കാനുള്ള സിംബൽ.',
    icon: <VehicleSettingsAccentIcon className="w-7 h-7" />,
    accentBg: 'bg-teal-500/20 border-teal-400 text-teal-300',
  },
  {
    id: 'chat_settings',
    symbolTitleMl: 'ചാറ്റ് സെറ്റിംഗ്സ് (Chat Settings)',
    meaningMl: 'ചാറ്റ് തീം, വാൾപേപ്പർ, ടൈമർ എന്നിവ മാറ്റാനുള്ള പ്രത്യേകം ചാറ്റ് സ്ലൈഡർ സിംബൽ.',
    icon: <ChatSettingsIcon className="w-7 h-7" />,
    accentBg: 'bg-sky-500/20 border-sky-400 text-sky-300',
  },
  {
    id: 'info',
    symbolTitleMl: 'വിവരങ്ങൾ & ഓട്ടോ-ഡ്രൈവ് (i)',
    meaningMl: 'ഓട്ടോ-ഡ്രൈവ് നില, റൂട്ട് വിവരങ്ങൾ, അധിക ഓപ്ഷനുകൾ എന്നിവ കാണാനുള്ള (i) സ്വിച്ച്.',
    icon: <Info className="w-7 h-7" />,
    accentBg: 'bg-sky-500/20 border-sky-400 text-sky-300',
  },
  {
    id: 'camera',
    symbolTitleMl: 'ക്യാമറ വ്യൂ (Camera)',
    meaningMl: 'ചേസ്, ബോണറ്റ് (Hood), സിനിമാറ്റിക്, ക്യാബിൻ POV ആംഗിളുകൾ മാറാനുള്ള സ്വിച്ച്.',
    icon: <Camera className="w-7 h-7" />,
    accentBg: 'bg-teal-500/20 border-teal-400 text-teal-300',
  },
  {
    id: 'zoom',
    symbolTitleMl: 'ക്യാമറ സൂം (+ / -)',
    meaningMl: 'ക്യാമറ സ്വിച്ചിന് തൊട്ടടുത്തുള്ള + / - ബട്ടണുകൾ വഴി കാഴ്ച അടുപ്പിക്കാനും അകറ്റാനും കഴിയും.',
    icon: <ZoomIn className="w-7 h-7" />,
    accentBg: 'bg-amber-500/20 border-amber-400 text-amber-300',
  },
  {
    id: 'route_eye',
    symbolTitleMl: 'വഴി പ്രിവ്യൂ (Route Eye)',
    meaningMl: 'അടുത്ത ലക്ഷ്യത്തിലേക്കുള്ള വഴി മുകളിൽ നിന്ന് കാണാനുള്ള കണ്ണ് സിംബൽ.',
    icon: <Eye className="w-7 h-7" />,
    accentBg: 'bg-pink-500/20 border-pink-400 text-pink-300',
  },
  {
    id: 'map',
    symbolTitleMl: 'മാപ്പ് & 3D ഗ്ലോബ് (Map)',
    meaningMl: 'മിനി മാപ്പ് തൊട്ടാൽ വലിയ വേൾഡ് മാപ്പും 3D ഗ്ലോബും തുറന്ന് യാത്ര പിൻ ചെയ്യാം.',
    icon: <MapIcon className="w-7 h-7" />,
    accentBg: 'bg-blue-500/20 border-blue-400 text-blue-300',
  },
  {
    id: 'phone',
    symbolTitleMl: 'സ്മാർട്ട്ഫോൺ (Phone)',
    meaningMl: 'ട്രാൻസ്പോർട്ട്, ടാക്സി, മെട്രോ, ഹെലികോപ്റ്റർ, ക്യാമറ, കാലാവസ്ഥ എന്നിവയ്ക്കുള്ള ഫോൺ.',
    icon: <Phone className="w-7 h-7" />,
    accentBg: 'bg-violet-500/20 border-violet-400 text-violet-300',
  },
  {
    id: 'run_footprints',
    symbolTitleMl: 'ഓട്ടം (Footsteps)',
    meaningMl: 'നടക്കുമ്പോൾ ഈ കാൽപ്പാദം സിംബൽ അമർത്തിയാൽ ഉടൻ മുന്നോട്ട് വേഗത്തിൽ ഓടാൻ തുടങ്ങും.',
    icon: <Footprints className="w-7 h-7" />,
    accentBg: 'bg-amber-500/20 border-amber-400 text-amber-300',
  },
  {
    id: 'jump_arrow',
    symbolTitleMl: 'ചാടാം (Up Arrow)',
    meaningMl: 'പടികളും തടസ്സങ്ങളും ചാടിക്കടക്കാൻ മുകളിലേക്കുള്ള അമ്പടയാളം സിംബൽ തൊടുക.',
    icon: <ArrowUp className="w-7 h-7" />,
    accentBg: 'bg-emerald-500/20 border-emerald-400 text-emerald-300',
  },
  {
    id: 'replay',
    symbolTitleMl: 'റീപ്ലേ / റീസെറ്റ് (Replay)',
    meaningMl: 'നിലവിലെ മിഷൻ അല്ലെങ്കിൽ റൈഡ് ക്ലീനായി വീണ്ടും തുടങ്ങാനുള്ള സിംബൽ.',
    icon: <RotateCcw className="w-7 h-7" />,
    accentBg: 'bg-rose-500/20 border-rose-400 text-rose-300',
  },
  {
    id: 'fullscreen',
    symbolTitleMl: 'ഫുൾസ്ക്രീൻ (Fullscreen)',
    meaningMl: 'വലിയ പൂർണ്ണ സ്ക്രീൻ മോഡിലേക്ക് മാറാനും തിരികെ വരാനുമുള്ള സ്വിച്ച്.',
    icon: <Maximize2 className="w-7 h-7" />,
    accentBg: 'bg-indigo-500/20 border-indigo-400 text-indigo-300',
  },
];

export interface SymbolNamesWalkthroughOverlayProps {
  open: boolean;
  onClose: () => void;
}

export const SymbolNamesWalkthroughOverlay: React.FC<SymbolNamesWalkthroughOverlayProps> = ({
  open,
  onClose,
}) => {
  const [stepIdx, setStepIdx] = useState(0);
  const [spotRect, setSpotRect] = useState<DOMRect | null>(null);

  const step = SYMBOL_NAME_STEPS[stepIdx] ?? SYMBOL_NAME_STEPS[0];

  useEffect(() => {
    if (!open) {
      setSpotRect(null);
      return;
    }
    const updateSpot = () => {
      const el = document.querySelector(`[data-symbol-id="${step.id}"]`);
      if (el) {
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          setSpotRect(rect);
          return;
        }
      }
      setSpotRect(null);
    };
    updateSpot();
    window.addEventListener('resize', updateSpot);
    return () => window.removeEventListener('resize', updateSpot);
  }, [open, step.id]);

  if (!open) return null;

  const isFirst = stepIdx === 0;
  const isLast = stepIdx === SYMBOL_NAME_STEPS.length - 1;

  return (
    <div
      data-hud-block
      className="pointer-events-auto fixed inset-0 z-[210] bg-slate-950/78 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={() => {
        setStepIdx(0);
        onClose();
      }}
    >
      {/* Live Spotlight Ring over matching on-screen symbol button when present */}
      {spotRect && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed rounded-2xl border-2 border-amber-300 bg-white/10 shadow-[0_0_0_9999px_rgba(2,6,23,0.45),0_0_24px_rgba(52,211,153,0.75)] transition-all duration-200"
          style={{
            left: Math.max(4, spotRect.left - 6),
            top: Math.max(4, spotRect.top - 6),
            width: spotRect.width + 12,
            height: spotRect.height + 12,
          }}
        />
      )}

      <div
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 w-full max-w-sm rounded-2xl bg-slate-900 border-2 border-emerald-400 shadow-2xl overflow-hidden text-white"
      >
        <div className="px-4 py-3 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-2">
          <div>
            <div className="text-xs font-black text-emerald-300">സിംബൽ നെയിംസ് · Symbol Names</div>
            <div className="text-[10.5px] font-bold text-slate-400">
              {stepIdx + 1} / {SYMBOL_NAME_STEPS.length}
              {spotRect ? ' · സ്ക്രീനിൽ ഹൈലൈറ്റ് ചെയ്തിരിക്കുന്നു' : ''}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setStepIdx(0);
              onClose();
            }}
            aria-label="അടയ്ക്കുക"
            className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 flex flex-col items-center text-center space-y-4">
          <div
            className={`w-16 h-16 rounded-2xl border-2 flex items-center justify-center shadow-lg ${step.accentBg}`}
          >
            {step.icon}
          </div>

          <div className="space-y-1.5">
            <h4 className="text-base font-black text-white">{step.symbolTitleMl}</h4>
            <p className="text-xs font-semibold text-slate-300 leading-relaxed">{step.meaningMl}</p>
            <p className="text-[10.5px] font-bold text-emerald-300/90">
              ടിപ്പ്: ഏത് സിംബലിലും രണ്ട് തവണ തൊട്ടാൽ (Double-Tap) അതിന്റെ പേര് മുകളിൽ കാണാം.
            </p>
          </div>

          <div className="w-full flex items-center justify-between gap-2 pt-2">
            <button
              type="button"
              disabled={isFirst}
              onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
              className="min-h-[42px] px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-xs font-black inline-flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>പിന്നിലേക്ക്</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (isLast) {
                  setStepIdx(0);
                  onClose();
                } else {
                  setStepIdx((i) => Math.min(SYMBOL_NAME_STEPS.length - 1, i + 1));
                }
              }}
              className="flex-1 min-h-[42px] px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black inline-flex items-center justify-center gap-1.5 shadow-lg cursor-pointer"
            >
              <span>{isLast ? 'പൂർത്തിയായി ✓' : 'നെക്സ്റ്റ്'}</span>
              {!isLast && <ArrowRight className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
