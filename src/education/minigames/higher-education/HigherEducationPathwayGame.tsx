import React from 'react';
import { OFFICIAL_WING_LOGOS } from '../../../data/officialLogos';
import { StrategyMatrixEngine, type PuzzleGameProps } from '../shared/StrategyMatrixEngine';

/* ============================================================================
 * LESSON 61 GAME: SAMASTHA HIGHER EDUCATION & CAREER PATHWAY LOGIC PUZZLE
 * ========================================================================== */
export const HigherEducationPathwayGame: React.FC<PuzzleGameProps> = (props) => (
  <StrategyMatrixEngine
    {...props}
    shellTitle="🎓 സമസ്ത ഉന്നത വിദ്യാഭ്യാസ ശൃംഖല — അഡ്മിഷൻ പാത്ത്‌വേ പസിൽ"
    actionPrefix="l4_higher_ed"
    completeActionId="l4_higher_ed_complete"
    themeBg="bg-gradient-to-b from-emerald-950 via-sky-950 to-slate-950"
    borderCls="border-amber-400/70"
    accentBadgeCls="bg-amber-500/30 text-amber-200"
    timeLimitSec={65}
    introFeedback="ഓരോ വിദ്യാർത്ഥിയുടെയും പ്രായവും പഠന ലക്ഷ്യവും വിശകലനം ചെയ്ത് ഏറ്റവും അനുയോജ്യമായ സമസ്ത വിദ്യാഭ്യാസ പാത നിർദ്ദേശിക്കൂ!"
    winHeading="6 വിദ്യാർത്ഥികൾക്കും കൃത്യമായ സമസ്ത വിദ്യാഭ്യാസ പാത നിർദ്ദേശിച്ചു!"
    failTitle="അഡ്മിഷൻ ഗൈഡൻസ് തടസ്സപ്പെട്ടു!"
    choices={[
      {
        id: 'albirr',
        label: 'അൽബിർ പ്രീ-സ്കൂൾ (Al-Birr)',
        sub: '3–5 വയസ്സ് · 350+ പ്രീ-പ്രൈമറി ശാഖകൾ',
        emoji: '🧸',
        logoSrc: OFFICIAL_WING_LOGOS.albirr_preschool.src,
        url: 'https://albirrschools.org/',
      },
      {
        id: 'asmi',
        label: 'ASMI ഇംഗ്ലീഷ് മീഡിയം സ്കൂൾ',
        sub: 'SKIMVB മേൽനോട്ടത്തിലുള്ള ധാർമ്മിക-ആധുനിക സ്കൂൾ',
        emoji: '🏫',
        logoSrc: OFFICIAL_WING_LOGOS.asmi.src,
        url: 'https://asmischools.in/app/appp/signin/about_us',
      },
      {
        id: 'elearning',
        label: 'സമസ്ത ഇ-ലേണിംഗ് (Global)',
        sub: '26+ രാജ്യങ്ങൾ · ക്ലാസ് 1–10 ഓൺലൈൻ മദ്രസ',
        emoji: '💻',
        logoSrc: OFFICIAL_WING_LOGOS.samastha_elearning.src,
        url: 'https://www.samasthaelearning.com/',
      },
      {
        id: 'snec',
        label: 'SNEC (ശരീഅഃ / ഷീ / ലൈഫ്)',
        sub: 'SNEET/SLET വഴി +2, ഡിഗ്രി, പി.ജി സമന്വയം',
        emoji: '🎓',
        logoSrc: OFFICIAL_WING_LOGOS.snec.src,
        url: 'https://www.snec.in/',
      },
      {
        id: 'cswc',
        label: 'CSWC വനിതാ കോളേജുകൾ',
        sub: 'ഫളീല (3 വർഷം) & ഫാദീല (2 വർഷം) · 114 കോളേജുകൾ',
        emoji: '🏛️',
        logoSrc: OFFICIAL_WING_LOGOS.cswc.src,
        url: 'https://cswc.in/',
      },
      {
        id: 'jamia',
        label: 'ജാമിഅ നൂരിയ്യ & ജാമിഅ ജലാലിയ്യ',
        sub: 'പട്ടിക്കാട് (ഫൈസി) & മുണ്ടക്കുളം ഉന്നത മതകലാലയങ്ങൾ',
        emoji: '🕌',
        url: 'https://www.jamianooriya.in/',
      },
    ]}
    cases={[
      {
        id: 'he1',
        tag: 'പ്രായം 4 · ഒമാൻ പ്രവാസി കുടുംബം',
        emoji: '🌱',
        brief:
          '4 വയസ്സുകാരന് കളിയിലൂടെ ഇസ്‌ലാമിക സംസ്കാരവും പ്രീ-പ്രൈമറി പഠനവും തുടങ്ങണം — കേരളം മുതൽ ഒമാൻ, സൗദി വരെ ശാഖകളുള്ള സംവിധാനം ഏത്?',
        correctId: 'albirr',
        explanation:
          '350-ലധികം ശാഖകളുള്ള അൽബിർ ഇസ്‌ലാമിക് പ്രീ-സ്കൂൾ (albirrschools.org) ആണ് പ്രീ-പ്രൈമറി പഠനത്തിന് ഏറ്റവും ഉചിതം.',
      },
      {
        id: 'he2',
        tag: 'ക്ലാസ് 5 · ഇംഗ്ലീഷ് മീഡിയം പഠനം',
        emoji: '📘',
        brief:
          'ആധുനിക ഇംഗ്ലീഷ് മീഡിയം സ്കൂൾ സിലബസിനൊപ്പം SKIMVB-യുടെ ധാർമ്മിക അന്തരീക്ഷവും മതബോധനവും ഒരുമിച്ച് വേണം.',
        correctId: 'asmi',
        explanation:
          'ASMI (Association of Samastha Minority Institutions) ഇംഗ്ലീഷ് മീഡിയം സ്കൂളുകളാണ് ഈ സമന്വയ സ്കൂൾ വിദ്യാഭ്യാസം നൽകുന്നത്.',
      },
      {
        id: 'he3',
        tag: 'ക്ലാസ് 7 · യൂറോപ്പിലെ വിദ്യാർത്ഥി',
        emoji: '🌍',
        brief:
          'സമീപത്ത് മദ്രസ ഇല്ലാത്ത വിദേശ രാജ്യത്ത് താമസിക്കുന്ന 7-ാം ക്ലാസ് വിദ്യാർത്ഥിക്ക് വീട്ടിലിരുന്ന് സമസ്ത സിലബസ് പഠിക്കണം.',
        correctId: 'elearning',
        explanation:
          '26+ രാജ്യങ്ങളിലെ കുട്ടികൾക്കായി ക്ലാസ് 1 മുതൽ 10 വരെ ഓൺലൈൻ മദ്രസ നൽകുന്ന സമസ്ത ഇ-ലേണിംഗ് (samasthaelearning.com)!',
      },
      {
        id: 'he4',
        tag: 'SSLC കഴിഞ്ഞ വിദ്യാർത്ഥി · സമന്വയ ഡിഗ്രി',
        emoji: '🧭',
        brief:
          'പത്താം ക്ലാസ് കഴിഞ്ഞു; +2, ഡിഗ്രി, പി.ജി എന്നിവയ്ക്കൊപ്പം ശരീഅഃ/ഷീ സമന്വയ പഠനം SNEET/SLET വഴി നേടണം.',
        correctId: 'snec',
        explanation:
          'സമസ്ത നാഷണൽ എജ്യുക്കേഷൻ കൗൺസിൽ (SNEC — snec.in) ആണ് ശരീഅഃ, ഷീ, ലൈഫ് സമന്വയ പ്രോഗ്രാമുകൾ നടത്തുന്നത്.',
      },
      {
        id: 'he5',
        tag: 'വനിതാ ഉന്നത മതപഠനം',
        emoji: '🌟',
        brief:
          'പെൺകുട്ടിക്ക് സുരക്ഷിത ഇസ്‌ലാമിക കോളേജിൽ 3 വർഷത്തെ ഫളീല ബിരുദവും തുടർന്ന് 2 വർഷത്തെ ഫാദീല പി.ജിയും പഠിക്കണം.',
        correctId: 'cswc',
        explanation:
          '93 ഡേ കോളേജുകളും 21 റെസിഡൻഷ്യൽ കോളേജുകളുമായി CSWC (cswc.in) ആണ് ഫളീല-ഫാദീല കോഴ്സുകൾ നൽകുന്നത്.',
      },
      {
        id: 'he6',
        tag: 'ഉന്നത ഫിഖ്ഹ്-തഫ്സീർ ബിരുദം',
        emoji: '📜',
        brief:
          'ദർസ് പഠനം പൂർത്തിയാക്കിയ വിദ്യാർത്ഥിക്ക് ‘മൗലവി ഫാളിൽ ഫൈസി’ അല്ലെങ്കിൽ ഉന്നത ഫിഖ്ഹ്-തഫ്സീർ ബിരുദം നേടണം.',
        correctId: 'jamia',
        explanation:
          '1963-ൽ തറക്കല്ലിട്ട പട്ടിക്കാട് ജാമിഅ നൂരിയ്യയും മുണ്ടക്കുളം ജാമിഅ ജലാലിയ്യയുമാണ് സമസ്തയുടെ പരമോന്നത മതകലാലയങ്ങൾ.',
      },
    ]}
  />
);

