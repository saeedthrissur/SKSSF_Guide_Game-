import React from 'react';
import { OFFICIAL_WING_LOGOS } from '../../../data/officialLogos';
import { StrategyMatrixEngine, type PuzzleGameProps } from '../shared/StrategyMatrixEngine';

/* ============================================================================
 * LESSON 53 GAME: TWALABA WING — DARS & ARABIC COLLEGE STRATEGY DESK
 * ========================================================================== */
export const TwalabaConferencePuzzleGame: React.FC<PuzzleGameProps> = (props) => (
  <StrategyMatrixEngine
    {...props}
    shellTitle="📜 ത്വലബ വിംഗ് — ദർസ് & അറബിക് കോളേജ് ഏകോപന പസിൽ"
    actionPrefix="l4_twalaba"
    completeActionId="l4_twalaba_complete"
    themeBg="bg-gradient-to-b from-emerald-950 via-teal-950 to-slate-950"
    borderCls="border-emerald-400/70"
    accentBadgeCls="bg-emerald-500/30 text-emerald-200"
    introFeedback="ഓരോ മതവിദ്യാർത്ഥി ആവശ്യവും വായിച്ച് ശരിയായ ത്വലബ വിംഗ് പദ്ധതിയിലേക്ക് വിന്യസിക്കൂ!"
    winHeading="ത്വലബ വിംഗ് ഏകോപന ദൗത്യം വിജയകരമായി പൂർത്തിയാക്കി!"
    failTitle="ത്വലബ ഏകോപനം തടസ്സപ്പെട്ടു!"
    choices={[
      {
        id: 'dars_unit',
        label: 'സ്ഥാപനതല ത്വലബ യൂണിറ്റ്',
        sub: 'പള്ളി ദർസ് & അറബിക് കോളേജ് കൂട്ടായ്മ',
        emoji: '🕌',
        logoSrc: OFFICIAL_WING_LOGOS.thwalaba.src,
        url: 'https://skssf.in/twalaba/',
      },
      {
        id: 'lang_oratory',
        label: 'ഭാഷാ–പ്രഭാഷണ പരിശീലന കളരി',
        sub: 'അറബി · ഇംഗ്ലീഷ് · ഉറുദു & രചനാ മികവ്',
        emoji: '🎙️',
      },
      {
        id: 'kerala_conf',
        label: 'കേരള ത്വലബ കോൺഫറൻസ്',
        sub: 'സംസ്ഥാനതല മുതഅല്ലിം സംഗമവും പ്രമേയവും',
        emoji: '🏛️',
      },
      {
        id: 'welfare_desk',
        label: 'മുതഅല്ലിം ക്ഷേമ & ഹെൽത്ത് ഡെസ്ക്',
        sub: 'ആരോഗ്യ–പഠന–കിതാബ് സഹായ പദ്ധതികൾ',
        emoji: '🤝',
      },
    ]}
    cases={[
      {
        id: 'tw1',
        tag: 'പള്ളി ദർസ് സംഘാടനം',
        emoji: '📚',
        brief:
          'പുതിയതായി തുടങ്ങിയ ഒരു പള്ളി ദർസിലെ 45 മുതഅല്ലിമുകളെ ആഴ്ചതോറുമുള്ള സാഹിത്യ സമാജവും സംഘടനാ ശിക്ഷണവുമായി ഏകോപിപ്പിക്കണം.',
        correctId: 'dars_unit',
        explanation:
          'പള്ളി ദർസുകളിലും അറബിക് കോളേജുകളിലും സ്ഥാപനതല ത്വലബ യൂണിറ്റ് രൂപീകരിച്ചാണ് മുതഅല്ലിമുകളെ ചിട്ടയായി വളർത്തുന്നത്.',
      },
      {
        id: 'tw2',
        tag: 'അന്താരാഷ്ട്ര പ്രബോധന തയ്യാറെടുപ്പ്',
        emoji: '🌍',
        brief:
          'അറബിക് കോളേജിൽ പഠിക്കുന്ന വിദ്യാർത്ഥികൾക്ക് ഫിഖ്ഹ് പഠനത്തോടൊപ്പം ഇംഗ്ലീഷിലും അറബിയിലും ഉറുദുവിലും പ്രഭാഷണവും ലേഖന രചനയും പരിശീലിപ്പിക്കണം.',
        correctId: 'lang_oratory',
        explanation:
          'ബഹുഭാഷാ പ്രാവീണ്യവും പ്രഭാഷണ-രചനാ മികവും വളർത്തുന്ന ഭാഷാ പരിശീലന കളരികളാണ് ത്വലബ വിംഗിന്റെ കരുത്ത്.',
      },
      {
        id: 'tw3',
        tag: 'സംസ്ഥാന നയരൂപീകരണം',
        emoji: '🧭',
        brief:
          'കേരളത്തിലെ ആയിരക്കണക്കിന് ദർസ്-അറബിക് കോളേജ് വിദ്യാർത്ഥികളെ ഒരു വേദിയിൽ അണിനിരത്തി വിദ്യാഭ്യാസ-ആദർശ നയരേഖ അവതരിപ്പിക്കണം.',
        correctId: 'kerala_conf',
        explanation:
          'കേരള ത്വലബ കോൺഫറൻസിലൂടെയാണ് മതവിദ്യാർത്ഥികളുടെ സംസ്ഥാനതല കൂട്ടായ്മയും ദിശാബോധവും രൂപപ്പെടുന്നത്.',
      },
      {
        id: 'tw4',
        tag: 'വിദ്യാർത്ഥി കരുതൽ',
        emoji: '💊',
        brief:
          'ദൂരദേശങ്ങളിൽ നിന്ന് ദർസിൽ താമസിച്ച് പഠിക്കുന്ന നിർദ്ധന മുതഅല്ലിമുകൾക്ക് കിതാബുകളും അടിയന്തര ചികിത്സാ പിന്തുണയും ഉറപ്പാക്കണം.',
        correctId: 'welfare_desk',
        explanation:
          'മുതഅല്ലിം ക്ഷേമ ഡെസ്ക് വഴി ആരോഗ്യ-കിതാബ്-വിദ്യാഭ്യാസ പിന്തുണ നൽകുന്നത് ത്വലബ വിംഗിന്റെ പ്രധാന ഉത്തരവാദിത്തമാണ്.',
      },
    ]}
  />
);

