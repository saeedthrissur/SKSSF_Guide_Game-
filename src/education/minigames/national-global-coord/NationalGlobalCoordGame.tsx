import React from 'react';
import { OFFICIAL_WING_LOGOS } from '../../../data/officialLogos';
import { StrategyMatrixEngine, type PuzzleGameProps } from '../shared/StrategyMatrixEngine';

/* ============================================================================
 * LESSON 59 GAME: NATIONAL COMMITTEE, SIC & SPC — INDIA-TO-GULF COORDINATION
 * ========================================================================== */
export const NationalGlobalCoordGame: React.FC<PuzzleGameProps> = (props) => (
  <StrategyMatrixEngine
    {...props}
    shellTitle="🌍 നാഷണൽ കമ്മിറ്റി, SIC & പ്രവാസി സെൽ — ആഗോള ഏകോപന പസിൽ"
    actionPrefix="l4_national_global"
    completeActionId="l4_national_global_complete"
    themeBg="bg-gradient-to-b from-sky-950 via-slate-900 to-emerald-950"
    borderCls="border-sky-400/70"
    accentBadgeCls="bg-sky-500/30 text-sky-100"
    introFeedback="ഇന്ത്യയിലെ വിവിധ സംസ്ഥാനങ്ങൾ മുതൽ ഗൾഫും മക്ക–മദീനയും വരെയുള്ള അഭ്യർത്ഥനകൾ ശരിയായ ഘടകത്തിലേക്ക് നയിക്കൂ!"
    winHeading="ഇന്ത്യ മുതൽ ഗൾഫ് വരെയുള്ള ആഗോള ഏകോപന പസിൽ പൂർത്തിയാക്കി!"
    failTitle="ആഗോള ഏകോപനം തടസ്സപ്പെട്ടു!"
    choices={[
      {
        id: 'national_hostels',
        label: 'SKSSF നാഷണൽ കമ്മിറ്റി & ഹോസ്റ്റലുകൾ',
        sub: 'ഡൽഹി ഓഖ്‌ല വിഹാർ · ബംഗളൂരു ഹെബ്ബാൾ · ഉത്തരേന്ത്യ',
        emoji: '🇮🇳',
        url: 'https://www.facebook.com/skssfnational/',
      },
      {
        id: 'sic_global',
        label: 'സമസ്ത ഇസ്‌ലാമിക് സെന്റർ (SIC)',
        sub: 'വിദേശ രാജ്യങ്ങളിലെ സമസ്ത കേന്ദ്ര ഏകോപനം',
        emoji: '🌐',
        logoSrc: OFFICIAL_WING_LOGOS.sic.src,
        url: 'https://samastha.info/org-details/9',
      },
      {
        id: 'spc_pravasi',
        label: 'സമസ്ത പ്രവാസി സെൽ (SPC)',
        sub: 'പ്രവാസി പ്രവർത്തകരുടെ ക്ഷേമവും കൂട്ടായ്മയും',
        emoji: '✈️',
        logoSrc: OFFICIAL_WING_LOGOS.spc.src,
        url: 'https://samastha.info/org-details/8',
      },
      {
        id: 'hajj_viqaya',
        label: 'മക്ക–മദീന ഹജ്ജ് വിഖായ സേവനം',
        sub: 'ഹാജിമാർക്കുള്ള അന്താരാഷ്ട്ര വളണ്ടിയർ തണൽ',
        emoji: '🕋',
        logoSrc: OFFICIAL_WING_LOGOS.viqaya.src,
        url: 'https://viqaya.skssf.in/',
      },
    ]}
    cases={[
      {
        id: 'ng1',
        tag: 'കേന്ദ്ര സർവ്വകലാശാലാ വിദ്യാർത്ഥി',
        emoji: '🎓',
        brief:
          'കേരളത്തിൽ നിന്ന് ഡൽഹി ജാമിഅ മില്ലിയ്യയിലും ബംഗളൂരുവിലും ഉപരിപഠനത്തിന് എത്തിയ വിദ്യാർത്ഥിക്ക് സുരക്ഷിത ഹോസ്റ്റലും അഡ്മിഷൻ സഹായവും വേണം.',
        correctId: 'national_hostels',
        explanation:
          'SKSSF നാഷണൽ കമ്മിറ്റിയുടെ കീഴിൽ ഡൽഹി ഓഖ്‌ല വിഹാറിലും ബംഗളൂരു ഹെബ്ബാളിലും വിദ്യാർത്ഥി ഹോസ്റ്റലുകളും ഹെൽപ്പ് ഡെസ്കുകളും പ്രവർത്തിക്കുന്നു.',
      },
      {
        id: 'ng2',
        tag: 'ഗൾഫ് നാടുകളിലെ സംഘടനാ ഏകോപനം',
        emoji: '🕌',
        brief:
          'യു.എ.ഇ, സൗദി, ഖത്തർ, ഒമാൻ, കുവൈത്ത്, ബഹ്റൈൻ എന്നിവിടങ്ങളിലെ സമസ്ത ഘടകങ്ങളുടെയും മദ്രസകളുടെയും കേന്ദ്ര ഏകോപനം ആരാണ് നയിക്കുന്നത്?',
        correctId: 'sic_global',
        explanation:
          'സമസ്ത ഇസ്‌ലാമിക് സെന്റർ (SIC) ആണ് വിദേശ രാജ്യങ്ങളിലെ സമസ്ത പ്രവർത്തനങ്ങളുടെ കേന്ദ്ര ഏകോപന സമിതി.',
      },
      {
        id: 'ng3',
        tag: 'പ്രവാസി ക്ഷേമം',
        emoji: '🤝',
        brief:
          'വിദേശത്ത് ജോലി ചെയ്യുന്ന പ്രവർത്തകരുടെ ക്ഷേമ പദ്ധതികളും പ്രവാസി കുടുംബങ്ങളുടെ കൂട്ടായ്മയും ഏകോപിപ്പിക്കുന്ന സമസ്ത സെൽ ഏതാണ്?',
        correctId: 'spc_pravasi',
        explanation:
          'സമസ്ത പ്രവാസി സെൽ (SPC) ആണ് പ്രവാസികളുടെ ക്ഷേമത്തിനും കൂട്ടായ്മയ്ക്കുമായി പ്രവർത്തിക്കുന്ന പ്രത്യേക സെൽ.',
      },
      {
        id: 'ng4',
        tag: 'ഹജ്ജ് സീസൺ സേവനം',
        emoji: '⛑️',
        brief:
          'ഹജ്ജ് വേളയിൽ മക്കയിലും മദീനയിലും മിനായിലും വഴിതെറ്റിയതും പ്രായമായതുമായ ഹാജിമാരെ സഹായിക്കാൻ സജ്ജമായ വളണ്ടിയർ സേന ഏതാണ്?',
        correctId: 'hajj_viqaya',
        explanation:
          'മക്കയിലും മദീനയിലും ഹാജിമാർക്ക് തണലേകുന്ന അന്താരാഷ്ട്ര ഹജ്ജ് വിഖായ സേവനം പ്രവാസ ലോകത്തെ അഭിമാനമാണ്.',
      },
    ]}
  />
);

