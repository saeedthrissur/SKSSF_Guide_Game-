import React from 'react';
import { OFFICIAL_WING_LOGOS } from '../../../data/officialLogos';
import { StrategyMatrixEngine, type PuzzleGameProps } from '../shared/StrategyMatrixEngine';

/* ============================================================================
 * LESSON 55 GAME: MEEM — RURAL MEDICAL CAMP RESOURCE ALLOCATION PUZZLE
 * ========================================================================== */
export const MeemMedicalCampGame: React.FC<PuzzleGameProps> = (props) => (
  <StrategyMatrixEngine
    {...props}
    shellTitle="🩺 മീം (MEEM) — ഗ്രാമീണ മെഡിക്കൽ ക്യാമ്പ് ട്രയാജ് പസിൽ"
    actionPrefix="l4_meem"
    completeActionId="l4_meem_complete"
    themeBg="bg-gradient-to-b from-teal-950 via-emerald-950 to-slate-950"
    borderCls="border-teal-400/70"
    accentBadgeCls="bg-teal-500/30 text-teal-100"
    introFeedback="ഗ്രാമീണ മെഡിക്കൽ ക്യാമ്പിലെ ഓരോ അടിയന്തര ആവശ്യത്തിനും കൃത്യമായ MEEM യൂണിറ്റിനെ നിയോഗിക്കൂ!"
    winHeading="MEEM ഗ്രാമീണ മെഡിക്കൽ ക്യാമ്പ് & സാന്ത്വന ദൗത്യം വിജയിച്ചു!"
    failTitle="മെഡിക്കൽ ക്യാമ്പ് ഏകോപനം തടസ്സപ്പെട്ടു!"
    choices={[
      {
        id: 'specialty_camp',
        label: 'സ്പെഷ്യാലിറ്റി മെഡിക്കൽ ക്യാമ്പ്',
        sub: 'ഡോക്ടർമാരുടെ സൗജന്യ പരിശോധന & മരുന്ന്',
        emoji: '🩺',
        logoSrc: OFFICIAL_WING_LOGOS.meem.src,
        url: 'https://skssf.in/meem/',
      },
      {
        id: 'palliative_care',
        label: 'പാലിയേറ്റീവ് & ഹോം കെയർ ടീം',
        sub: 'കിടപ്പുരോഗികൾക്ക് വീട്ടിലെത്തി പരിചരണം',
        emoji: '🏠',
      },
      {
        id: 'ethics_circle',
        label: 'മെഡിക്കൽ എത്തിക്സ് & മീം സർക്കിൾ',
        sub: 'മെഡിക്കൽ വിദ്യാർത്ഥികളുടെ ധാർമ്മിക കൂട്ടായ്മ',
        emoji: '🎓',
      },
      {
        id: 'sahachari_link',
        label: 'സഹചാരി റിലീഫ് റഫറൽ ഡെസ്ക്',
        sub: 'ഡയാലിസിസ്–കാൻസർ തുടർചികിത്സാ സഹായം',
        emoji: '🤝',
        logoSrc: OFFICIAL_WING_LOGOS.sahachari.src,
        url: 'https://www.skssfsahachari.com/',
      },
    ]}
    cases={[
      {
        id: 'm1',
        tag: 'പിന്നാക്ക ഗ്രാമം',
        emoji: '🚑',
        brief:
          'ആശുപത്രി സൗകര്യം കുറഞ്ഞ മലയോര പ്രദേശത്തെ 200 പേർക്ക് പ്രമേഹം, രക്തസമ്മർദ്ദം, നേത്ര പരിശോധനയും സൗജന്യ മരുന്നും ഒരുക്കണം.',
        correctId: 'specialty_camp',
        explanation:
          'MEEM-ലെ ഡോക്ടർമാരും ആരോഗ്യപ്രവർത്തകരും ചേർന്ന് സംഘടിപ്പിക്കുന്ന സൗജന്യ സ്പെഷ്യാലിറ്റി മെഡിക്കൽ ക്യാമ്പാണ് ഇതിന് ഉത്തരം.',
      },
      {
        id: 'm2',
        tag: 'കിടപ്പുരോഗി പരിചരണം',
        emoji: '💙',
        brief:
          'ക്യാമ്പിലേക്ക് വരാൻ കഴിയാത്ത പ്രായമായ കിടപ്പുരോഗികൾക്ക് ആഴ്ചതോറും വീട്ടിലെത്തി മുറിവ് വെച്ചുകെട്ടാനും സാന്ത്വന പരിചരണത്തിനും ടീം വേണം.',
        correctId: 'palliative_care',
        explanation:
          'പാലിയേറ്റീവ് ഹോം കെയർ ടീം വഴിയാണ് കിടപ്പുരോഗികൾക്ക് വീട്ടിലെത്തി കരുതലേകുന്നത്.',
      },
      {
        id: 'm3',
        tag: 'മെഡിക്കൽ കോളേജ് ക്യാമ്പസ്',
        emoji: '📘',
        brief:
          'MBBS, നഴ്സിംഗ്, പാരാമെഡിക്കൽ വിദ്യാർത്ഥികൾക്ക് സേവനമനസ്സും മെഡിക്കൽ എത്തിക്സും വളർത്താൻ ക്യാമ്പസിൽ കൂട്ടായ്മ തുടങ്ങണം.',
        correctId: 'ethics_circle',
        explanation:
          'Medical Eminence for Ethical Movement (MEEM) സർക്കിളുകളിലൂടെയാണ് മെഡിക്കൽ വിദ്യാർത്ഥികളിൽ ധാർമ്മിക ബോധം വളർത്തുന്നത്.',
      },
      {
        id: 'm4',
        tag: 'ദീർഘകാല ചികിത്സാ സഹായം',
        emoji: '🏥',
        brief:
          'ക്യാമ്പിലെ പരിശോധനയിൽ നിർദ്ധനനായ ഒരു രോഗിക്ക് തുടർ ഡയാലിസിസും വീൽചെയറും അടിയന്തരമായി ആവശ്യമാണെന്ന് കണ്ടെത്തി.',
        correctId: 'sahachari_link',
        explanation:
          'സഹചാരി റിലീഫ് സെല്ലുമായി ചേർന്നാണ് MEEM ദീർഘകാല കാൻസർ-ഡയാലിസിസ് ചികിത്സാ സഹായങ്ങൾ ഉറപ്പാക്കുന്നത്.',
      },
    ]}
  />
);

