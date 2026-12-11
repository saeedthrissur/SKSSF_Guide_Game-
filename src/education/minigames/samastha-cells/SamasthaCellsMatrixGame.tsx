import React from 'react';
import { OFFICIAL_WING_LOGOS } from '../../../data/officialLogos';
import { StrategyMatrixEngine, type PuzzleGameProps } from '../shared/StrategyMatrixEngine';

/* ============================================================================
 * LESSON 60 GAME: SAMASTHA SPECIAL CELLS & BODIES ROUTING MATRIX
 * ========================================================================== */
export const SamasthaCellsMatrixGame: React.FC<PuzzleGameProps> = (props) => (
  <StrategyMatrixEngine
    {...props}
    shellTitle="⚖️ സമസ്ത പ്രത്യേക സെല്ലുകളും സമിതികളും — ഡിഡക്ഷൻ മാട്രിക്സ്"
    actionPrefix="l4_samastha_cells"
    completeActionId="l4_samastha_cells_complete"
    themeBg="bg-gradient-to-b from-slate-950 via-emerald-950 to-slate-950"
    borderCls="border-emerald-400/70"
    accentBadgeCls="bg-emerald-500/30 text-emerald-100"
    timeLimitSec={65}
    introFeedback="ഓരോ മേഖലയിലെയും ആവശ്യത്തിന് കൃത്യമായ സമസ്ത പ്രത്യേക സെല്ലിനെയോ സമിതിയെയോ തിരഞ്ഞെടുക്കൂ!"
    winHeading="സമസ്തയുടെ എല്ലാ പ്രത്യേക സെല്ലുകളും സമിതികളും കൃത്യമായി തിരിച്ചറിഞ്ഞു!"
    failTitle="സെൽ മാട്രിക്സ് തടസ്സപ്പെട്ടു!"
    choices={[
      {
        id: 'skjq',
        label: 'SKJQ (ഖുത്വബാഅ്)',
        sub: 'ഇമാമുമാരുടെയും ഖത്തീബുമാരുടെയും കൂട്ടായ്മ',
        emoji: '🕌',
        logoSrc: OFFICIAL_WING_LOGOS.skjq.src,
        url: 'https://samastha.info/org-details/5',
      },
      {
        id: 'slc',
        label: 'SLC (സമസ്ത ലീഗൽ സെൽ)',
        sub: 'നിയമോപദേശവും നിയമസഹായവും',
        emoji: '⚖️',
        logoSrc: OFFICIAL_WING_LOGOS.slc.src,
        url: 'https://samastha.info/org-details/6#',
      },
      {
        id: 'sea',
        label: 'SEA (എംപ്ലോയീസ് അസോസിയേഷൻ)',
        sub: 'ഉദ്യോഗസ്ഥരുടെ ധാർമ്മിക കൂട്ടായ്മ',
        emoji: '💼',
        url: 'https://samastha.info/org-details/7',
      },
      {
        id: 'skjm',
        label: 'SKJM (മുദരിസീൻ)',
        sub: 'പള്ളി ദർസ് & അറബിക് കോളേജ് അധ്യാപകർ',
        emoji: '📖',
        url: 'https://samastha.info/org-details/3',
      },
      {
        id: 'skjmf',
        label: 'SKJMF (മുഫത്തിഷീൻ)',
        sub: 'മദ്രസാ ഇൻസ്പെക്ടർമാരുടെ സമിതി',
        emoji: '🔍',
        url: 'https://samastha.info/org-details/4',
      },
      {
        id: 'skmma',
        label: 'SKMMA (മദ്രസ മാനേജ്മെന്റ്)',
        sub: 'മദ്രസാ ഭരണസമിതി & അടിസ്ഥാന സൗകര്യം',
        emoji: '🏫',
        logoSrc: OFFICIAL_WING_LOGOS.skmma.src,
        url: 'https://samastha.info/org-details/14',
      },
    ]}
    cases={[
      {
        id: 'sc1',
        tag: 'ജുമുഅ ഖുതുബ & ഇമാം പരിശീലനം',
        emoji: '🎙️',
        brief:
          'പള്ളികളിലെ ഇമാമുമാർക്കും ഖത്തീബുമാർക്കും സമകാലിക വിഷയങ്ങളിൽ ആധികാരിക പ്രഭാഷണ പരിശീലനവും കൂട്ടായ്മയും വേണം.',
        correctId: 'skjq',
        explanation:
          'സമസ്ത കേരള ജംഇയ്യത്തുൽ ഖുത്വബാഅ് (SKJQ) ആണ് പള്ളികളിലെ ഇമാമുമാരുടെയും ഖത്തീബുമാരുടെയും കൂട്ടായ്മ.',
      },
      {
        id: 'sc2',
        tag: 'ഭരണഘടനാ-നിയമ സഹായം',
        emoji: '📜',
        brief:
          'മഹല്ല്-സ്ഥാപന രജിസ്ട്രേഷൻ, വഖഫ് സംരക്ഷണം, ന്യൂനപക്ഷ അവകാശങ്ങൾ എന്നിവയിൽ ആധികാരിക നിയമോപദേശം ആവശ്യമാണ്.',
        correctId: 'slc',
        explanation:
          'സമസ്ത ലീഗൽ സെൽ (SLC) ആണ് നിയമോപദേശവും നിയമസഹായവും നൽകുന്ന വിദഗ്ദ്ധ സമിതി.',
      },
      {
        id: 'sc3',
        tag: 'സർക്കാർ–പൊതുമേഖലാ ഉദ്യോഗസ്ഥർ',
        emoji: '🏢',
        brief:
          'സർക്കാർ, അർദ്ധസർക്കാർ ഉദ്യോഗസ്ഥരെ ഒരുമിപ്പിച്ച് ധാർമ്മിക സേവന വേദിയും വിദ്യാർത്ഥി കരിയർ മെന്ററിംഗും സംഘടിപ്പിക്കണം.',
        correctId: 'sea',
        explanation:
          'സമസ്ത എംപ്ലോയീസ് അസോസിയേഷൻ (SEA) ആണ് ഉദ്യോഗസ്ഥരുടെ ഔദ്യോഗിക കൂട്ടായ്മ.',
      },
      {
        id: 'sc4',
        tag: 'ദർസ് അധ്യാപക കൂട്ടായ്മ',
        emoji: '📚',
        brief:
          'പള്ളി ദർസുകളിലും അറബിക് കോളേജുകളിലും കിതാബ് ഓതിക്കൊടുക്കുന്ന മുദരിസുമാരുടെ അക്കാദമിക സമിതി ഏതാണ്?',
        correctId: 'skjm',
        explanation:
          'സമസ്ത കേരള ജംഇയ്യത്തുൽ മുദരിസീൻ (SKJM) ആണ് ദർസ്-അറബിക് കോളേജ് അധ്യാപകരുടെ സംഘടന.',
      },
      {
        id: 'sc5',
        tag: 'മദ്രസാ നിലവാര പരിശോധന',
        emoji: '📋',
        brief:
          'മദ്രസകളിലെ സിലബസ് നടത്തിപ്പും അക്കാദമിക നിലവാരവും പരീക്ഷാ കൃത്യതയും നേരിട്ട് പരിശോധിക്കുന്ന ഇൻസ്പെക്ടർമാരുടെ സംഘടന ഏതാണ്?',
        correctId: 'skjmf',
        explanation:
          'സമസ്ത കേരള ജംഇയ്യത്തുൽ മുഫത്തിഷീൻ (SKJMF) ആണ് മദ്രസാ ഇൻസ്പെക്ടർമാരുടെ ഔദ്യോഗിക സമിതി.',
      },
      {
        id: 'sc6',
        tag: 'മദ്രസാ ഭരണസമിതി ഏകോപനം',
        emoji: '🏗️',
        brief:
          'മദ്രസകളുടെ കെട്ടിടം, സ്മാർട്ട് ക്ലാസ് സൗകര്യങ്ങൾ, മാനേജ്മെന്റ് ഭരണസമിതികളുടെ ഏകോപനം എന്നിവ നയിക്കുന്ന സംഘടന ഏതാണ്?',
        correctId: 'skmma',
        explanation:
          'സമസ്ത കേരള മദ്രസ മാനേജ്മെന്റ് അസോസിയേഷൻ (SKMMA) ആണ് മദ്രസാ ഭരണസമിതികളെ ഏകോപിപ്പിക്കുന്നത്.',
      },
    ]}
  />
);

