import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { BadgeCheck, CheckCircle2, ExternalLink, RotateCcw } from 'lucide-react';
import { OFFICIAL_WING_LOGOS } from '../../../data/officialLogos';
import { GameFullscreenShell } from '../../../components/GameFullscreenShell';
import { GameDefeatBurstOverlay, GameShatterLives } from '../../../components/GameLivesHud';
import { sound } from '../../../audio/ui-sfx/sound';
import { narrator } from '../../../audio/malayalam-narrator/narrator';
import type { PuzzleGameProps } from '../shared/StrategyMatrixEngine';

/* ============================================================================
 * LESSON 62 GAME: OFFICIAL SOCIAL MEDIA DETECTIVE (REAL VS FAKE HANDLE SPOTTER)
 * ========================================================================== */
interface SocialVerifyRound {
  id: string;
  platform: 'Instagram' | 'YouTube' | 'X (Twitter)' | 'Telegram & App' | 'Website & Facebook';
  orgName: string;
  realIndex: 0 | 1;
  cards: [
    { handle: string; urlDisplay: string; note: string },
    { handle: string; urlDisplay: string; note: string }
  ];
  verifiedUrl: string;
  explanation: string;
}

const SOCIAL_VERIFY_ROUNDS: SocialVerifyRound[] = [
  {
    id: 'sv1',
    platform: 'YouTube',
    orgName: 'SKJU & SKIMVB ഔദ്യോഗിക യൂട്യൂബ്',
    realIndex: 0,
    cards: [
      {
        handle: '@SamasthaOnline',
        urlDisplay: 'youtube.com/@SamasthaOnline',
        note: 'സമസ്ത ഓൺലൈൻ ഔദ്യോഗിക ചാനൽ',
      },
      {
        handle: '@SamasthaNewsUnofficial99',
        urlDisplay: 'youtube.com/@SamasthaNewsUnofficial99',
        note: 'വൈറൽ ക്ലിപ്പുകളും അഭ്യൂഹങ്ങളും',
      },
    ],
    verifiedUrl: 'https://www.youtube.com/@SamasthaOnline',
    explanation:
      'കൃത്യം! @SamasthaOnline ആണ് സമസ്തയുടെയും SKIMVB-യുടെയും ഔദ്യോഗിക യൂട്യൂബ് ചാനൽ (സെന്റിനറി ഇൻസ്റ്റാഗ്രാം: @samastha_centenary).',
  },
  {
    id: 'sv2',
    platform: 'Instagram',
    orgName: 'SKSSF കേരള സ്റ്റേറ്റ് ഇൻസ്റ്റാഗ്രാം',
    realIndex: 1,
    cards: [
      {
        handle: '@skssf_fanclub_viral',
        urlDisplay: 'instagram.com/skssf_fanclub_viral',
        note: 'സ്ഥിരീകരിക്കാത്ത ഫാൻ പേജ്',
      },
      {
        handle: '@skssfkeralastate',
        urlDisplay: 'instagram.com/skssfkeralastate/',
        note: 'SKSSF സംസ്ഥാന കമ്മിറ്റി ഔദ്യോഗിക പേജ്',
      },
    ],
    verifiedUrl: 'https://www.instagram.com/skssfkeralastate/',
    explanation:
      'ശരിയാണ്! @skssfkeralastate (Instagram), SKSSFStateCommittee (Facebook), @skssfstate (X), @SKSSFLIVE (YouTube) എന്നിവയാണ് ഔദ്യോഗിക അക്കൗണ്ടുകൾ.',
  },
  {
    id: 'sv3',
    platform: 'YouTube',
    orgName: 'SKSBV സംസ്ഥാന കമ്മിറ്റി യൂട്യൂബ് & ഇൻസ്റ്റാഗ്രാം',
    realIndex: 0,
    cards: [
      {
        handle: '@sksbvstate · @sksbvofficial',
        urlDisplay: 'youtube.com/@sksbvstate',
        note: 'sksbv.in · ഔദ്യോഗിക ബാലവേദി ചാനൽ',
      },
      {
        handle: '@balavedhi_cartoon_club',
        urlDisplay: 'youtube.com/@balavedhi_cartoon_club',
        note: 'അനൗദ്യോഗിക വീഡിയോ അക്കൗണ്ട്',
      },
    ],
    verifiedUrl: 'https://www.youtube.com/@sksbvstate',
    explanation:
      'മിടുക്ക്! sksbv.in, @sksbvofficial (Instagram & Facebook), @sksbvstate (YouTube) എന്നിവയാണ് SKSBV-യുടെ ഔദ്യോഗിക പ്ലാറ്റ്‌ഫോമുകൾ.',
  },
  {
    id: 'sv4',
    platform: 'Telegram & App',
    orgName: 'SKICR TV · SKSSF ഔദ്യോഗിക മീഡിയ ടീം',
    realIndex: 1,
    cards: [
      {
        handle: 'skicr-free-apk-download.xyz',
        urlDisplay: 'അനൗദ്യോഗിക തേർഡ്-പാർട്ടി APK സൈറ്റ്',
        note: 'സുരക്ഷിതമല്ലാത്ത തേർഡ്-പാർട്ടി ഫയൽ',
      },
      {
        handle: '@SKICRTV · skicr.skssf.in · t.me/skicrtvlive',
        urlDisplay: 'Google Play: com.kicr.skssf',
        note: 'ഔദ്യോഗിക സൈറ്റ്, YouTube, Telegram & Play Store ആപ്പ്',
      },
    ],
    verifiedUrl: 'https://skicr.skssf.in/',
    explanation:
      'കൃത്യം! ആപ്പുകൾ എപ്പോഴും ഔദ്യോഗിക Google Play Store-ൽ നിന്ന് മാത്രം ഇൻസ്റ്റാൾ ചെയ്യണം (skicr.skssf.in, @SKICRTV, t.me/skicrtvlive).',
  },
  {
    id: 'sv5',
    platform: 'Website & Facebook',
    orgName: 'SKSSF വിഖായ & സത്യധാര ഔദ്യോഗിക പോർട്ടലുകൾ',
    realIndex: 0,
    cards: [
      {
        handle: 'viqaya.skssf.in · sathyadhara.com',
        urlDisplay: '@SathyadharaDigital · fb/viqayakerala',
        note: 'skssf.in സബ്‌ഡൊമെയ്‌നും ഔദ്യോഗിക സൈറ്റും',
      },
      {
        handle: 'viqaya-donation-fastpay.net',
        urlDisplay: 'വ്യാജ പേയ്‌മെന്റ് ലിങ്ക്',
        note: 'വ്യക്തിഗത അക്കൗണ്ടിലേക്ക് പണം ചോദിക്കുന്ന വ്യാജ സൈറ്റ്',
      },
    ],
    verifiedUrl: 'https://viqaya.skssf.in/',
    explanation:
      'സൂപ്പർ ജാഗ്രത! viqaya.skssf.in, sathyadhara.com, @SathyadharaDigital, fb/viqayakerala, fb/sathyadhara.kerala എന്നിവയാണ് ഔദ്യോഗികം — വ്യാജ ഡൊമെയ്‌നുകളിൽ വഞ്ചിതരാകരുത്!',
  },
];

