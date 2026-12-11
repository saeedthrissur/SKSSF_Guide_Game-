import React from 'react';
import { Download, Scale } from 'lucide-react';
import { HiddenTreasureStar } from '../../ui/artwork/CurrencyIcons';
import { detectBrowserInstallEnvironment } from '../../utils/communityPeersEngine';
import { sound } from '../../audio/ui-sfx/sound';

export interface AppFooterProps {
  isInstalled: boolean;
  isInstallable: boolean;
  showSupportLink: boolean;
  footerIosHint: boolean;
  onOpenLegal: () => void;
  onInstallApp: () => Promise<unknown>;
  onToggleIosHint: () => void;
  onOpenSupport: () => void;
  onStarClaimed: (msg: string) => void;
}

export const AppFooter: React.FC<AppFooterProps> = ({
  isInstalled,
  isInstallable,
  showSupportLink,
  footerIosHint,
  onOpenLegal,
  onInstallApp,
  onToggleIosHint,
  onOpenSupport,
  onStarClaimed,
}) => {
  return (
    <footer className="border-t border-slate-200 bg-white pt-4 pb-24 sm:pb-24 px-4 sm:px-6 text-center text-xs text-slate-500 space-y-2">
      <p className="inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1.5">
        <span>SKSSF ഗൈഡ് ഗെയിം · “വിജ്ഞാനം, വിനയം, സേവനം”</span>
        <span aria-hidden="true">·</span>
        <button
          type="button"
          onClick={() => {
            sound.unlockAudio();
            sound.playClick();
            onOpenLegal();
          }}
          className="inline-flex items-center gap-1 text-emerald-800 hover:text-emerald-950 font-bold underline underline-offset-4 transition-colors cursor-pointer"
        >
          <Scale className="w-3.5 h-3.5" />
          <span>സ്വകാര്യത, നിബന്ധനകൾ &amp; കോപ്പിറൈറ്റ്</span>
        </button>
        {!isInstalled && (
          <>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={async () => {
                sound.unlockAudio();
                sound.playPop();
                if (isInstallable) {
                  await onInstallApp();
                } else {
                  onToggleIosHint();
                }
              }}
              className="inline-flex items-center gap-1 text-emerald-800 hover:text-emerald-950 font-extrabold underline underline-offset-4 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>ആപ്പ് ഇൻസ്റ്റാൾ</span>
            </button>
          </>
        )}
        {showSupportLink && (
          <>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => {
                sound.unlockAudio();
                sound.playClick();
                onOpenSupport();
              }}
              className="text-amber-800 hover:text-emerald-900 font-bold underline underline-offset-4 transition-colors cursor-pointer"
            >
              🎁 ഒരു ഹദിയ നൽകാം
            </button>
          </>
        )}
        <HiddenTreasureStar starId="star_footer_vault" onClaimed={onStarClaimed} />
      </p>
      {footerIosHint && !isInstallable && !isInstalled && (
        <p className="max-w-md mx-auto text-[11px] font-bold text-emerald-950 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 leading-relaxed">
          {detectBrowserInstallEnvironment() === 'ios_safari' ? (
            <>
              iPhone Safari-ൽ താഴെയുള്ള <strong>Share</strong> ബട്ടൺ അമർത്തി{' '}
              <strong>“Add to Home Screen”</strong> തിരഞ്ഞെടുത്താൽ ഓഫ്‌ലൈൻ ആപ്പായി ഇൻസ്റ്റാൾ ആകും.
            </>
          ) : (
            <>
              Chrome ബ്രൗസറിന്റെ മുകളിലെ <strong>മെനു (⋮)</strong> തുറന്ന്{' '}
              <strong>“ആപ്പ് ഇൻസ്റ്റാൾ ചെയ്യുക”</strong> തിരഞ്ഞെടുത്താൽ ഓഫ്‌ലൈൻ ആപ്പായി ഇൻസ്റ്റാൾ ആകും.
            </>
          )}
        </p>
      )}
    </footer>
  );
};
