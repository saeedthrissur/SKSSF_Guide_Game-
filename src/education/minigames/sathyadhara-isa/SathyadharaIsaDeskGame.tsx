import React from 'react';
import { OFFICIAL_WING_LOGOS } from '../../../data/officialLogos';
import { StrategyMatrixEngine, type PuzzleGameProps } from '../shared/StrategyMatrixEngine';

/* ============================================================================
 * LESSON 58 GAME: SATHYADHARA, FORWARD FOUNDATION & ISA EDITORIAL DESK
 * ========================================================================== */
export const SathyadharaIsaDeskGame: React.FC<PuzzleGameProps> = (props) => (
  <StrategyMatrixEngine
    {...props}
    shellTitle="📖 സത്യധാര, ഫോർവേഡ് ഫൗണ്ടേഷൻ & ഇസ — എഡിറ്റോറിയൽ പസിൽ"
    actionPrefix="l4_sathyadhara_isa"
    completeActionId="l4_sathyadhara_isa_complete"
    themeBg="bg-gradient-to-b from-amber-950 via-slate-900 to-emerald-950"
    borderCls="border-amber-400/70"
    accentBadgeCls="bg-amber-500/30 text-amber-200"
    introFeedback="ഓരോ പ്രസാധന-യുവജന പദ്ധതിയും അതിന്റെ ശരിയായ SKSSF വിഭാഗത്തിലേക്ക് നയിക്കൂ!"
    winHeading="സത്യധാര, ഫോർവേഡ് ഫൗണ്ടേഷൻ & ISA ഡെസ്ക് പൂർണ്ണ വിജയം!"
    failTitle="എഡിറ്റോറിയൽ ഡെസ്ക് തടസ്സപ്പെട്ടു!"
    choices={[
      {
        id: 'sathyadhara_print',
        label: 'സത്യധാര ദ്വൈവാരിക (1997)',
        sub: 'sathyadhara.com · SKSSF മുഖപത്രം',
        emoji: '📰',
        logoSrc: OFFICIAL_WING_LOGOS.sathyadhara.src,
        url: 'https://sathyadhara.com/',
      },
      {
        id: 'sathyadhara_digital',
        label: 'സത്യധാര ഡിജിറ്റൽ & ഗൾഫ് പതിപ്പ്',
        sub: '@SathyadharaDigital · പ്രവാസി വായനക്കാർ',
        emoji: '▶️',
        logoSrc: OFFICIAL_WING_LOGOS.sathyadhara.src,
        url: 'https://www.youtube.com/@SathyadharaDigital',
      },
      {
        id: 'isa_books',
        label: 'ഇസ്‌ലാമിക് സാഹിത്യ അക്കാദമി (ISA)',
        sub: 'ഇസ ബുക്ക് സ്റ്റാൾ · കോഴിക്കോട് ഇസ്‌ലാമിക് സെന്റർ',
        emoji: '📚',
        logoSrc: OFFICIAL_WING_LOGOS.isa.src,
        url: 'https://skssf.in/isa/',
      },
      {
        id: 'forward_foundation',
        label: 'ഫോർവേഡ് ഫൗണ്ടേഷൻ',
        sub: '@forwardfoundation_kerala · യുവജന ശാക്തീകരണം',
        emoji: '🚀',
        url: 'https://www.instagram.com/forwardfoundation_kerala/',
      },
    ]}
    cases={[
      {
        id: 'si1',
        tag: 'ശാഖാ വരിസംഖ്യാ കാമ്പയിൻ',
        emoji: '🗞️',
        brief:
          '1997 മുതൽ പുറത്തിറങ്ങുന്ന SKSSF-ന്റെ ഔദ്യോഗിക ദ്വൈവാരികയ്ക്ക് ഓരോ ശാഖയിൽ നിന്നും പുതിയ വരിക്കാരെ ചേർക്കാനും ആദർശ ലേഖനങ്ങൾ വായിക്കാനും ഏതാണ്?',
        correctId: 'sathyadhara_print',
        explanation:
          'സത്യധാര ദ്വൈവാരിക (sathyadhara.com) ആണ് 1997 മുതൽ SKSSF-ന്റെ ഔദ്യോഗിക മുഖപത്രമായി പുറത്തിറങ്ങുന്നത്.',
      },
      {
        id: 'si2',
        tag: 'ഡിജിറ്റൽ & പ്രവാസി വായന',
        emoji: '🌍',
        brief:
          'ഗൾഫ് നാടുകളിലെ വായനക്കാർക്ക് മാസികാ എഡിഷനും, യുവതലമുറയ്ക്ക് ആനുകാലിക വീഡിയോ വിശകലനങ്ങളും അഭിമുഖങ്ങളും എവിടെ കാണാം?',
        correctId: 'sathyadhara_digital',
        explanation:
          'ഗൾഫ് സത്യധാരയും @SathyadharaDigital യൂട്യൂബ് ചാനലും പ്രവാസികൾക്കും ഡിജിറ്റൽ വായനക്കാർക്കും വേണ്ടിയാണ്.',
      },
      {
        id: 'si3',
        tag: 'ആധികാരിക ഗ്രന്ഥ പ്രസാധനം',
        emoji: '🏛️',
        brief:
          'ചരിത്രം, ആദർശം, ബാലസാഹിത്യം എന്നീ മേഖലകളിൽ ആധികാരിക പുസ്തകങ്ങൾ വാങ്ങാൻ കോഴിക്കോട് ഇസ്‌ലാമിക് സെന്ററിലെ പ്രസാധനാലയം ഏതാണ്?',
        correctId: 'isa_books',
        explanation:
          'ഇസ്‌ലാമിക് സാഹിത്യ അക്കാദമിയും (ISA) കോഴിക്കോട് ഇസ്‌ലാമിക് സെന്ററിലെ ഇസ ബുക്ക് സ്റ്റാളുമാണ് SKSSF-ന്റെ പ്രസാധന കേന്ദ്രം.',
      },
      {
        id: 'si4',
        tag: 'യുവജന നൈപുണ്യ വികസനം',
        emoji: '💡',
        brief:
          'വിദ്യാർത്ഥികൾക്കും യുവാക്കൾക്കും സാമൂഹിക-സംരംഭക-നൈപുണ്യ ശാക്തീകരണ പദ്ധതികൾ ആവിഷ്കരിക്കുന്ന SKSSF ഫൗണ്ടേഷൻ ഏതാണ്?',
        correctId: 'forward_foundation',
        explanation:
          'ഫോർവേഡ് ഫൗണ്ടേഷൻ (@forwardfoundation_kerala) ആണ് യുവജന നൈപുണ്യ വികസനവും സാമൂഹിക ശാക്തീകരണ പ്രോജക്ടുകളും നയിക്കുന്നത്.',
      },
    ]}
  />
);