export const OfficialSocialDetectiveGame: React.FC<PuzzleGameProps> = ({
  onAwardXp,
  onComplete,
  isCompleted = false,
}) => {
  const [idx, setIdx] = useState(0);
  const [shields, setShields] = useState(3);
  const [won, setWon] = useState(isCompleted);
  const [failReason, setFailReason] = useState<string | null>(null);
  const [feedback, setFeedback] = useState(
    'ഡിജിറ്റൽ ഡിറ്റക്ടീവ്: താഴെ കാണുന്ന രണ്ട് പേജുകളിൽ യഥാർത്ഥ ഔദ്യോഗിക അക്കൗണ്ട് ഏതാണെന്ന് തിരിച്ചറിഞ്ഞ് വെരിഫൈ ചെയ്യൂ!'
  );
  const [isErr, setIsErr] = useState(false);
  const [lastVerified, setLastVerified] = useState<{ url: string; label: string } | null>(null);

  const failed = Boolean(failReason) && !won;
  const round = SOCIAL_VERIFY_ROUNDS[idx];

  const reset = () => {
    sound.playClick();
    setIdx(0);
    setShields(3);
    setWon(false);
    setFailReason(null);
    setIsErr(false);
    setLastVerified(null);
    setFeedback(
      'ഡിജിറ്റൽ ഡിറ്റക്ടീവ്: താഴെ കാണുന്ന രണ്ട് പേജുകളിൽ യഥാർത്ഥ ഔദ്യോഗിക അക്കൗണ്ട് ഏതാണെന്ന് തിരിച്ചറിഞ്ഞ് വെരിഫൈ ചെയ്യൂ!'
    );
  };

  const handlePickCard = (cardIdx: 0 | 1) => {
    sound.unlockAudio();
    if (won || failed || !round) return;

    if (cardIdx === round.realIndex) {
      sound.playSuccess(idx + 1);
      setIsErr(false);
      setFeedback(round.explanation);
      setLastVerified({ url: round.verifiedUrl, label: round.cards[cardIdx].handle });
      onAwardXp(15, `l4_social_verify_${round.id}`);
      narrator.speak(round.explanation, round.orgName);

      if (idx + 1 >= SOCIAL_VERIFY_ROUNDS.length) {
        setWon(true);
        sound.playHoist();
        onAwardXp(30, 'l4_social_verification_complete');
        onComplete?.();
      } else {
        setIdx((v) => v + 1);
      }
    } else {
      sound.playError();
      setIsErr(true);
      const next = Math.max(0, shields - 1);
      setShields(next);
      if (next <= 0) {
        setFailReason('3 തവണ വ്യാജ പേജിൽ ക്ലിക്ക് ചെയ്തു — ഔദ്യോഗിക ഡൊമെയ്‌നും ഹാൻഡിലും ശ്രദ്ധിച്ച് വീണ്ടും ശ്രമിക്കാം!');
      } else {
        setFeedback(`സൂക്ഷിക്കൂ! അത് അനൗദ്യോഗിക/വ്യാജ അക്കൗണ്ടാണ് — യഥാർത്ഥ ഡൊമെയ്‌നും ഹാൻഡിലും പരിശോധിക്കൂ (ബാക്കി അവസരം: ${next})`);
      }
    }
  };

  return (
    <GameFullscreenShell title="🔒 ഔദ്യോഗിക സോഷ്യൽ മീഡിയ & വ്യാജ പേജ് ഡിറ്റക്ടീവ്" isGameDone={won}>
      <div className="bg-white rounded-2xl border-2 border-emerald-200 p-3.5 sm:p-4 space-y-3 shadow-sm">
        <div className="relative rounded-2xl overflow-hidden border-2 border-emerald-400/70 bg-gradient-to-b from-slate-950 via-emerald-950 to-slate-950 text-white shadow-inner">
          <div className="bg-slate-950/90 px-3 py-2 flex items-center justify-between gap-2 border-b border-white/15">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-600 text-white text-[11px] font-black">
                <BadgeCheck className="w-3.5 h-3.5" /> VERIFY
              </span>
              <span className="px-2 py-0.5 rounded-lg bg-white/15 text-emerald-100 text-xs font-extrabold tabular-nums">
                {won ? SOCIAL_VERIFY_ROUNDS.length : idx + 1}/{SOCIAL_VERIFY_ROUNDS.length}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <GameShatterLives lives={shields} maxLives={3} compact />
              <button
                type="button"
                onClick={reset}
                aria-label="വീണ്ടും കളിക്കാം"
                className="w-7 h-7 rounded-lg bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="p-3.5 sm:p-4 space-y-3">
            {!won && round ? (
              <>
                <div className="rounded-xl bg-white/10 border border-white/20 px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-black text-amber-300">{round.platform}</p>
                    <p className="text-xs sm:text-sm font-extrabold text-white">{round.orgName}</p>
                  </div>
                  <span className="text-[11px] font-bold text-emerald-200 shrink-0">യഥാർത്ഥ പേജ് തിരഞ്ഞെടുക്കൂ</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {round.cards.map((card, cIdx) => (
                    <button
                      key={card.handle}
                      type="button"
                      disabled={failed}
                      onClick={() => handlePickCard(cIdx as 0 | 1)}
                      className="rounded-2xl bg-white text-slate-900 hover:bg-emerald-50 border-2 border-slate-200 hover:border-amber-400 p-3.5 text-left space-y-1.5 shadow-md transition-all cursor-pointer active:scale-[0.98]"
                    >
                      <p className="text-xs sm:text-sm font-black text-slate-950 break-all">{card.handle}</p>
                      <p className="text-[11px] font-bold text-emerald-800 break-all">{card.urlDisplay}</p>
                      <p className="text-[11px] font-semibold text-slate-600 leading-snug">{card.note}</p>
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <div className="rounded-2xl bg-emerald-900/80 border-2 border-amber-300 p-4 text-center space-y-3">
                <p className="text-sm sm:text-base font-extrabold text-amber-300 flex items-center justify-center gap-1.5">
                  <CheckCircle2 className="w-5 h-5" />
                  <span>എല്ലാ ഔദ്യോഗിക സോഷ്യൽ മീഡിയ അക്കൗണ്ടുകളും കൃത്യമായി വെരിഫൈ ചെയ്തു!</span>
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  {[
                    { label: '@SamasthaOnline', url: 'https://www.youtube.com/@SamasthaOnline' },
                    { label: '@skssfkeralastate', url: 'https://www.instagram.com/skssfkeralastate/' },
                    { label: '@SKSSFLIVE', url: 'https://www.youtube.com/@SKSSFLIVE' },
                    { label: '@sksbvstate', url: 'https://www.youtube.com/@sksbvstate' },
                    { label: '@SKICRTV', url: 'https://www.youtube.com/@SKICRTV' },
                  ].map((item) => (
                    <a
                      key={item.label}
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => sound.playClick()}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white text-emerald-950 hover:bg-amber-200 text-[11px] font-extrabold"
                    >
                      <ExternalLink className="w-3 h-3 text-emerald-700" />
                      <span>{item.label}</span>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>

          {failed && (
            <GameDefeatBurstOverlay
              title="വെരിഫിക്കേഷൻ പരാജയപ്പെട്ടു!"
              reason={failReason || 'വീണ്ടും ശ്രമിക്കാം!'}
              scoreText={`വെരിഫൈ ചെയ്തവ: ${idx}/${SOCIAL_VERIFY_ROUNDS.length}`}
              onRetry={reset}
            />
          )}
        </div>

        <div
          className={`rounded-xl px-3 py-2 text-xs font-extrabold border flex flex-wrap items-center justify-between gap-2 ${
            isErr ? 'bg-rose-50 border-rose-300 text-rose-900' : 'bg-emerald-50 border-emerald-200 text-emerald-950'
          }`}
        >
          <span className="flex-1 min-w-[200px] leading-relaxed">{feedback}</span>
          {lastVerified && (
            <a
              href={lastVerified.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => sound.playClick()}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-extrabold shrink-0"
            >
              <ExternalLink className="w-3 h-3" />
              <span>തുറക്കാം</span>
            </a>
          )}
        </div>
      </div>
    </GameFullscreenShell>
  );
};

