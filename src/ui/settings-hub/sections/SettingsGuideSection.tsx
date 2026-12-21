import React from 'react';
import { BookOpen, HelpCircle, Info, RefreshCw, Sparkles } from 'lucide-react';
import { sound } from '../../../audio/ui-sfx/sound';
import { resetAllCoachMarks } from '../../../storage/prefs/onboardingHints';
import { SettingsAccordionSection } from './SettingsPrimitives';

interface SettingsGuideSectionProps {
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
  onOpenSymbolWalkthrough: () => void;
  onOpenLegalInfo: () => void;
  onOpenHelpFaq?: () => void;
  onToast: (msg: string) => void;
}

export const SettingsGuideSection: React.FC<SettingsGuideSectionProps> = ({
  isOpen,
  onToggle,
  onClose,
  onOpenSymbolWalkthrough,
  onOpenLegalInfo,
  onOpenHelpFaq,
  onToast,
}) => (
  <SettingsAccordionSection
    id="guide"
    title="ആപ്പ് ഗൈഡും സുതാര്യതയും"
    subtitle="ആപ്പ് ഗൈഡ് വീണ്ടും കാണാം, സ്വകാര്യത & നിബന്ധനകൾ"
    Icon={HelpCircle}
    isOpen={isOpen}
    onToggle={onToggle}
  >
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        onClick={() => {
          sound.playUnlock();
          resetAllCoachMarks();
          onToast('ആപ്പ് ഗൈഡ് വീണ്ടും പ്രവർത്തനസജ്ജമാക്കി!');
          onClose();
        }}
        className="min-h-[44px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black inline-flex items-center gap-2 cursor-pointer"
      >
        <RefreshCw className="w-4 h-4 shrink-0" />
        <span>ആപ്പ് ഗൈഡ് വീണ്ടും കാണുക</span>
      </button>

      <button
        type="button"
        onClick={() => {
          sound.playClick();
          onOpenSymbolWalkthrough();
        }}
        className="min-h-[44px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black inline-flex items-center gap-2 cursor-pointer"
      >
        <Sparkles className="w-4 h-4 shrink-0" />
        <span>സിംബൽ നെയിംസ് (Symbol Names)</span>
      </button>

      <button
        type="button"
        onClick={() => {
          sound.playClick();
          onClose();
          onOpenLegalInfo();
        }}
        className="min-h-[44px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-900 dark:text-slate-100 text-xs font-black inline-flex items-center gap-2 cursor-pointer"
      >
        <BookOpen className="w-4 h-4 shrink-0" />
        <span>സ്വകാര്യത &amp; നിബന്ധനകൾ</span>
      </button>

      {onOpenHelpFaq && (
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onClose();
            onOpenHelpFaq();
          }}
          className="min-h-[44px] px-4 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-black inline-flex items-center gap-2 cursor-pointer"
        >
          <HelpCircle className="w-4 h-4 shrink-0" />
          <span>❓ സഹായം &amp; FAQ</span>
        </button>
      )}
    </div>

    <div className="rounded-xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 p-3.5 flex items-start gap-2.5 text-xs font-semibold text-emerald-950 dark:text-emerald-100 leading-relaxed">
      <Info className="w-4 h-4 text-emerald-700 dark:text-emerald-300 shrink-0 mt-0.5" />
      <p>
        സുതാര്യതാ അറിയിപ്പ്: ഇതൊരു സൗജന്യ വൈജ്ഞാനിക പരിശീലന വേദിയാണ്. പഠിതാക്കൾക്ക് എപ്പോഴും പരിശീലനം ലഭിക്കുന്നതിനായി സജീവ അംഗങ്ങളോടൊപ്പം സ്മാർട്ട് പരിശീലന പങ്കാളികളും ഈ സംവിധാനത്തിൽ ഉൾപ്പെടുത്തിയിട്ടുണ്ട്.
      </p>
    </div>
  </SettingsAccordionSection>
);
