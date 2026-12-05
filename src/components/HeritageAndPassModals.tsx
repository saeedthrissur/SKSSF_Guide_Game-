import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Calendar,
  CheckCircle2,
  Gamepad2,
  Gift,
  Lock,
  Sparkles,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import {
  ANTI_INFLATION_CAPS,
  HERITAGE_ALBUM_CARDS,
  HeritageCardDef,
  PASS_14_TIERS,
  SeasonalEventDef,
  getSeasonalCalendarSnapshot,
  useEcosystem,
} from '../utils/ecosystemStore';
import { PROTECTED_CANVAS_CLASS, protectedCanvasHandlers } from '../utils/canvasProtection';
import { Z_CLASS } from '../utils/zIndexScale';
import { sound } from '../utils/sound';
import { DiamondGemSvg, GoldCoinSvg, SilverCoinSvg } from './CurrencyIcons';

// ==================== 12-CARD HERITAGE ALBUM MODAL ====================

export const HeritageAlbumModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
}> = ({ isOpen, onClose }) => {
  const { state, markHubVisited } = useEcosystem();
  const [selectedCard, setSelectedCard] = useState<HeritageCardDef | null>(null);
  const [rewardBanner, setRewardBanner] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const visit = markHubVisited('album');
    if (visit.rewardText) setRewardBanner(visit.rewardText);
  }, [isOpen, markHubVisited]);

  if (!isOpen) return null;

  const unlockedSet = new Set(state.progression.collectedHeritageCards);

  return (
    <div
      className="fixed inset-0 z-[110] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto overscroll-contain"
      role="dialog"
      aria-modal="true"
      aria-label="പൈതൃക ആൽബം"
    >
      <div className="max-w-3xl w-full max-h-[88vh] overflow-y-auto overscroll-contain my-auto rounded-3xl border-2 border-amber-300 bg-white shadow-2xl overflow-hidden">
        <div className="bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-800 px-5 py-4 text-white border-b-4 border-amber-400 flex items-center justify-between gap-3 sticky top-0 z-10">
          <div>
            <p className="text-[11px] font-extrabold text-amber-300">
              ശേഖരിച്ചവ: {unlockedSet.size} / {HERITAGE_ALBUM_CARDS.length} · ഒളിഞ്ഞ നിധി നക്ഷത്രങ്ങൾ: {state.progression.foundHiddenStars.length}/3
            </p>
            <h2 className="text-base sm:text-lg font-black">📜 12-കാർഡ് പൈതൃക ആൽബം (Heritage Album)</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="അടയ്ക്കുക"
            className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          {rewardBanner && (
            <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-extrabold text-emerald-950">
              🎉 സന്ദർശന സമ്മാനം: {rewardBanner}
            </div>
          )}

          {/* 3 Spoiler-Free Mystery Secret Treasure Star Slots (revealed ONLY after discovery) */}
          <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-amber-950">
              <span className="font-black">✨ നിഗൂഢ നിധി ⭐ താരങ്ങൾ (ഓരോന്നിനും +2 💎)</span>
              <span className="px-2 py-0.5 rounded-lg bg-amber-200/80 text-amber-950 font-black">
                {state.progression.foundHiddenStars.length} / 3 കണ്ടെത്തി
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {(
                [
                  {
                    id: 'star_welcome_banner',
                    slotNo: 1,
                    revealedTitle: 'തുടക്കത്തിലെ ⭐ താരം',
                    revealedSpot: 'സ്വാഗത പേജിൽ നിന്ന് കണ്ടെത്തി',
                  },
                  {
                    id: 'star_map_vault',
                    slotNo: 2,
                    revealedTitle: 'ഭൂപടത്തിലെ ⭐ താരം',
                    revealedSpot: 'പാഠ ഭൂപടത്തിൽ നിന്ന് കണ്ടെത്തി',
                  },
                  {
                    id: 'star_footer_vault',
                    slotNo: 3,
                    revealedTitle: 'യാത്രാന്ത ⭐ താരം',
                    revealedSpot: 'ആപ്പിന്റെ താഴ്ഭാഗത്തുനിന്ന് കണ്ടെത്തി',
                  },
                ] as const
              ).map((slot) => {
                const found = state.progression.foundHiddenStars.includes(slot.id);
                return (
                  <div
                    key={slot.id}
                    className={`rounded-xl border p-2.5 text-left transition-all ${
                      found
                        ? 'border-sky-300 bg-white shadow-2xs'
                        : 'border-amber-200/90 bg-white/60 border-dashed'
                    }`}
                  >
                    {found ? (
                      <div className="space-y-0.5">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[11px] font-black text-emerald-900">
                            ✨ {slot.revealedTitle}
                          </span>
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-black text-sky-800">
                            <DiamondGemSvg className="w-3.5 h-3.5" /> +2
                          </span>
                        </div>
                        <p className="text-[10px] font-semibold text-slate-600">
                          {slot.revealedSpot}
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-0.5">
                        <p className="text-[11px] font-black text-slate-700 flex items-center gap-1">
                          <Lock className="w-3 h-3 text-amber-600 shrink-0" />
                          <span>നിഗൂഢ ⭐ താരം #{slot.slotNo} — ???</span>
                        </p>
                        <p className="text-[10px] font-semibold text-slate-500">
                          ആപ്പിനുള്ളിൽ എവിടെയോ ഒളിഞ്ഞിരിക്കുന്നു...
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {HERITAGE_ALBUM_CARDS.map((card) => {
              const unlocked = unlockedSet.has(card.id);
              const rarityStyle =
                card.rarity === 'diamond'
                  ? 'border-sky-300 bg-gradient-to-br from-sky-50 via-white to-emerald-50'
                  : card.rarity === 'gold'
                  ? 'border-amber-300 bg-gradient-to-br from-amber-50 via-white to-orange-50/40'
                  : 'border-slate-300 bg-gradient-to-br from-slate-50 via-white to-slate-100/60';
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setSelectedCard(card);
                  }}
                  className={`p-3 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                    unlocked ? rarityStyle : 'border-slate-200 bg-slate-100/80 opacity-75'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-1.5">
                    <span className="text-[10px] font-black px-1.5 py-0.5 rounded-md bg-emerald-900 text-amber-300">
                      #{card.number} · {card.year}
                    </span>
                    {unlocked ? (
                      card.rarity === 'diamond' ? (
                        <DiamondGemSvg className="w-4 h-4" />
                      ) : card.rarity === 'gold' ? (
                        <GoldCoinSvg className="w-4 h-4" />
                      ) : (
                        <SilverCoinSvg className="w-4 h-4" />
                      )
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-slate-400" />
                    )}
                  </div>
                  <p className="text-xs font-black text-slate-900 leading-snug">{card.titleMl}</p>
                  <p className="text-[10px] font-semibold text-slate-600 mt-1 line-clamp-2">
                    {unlocked ? card.quoteMl : `🔒 ${card.unlockRuleMl}`}
                  </p>
                </button>
              );
            })}
          </div>

          {selectedCard && (
            <div className="rounded-2xl border-2 border-emerald-300 bg-emerald-50/70 p-4 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-black text-emerald-950">
                  #{selectedCard.number} · {selectedCard.titleMl} ({selectedCard.year})
                </p>
                <button
                  type="button"
                  onClick={() => setSelectedCard(null)}
                  className="text-xs font-bold text-slate-600 cursor-pointer"
                >
                  അടയ്ക്കുക
                </button>
              </div>
              {unlockedSet.has(selectedCard.id) ? (
                <>
                  <p className="text-xs font-extrabold text-amber-900">“{selectedCard.quoteMl}”</p>
                  <p className="text-xs font-semibold text-slate-700 leading-relaxed">
                    {selectedCard.detailMl}
                  </p>
                </>
              ) : (
                <p className="text-xs font-bold text-slate-600">
                  🔒 ഈ പൈതൃക കാർഡ് തുറക്കാൻ: {selectedCard.unlockRuleMl}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ==================== 14-DAY KNOWLEDGE PASS MODAL ====================

export const KnowledgePass14Modal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  completedLessonsCount: number;
  streakDays: number;
}> = ({ isOpen, onClose, completedLessonsCount, streakDays }) => {
  const { state, markHubVisited, claimPassTier } = useEcosystem();
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const visit = markHubVisited('pass14');
    if (visit.rewardText) setNotice(`🎉 സന്ദർശന സമ്മാനം: ${visit.rewardText}`);
  }, [isOpen, markHubVisited]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[110] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto overscroll-contain"
      role="dialog"
      aria-modal="true"
      aria-label="14-ദിന വിജ്ഞാന യാത്ര"
    >
      <div className="max-w-2xl w-full max-h-[88vh] overflow-y-auto overscroll-contain my-auto rounded-3xl border-2 border-emerald-300 bg-white shadow-2xl overflow-hidden">
        <div className="bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-800 px-5 py-4 text-white border-b-4 border-amber-400 flex items-center justify-between gap-3 sticky top-0 z-10">
          <div>
            <p className="text-[11px] font-extrabold text-amber-300 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" />
              <span>10 പ്രോഗ്രസീവ് മൈൽസ്റ്റോൺ ടയറുകൾ · പാഠങ്ങൾ: {completedLessonsCount}/62 · സ്ട്രീക്ക്: {streakDays}</span>
            </p>
            <h2 className="text-base sm:text-lg font-black">🗓️ 14-ദിന വിജ്ഞാന യാത്ര (14-Day Knowledge Pass)</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="അടയ്ക്കുക"
            className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-3">
          {notice && (
            <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-extrabold text-emerald-950">
              {notice}
            </div>
          )}

          <div className="space-y-2">
            {PASS_14_TIERS.map((tier) => {
              const claimed = state.progression.claimedPassTiers.includes(tier.tier);
              const eligible = completedLessonsCount >= tier.requiredLessons;
              return (
                <div
                  key={tier.tier}
                  className={`rounded-2xl border-2 p-3 flex flex-wrap items-center justify-between gap-2.5 ${
                    claimed
                      ? 'border-emerald-200 bg-emerald-50/50'
                      : eligible
                      ? 'border-amber-400 bg-amber-50/70'
                      : 'border-slate-200 bg-slate-50'
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="text-xs sm:text-sm font-black text-slate-900">
                      ടയർ {tier.tier}: {tier.titleMl}{' '}
                      <span className="text-[11px] font-bold text-slate-500">({tier.requirementMl})</span>
                    </p>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-extrabold text-slate-700">
                      <span className="inline-flex items-center gap-1">
                        <SilverCoinSvg className="w-3.5 h-3.5" /> +{tier.rewardSilver}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <GoldCoinSvg className="w-3.5 h-3.5" /> +{tier.rewardGold}
                      </span>
                      {tier.rewardDiamond > 0 && (
                        <span className="inline-flex items-center gap-1 text-sky-900">
                          <DiamondGemSvg className="w-3.5 h-3.5" /> +{tier.rewardDiamond}
                        </span>
                      )}
                      {tier.cardId && (
                        <span className="text-emerald-800">📜 +പൈതൃക കാർഡ്</span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={claimed || !eligible}
                    onClick={() => {
                      sound.unlockAudio();
                      const res = claimPassTier(tier.tier, completedLessonsCount, streakDays);
                      if (res.ok) sound.playUnlock();
                      else sound.playError();
                      setNotice(res.message);
                    }}
                    className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-black shrink-0 ${
                      claimed
                        ? 'bg-emerald-100 text-emerald-800 cursor-default'
                        : eligible
                        ? 'bg-emerald-700 hover:bg-emerald-800 text-white cursor-pointer'
                        : 'bg-slate-200 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {claimed ? '✅ ക്ലെയിം ചെയ്തു' : eligible ? 'സമ്മാനം വാങ്ങാം' : '🔒 ലോക്ക്'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

// ==================== TWO-TIER LUCKY VAULT & DIPLOMATIC KNOWLEDGE PEARLS ====================

type LuckyVaultTier = 'standard' | 'royal';
type LuckyVaultPayMethod = 'ticket' | 'silver' | 'gold';

interface PackOutcome {
  orbTier: 'silver' | 'gold' | 'black_diamond' | 'pearl';
  titleMl: string;
  descMl: string;
  shortLabel: string;
  deltaSilver: number;
  deltaGold: number;
  deltaDiamond: number;
  deltaPearls: number;
  grantVipJump?: boolean;
  grantExtraHp?: boolean;
  cardId?: string;
  isDiplomaticComfort?: boolean;
}

const STANDARD_OUTCOMES_POOL: PackOutcome[] = [
  {
    orbTier: 'black_diamond',
    titleMl: '💎 വജ്ര സമ്മാനം! +1 വജ്രം',
    descMl: 'അപൂർവ്വ നേട്ടം! സാധാരണ ഭാഗ്യ ചക്രത്തിൽ നിന്ന് +1 വജ്രം സ്വന്തമാക്കി.',
    shortLabel: '+1 💎',
    deltaSilver: 0,
    deltaGold: 0,
    deltaDiamond: 1,
    deltaPearls: 0,
  },
  {
    orbTier: 'gold',
    titleMl: '🥇 സ്വർണ്ണ സമ്മാനം! +10 സ്വർണ്ണം & എക്സ്ട്രാ HP',
    descMl: 'മികച്ച പഠന ഉത്സാഹത്തിന് +10 സ്വർണ്ണ നാണയവും അധിക ജീവനും!',
    shortLabel: '+10 🥇',
    deltaSilver: 0,
    deltaGold: 10,
    deltaDiamond: 0,
    deltaPearls: 0,
    grantExtraHp: true,
  },
  {
    orbTier: 'gold',
    titleMl: '🥇 സ്വർണ്ണ ബോണസ്! +5 സ്വർണ്ണ നാണയം',
    descMl: 'Market-ൽ ഉപയോഗിക്കാൻ +5 സ്വർണ്ണ നാണയം!',
    shortLabel: '+5 🥇',
    deltaSilver: 0,
    deltaGold: 5,
    deltaDiamond: 0,
    deltaPearls: 0,
  },
  {
    orbTier: 'silver',
    titleMl: '🪙 വെള്ളി സമ്മാനം! +45 വെള്ളി നാണയം',
    descMl: 'തുടർന്നുള്ള പഠന യാത്രയ്ക്ക് +45 വെള്ളി നാണയം ലഭിച്ചു.',
    shortLabel: '+45 🪙',
    deltaSilver: 45,
    deltaGold: 0,
    deltaDiamond: 0,
    deltaPearls: 0,
  },
  {
    orbTier: 'pearl',
    titleMl: '🧩 വീണ്ടും ശ്രമിക്കാം — ഡിപ്ലോമാറ്റിക് ആശ്വാസം! +5 വെള്ളി & 1 വിജ്ഞാന മുത്ത്',
    descMl: 'ഒരു കറക്കലും വെറുതെയാകില്ല! +5 വെള്ളിയും 1 🧩 വിജ്ഞാന മുത്തും ലഭിച്ചു (5 മുത്തുകൾ = ടിക്കറ്റ് അല്ലെങ്കിൽ പ്രത്യേക കവർ).',
    shortLabel: '+5🪙 +1🧩',
    deltaSilver: 5,
    deltaGold: 0,
    deltaDiamond: 0,
    deltaPearls: 1,
    isDiplomaticComfort: true,
  },
];

const ROYAL_OUTCOMES_POOL: PackOutcome[] = [
  {
    orbTier: 'black_diamond',
    titleMl: '👑 രാജകീയ വജ്ര ബോണസ്! +2 വജ്രം + VIP ജമ്പ് പാസ്',
    descMl: 'അപൂർവ്വ രാജകീയ സമ്മാനം! +2 വജ്രങ്ങളും 1 VIP ജമ്പ് പാസും പൈതൃക കാർഡും ലഭിച്ചു!',
    shortLabel: '+2 💎',
    deltaSilver: 0,
    deltaGold: 0,
    deltaDiamond: 2,
    deltaPearls: 0,
    grantVipJump: true,
    cardId: 'hc_1989_skssf',
  },
  {
    orbTier: 'gold',
    titleMl: '🥇 രാജകീയ സ്വർണ്ണം! +25 സ്വർണ്ണ നാണയം & +1 ഹൃദയം',
    descMl: 'മികച്ച രാജകീയ സമ്മാനം! +25 സ്വർണ്ണ നാണയവും അധിക ഹൃദയവും!',
    shortLabel: '+25 🥇',
    deltaSilver: 0,
    deltaGold: 25,
    deltaDiamond: 0,
    deltaPearls: 0,
    grantExtraHp: true,
  },
  {
    orbTier: 'gold',
    titleMl: '✨ രാജകീയ കരുതൽ! +12 സ്വർണ്ണം & 1 വിജ്ഞാന മുത്ത്',
    descMl: '+12 സ്വർണ്ണ നാണയവും 1 🧩 വിജ്ഞാന മുത്തും നിങ്ങളുടെ Wallet-ൽ ചേർത്തു!',
    shortLabel: '+12🥇+1🧩',
    deltaSilver: 0,
    deltaGold: 12,
    deltaDiamond: 0,
    deltaPearls: 1,
  },
  {
    orbTier: 'silver',
    titleMl: '🪙 രാജകീയ വെള്ളി! +100 വെള്ളി & 1 വിജ്ഞാന മുത്ത്',
    descMl: '+100 വെള്ളി നാണയവും 1 🧩 വിജ്ഞാന മുത്തും സ്വന്തമാക്കി!',
    shortLabel: '+100🪙+1🧩',
    deltaSilver: 100,
    deltaGold: 0,
    deltaDiamond: 0,
    deltaPearls: 1,
  },
  {
    orbTier: 'pearl',
    titleMl: '🧩 വീണ്ടും ശ്രമിക്കാം — രാജകീയ ആശ്വാസം! +5 വെള്ളി & 2 വിജ്ഞാന മുത്തുകൾ',
    descMl: 'രാജകീയ കറക്കലിൽ Zero-Value Loss ഇല്ല! +5 വെള്ളിയും 2 🧩 വിജ്ഞാന മുത്തുകളും ലഭിച്ചു.',
    shortLabel: '+5🪙 +2🧩',
    deltaSilver: 5,
    deltaGold: 0,
    deltaDiamond: 0,
    deltaPearls: 2,
    isDiplomaticComfort: true,
  },
];

const STANDARD_WHEEL_SLICES: { outcomeIdx: number; label: string; fill: string; textFill: string }[] = [
  { outcomeIdx: 0, label: '+1 💎', fill: '#0284C7', textFill: '#FFFFFF' },
  { outcomeIdx: 4, label: '+5🪙+1🧩', fill: '#0F766E', textFill: '#FEF08A' },
  { outcomeIdx: 1, label: '+10 🥇', fill: '#F59E0B', textFill: '#0F172A' },
  { outcomeIdx: 3, label: '+45 🪙', fill: '#475569', textFill: '#FFFFFF' },
  { outcomeIdx: 2, label: '+5 🥇', fill: '#D97706', textFill: '#FFFFFF' },
  { outcomeIdx: 4, label: 'വീണ്ടും 🧩', fill: '#047857', textFill: '#FEF08A' },
  { outcomeIdx: 3, label: '+45 🪙', fill: '#64748B', textFill: '#FFFFFF' },
  { outcomeIdx: 2, label: '+5 🥇', fill: '#10B981', textFill: '#0F172A' },
];

const ROYAL_WHEEL_SLICES: { outcomeIdx: number; label: string; fill: string; textFill: string }[] = [
  { outcomeIdx: 0, label: '+2 💎', fill: '#0284C7', textFill: '#FFFFFF' },
  { outcomeIdx: 4, label: '+5🪙+2🧩', fill: '#0F766E', textFill: '#FEF08A' },
  { outcomeIdx: 1, label: '+25 🥇', fill: '#F59E0B', textFill: '#0F172A' },
  { outcomeIdx: 3, label: '+100 🪙', fill: '#334155', textFill: '#FFFFFF' },
  { outcomeIdx: 2, label: '+12🥇🧩', fill: '#B45309', textFill: '#FFFFFF' },
  { outcomeIdx: 4, label: 'വീണ്ടും 2🧩', fill: '#065F46', textFill: '#FEF08A' },
  { outcomeIdx: 1, label: '+25 🥇', fill: '#D97706', textFill: '#FFFFFF' },
  { outcomeIdx: 2, label: '+12🥇🧩', fill: '#059669', textFill: '#FFFFFF' },
];

function rollFairOutcomeIndex(tier: LuckyVaultTier): number {
  const r = Math.random();
  if (tier === 'royal') {
    if (r < 0.18) return 0; // +2 Diamond + VIP
    if (r < 0.42) return 1; // +25 Gold + HP
    if (r < 0.68) return 2; // +12 Gold + 1 Pearl
    if (r < 0.86) return 3; // +100 Silver + 1 Pearl
    return 4; // Diplomatic Comfort: +5 Silver + 2 Pearls
  }
  if (r < 0.08) return 0; // +1 Diamond
  if (r < 0.24) return 1; // +10 Gold + HP
  if (r < 0.48) return 2; // +5 Gold
  if (r < 0.72) return 3; // +45 Silver
  return 4; // Diplomatic Comfort: +5 Silver + 1 Pearl
}

function vibratePulse(ms: number | number[]) {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(ms);
    }
  } catch {
    // Ignore unsupported devices
  }
}

export const EveryThreeLessonsPackModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onGrantExtraHp: () => void;
}> = ({ isOpen, onClose, onGrantExtraHp }) => {
  const {
    state,
    transactCurrency,
    addKnowledgePearls,
    chargeLuckyVaultEntry,
    grantVipJumpPass,
    unlockHeritageCard,
    consumePendingPackReward,
  } = useEcosystem();

  const [tier, setTier] = useState<LuckyVaultTier>('standard');
  const [selectedCard, setSelectedCard] = useState<'spin' | 'scratch' | 'envelope' | null>(null);
  const [phase, setPhase] = useState<'gate' | 'ready' | 'interacting' | 'envelope_opening' | 'revealed'>(
    'gate'
  );
  const [preRolledIdx, setPreRolledIdx] = useState<number>(3);
  const [outcome, setOutcome] = useState<PackOutcome | null>(null);
  const [entryNotice, setEntryNotice] = useState<{ ok: boolean; text: string } | null>(null);

  // 1. Spin Wheel physics state
  const [wheelAngle, setWheelAngle] = useState(0);
  const wheelRafRef = useRef<number | null>(null);

  // 2. Scratch Card Canvas state
  const scratchCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const scratchingRef = useRef(false);
  const [scratchPct, setScratchPct] = useState(0);
  const lastScratchTickRef = useRef(0);

  // 3. Scissor-Cut Envelope state
  const cutTrackRef = useRef<HTMLDivElement | null>(null);
  const cuttingRef = useRef(false);
  const [cutProgress, setCutProgress] = useState(0);
  const lastCutTickRef = useRef(0);
  const openTimerRef = useRef<number | null>(null);

  // Synchronous anti-cheat locks
  const entryChargedRef = useRef(false);
  const rewardClaimedRef = useRef(false);

  const activePool = tier === 'royal' ? ROYAL_OUTCOMES_POOL : STANDARD_OUTCOMES_POOL;
  const activeSlices = tier === 'royal' ? ROYAL_WHEEL_SLICES : STANDARD_WHEEL_SLICES;

  const commitOutcomeReward = React.useCallback(
    (outcomeIdx: number, activeMode: 'spin' | 'scratch' | 'envelope', activeTier: LuckyVaultTier) => {
      if (!entryChargedRef.current || rewardClaimedRef.current) return;
      rewardClaimedRef.current = true;
      const pool = activeTier === 'royal' ? ROYAL_OUTCOMES_POOL : STANDARD_OUTCOMES_POOL;
      const picked = pool[outcomeIdx] ?? pool[pool.length - 1];
      setOutcome(picked);
      setPhase('revealed');
      sound.playRewardCelebration(picked.isDiplomaticComfort ? 'normal' : 'big');
      vibratePulse([25, 40, 65]);

      if (picked.deltaSilver > 0 || picked.deltaGold > 0 || picked.deltaDiamond > 0) {
        transactCurrency({
          action: `lucky_vault_${activeTier}_${activeMode}_${picked.orbTier}`,
          deltaSilver: picked.deltaSilver,
          deltaGold: picked.deltaGold,
          deltaDiamond: picked.deltaDiamond,
        });
      }
      if (picked.deltaPearls > 0) {
        addKnowledgePearls(picked.deltaPearls);
      }
      if (picked.grantVipJump) grantVipJumpPass();
      if (picked.grantExtraHp) onGrantExtraHp();
      if (picked.cardId) unlockHeritageCard(picked.cardId);
      consumePendingPackReward();
    },
    [
      transactCurrency,
      addKnowledgePearls,
      grantVipJumpPass,
      onGrantExtraHp,
      unlockHeritageCard,
      consumePendingPackReward,
    ]
  );

  // Reset modal cleanly on open
  useEffect(() => {
    if (!isOpen) return;
    if (wheelRafRef.current) cancelAnimationFrame(wheelRafRef.current);
    if (openTimerRef.current) window.clearTimeout(openTimerRef.current);
    entryChargedRef.current = false;
    rewardClaimedRef.current = false;
    const defaultTier: LuckyVaultTier =
      (state.progression.luckyTickets ?? 0) === 0 && (state.progression.royalTickets ?? 0) > 0
        ? 'royal'
        : 'standard';
    setTier(defaultTier);
    setSelectedCard(null);
    setPhase('gate');
    setOutcome(null);
    setEntryNotice(null);
    setPreRolledIdx(rollFairOutcomeIndex(defaultTier));
    setWheelAngle(0);
    setScratchPct(0);
    setCutProgress(0);
  }, [isOpen]);

  useEffect(() => {
    return () => {
      if (wheelRafRef.current) cancelAnimationFrame(wheelRafRef.current);
      if (openTimerRef.current) window.clearTimeout(openTimerRef.current);
    };
  }, []);

  // Paint metallic foil layer on Scratch Canvas whenever selectedCard === 'scratch' & ready
  useEffect(() => {
    if (!isOpen || selectedCard !== 'scratch' || phase === 'revealed' || phase === 'gate') return;
    const canvas = scratchCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.globalCompositeOperation = 'source-over';
    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    grad.addColorStop(0, tier === 'royal' ? '#FDE047' : '#CBD5E1');
    grad.addColorStop(0.35, '#FDE68A');
    grad.addColorStop(0.65, tier === 'royal' ? '#D97706' : '#94A3B8');
    grad.addColorStop(1, '#F59E0B');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1.5;
    for (let x = -canvas.height; x < canvas.width + canvas.height; x += 22) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + canvas.height, canvas.height);
      ctx.stroke();
    }
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✨ വിരൽ കൊണ്ട് ഇവിടെ ഉരയ്ക്കൂ ✨', canvas.width / 2, canvas.height / 2);
    setScratchPct(0);
  }, [isOpen, selectedCard, phase, tier]);

  if (!isOpen) return null;

  const luckyTickets = state.progression.luckyTickets ?? 0;
  const royalTickets = state.progression.royalTickets ?? 0;
  const knowledgePearls = state.progression.knowledgePearls ?? 0;

  const handlePayAndUnlockVault = (method: LuckyVaultPayMethod) => {
    if (entryChargedRef.current) return;
    sound.unlockAudio();
    const res = chargeLuckyVaultEntry(tier, method);
    if (!res.ok) {
      sound.playError();
      setEntryNotice({ ok: false, text: res.message });
      return;
    }
    entryChargedRef.current = true;
    rewardClaimedRef.current = false;
    sound.playUnlock();
    vibratePulse(18);
    const rolled = rollFairOutcomeIndex(tier);
    setPreRolledIdx(rolled);
    setEntryNotice({ ok: true, text: res.message });
    setSelectedCard('spin');
    setPhase('ready');
    setWheelAngle(0);
    setScratchPct(0);
    setCutProgress(0);
  };

  const handleResetForAnotherPlay = () => {
    sound.playClick();
    entryChargedRef.current = false;
    rewardClaimedRef.current = false;
    setSelectedCard(null);
    setOutcome(null);
    setEntryNotice(null);
    setPhase('gate');
    setWheelAngle(0);
    setScratchPct(0);
    setCutProgress(0);
  };

  // 1. Real Decelerating Physics Spin Wheel Handler
  const handleSpinWheel = () => {
    if (phase !== 'ready' || !entryChargedRef.current) return;
    sound.unlockAudio();
    sound.playPop();
    vibratePulse(18);
    setPhase('interacting');

    const matchingSliceIndices = activeSlices
      .map((s, i) => (s.outcomeIdx === preRolledIdx ? i : -1))
      .filter((i) => i >= 0);
    const targetSlice =
      matchingSliceIndices[Math.floor(Math.random() * matchingSliceIndices.length)] ?? 0;
    const sliceDeg = 360 / activeSlices.length;
    const desiredFinalMod = (360 - (targetSlice * sliceDeg + sliceDeg / 2) + 360) % 360;
    const extraSpins = 5 * 360;
    const startAngle = wheelAngle % 360;
    const totalDelta = extraSpins + ((desiredFinalMod - startAngle + 360) % 360);
    const durationMs = 3100;
    const startTime = performance.now();
    let lastTickSector = Math.floor(startAngle / sliceDeg);

    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3.2);
      const currentAngle = startAngle + totalDelta * eased;
      setWheelAngle(currentAngle);

      const sector = Math.floor(currentAngle / sliceDeg);
      if (sector !== lastTickSector) {
        lastTickSector = sector;
        sound.playClick();
        vibratePulse(6);
      }

      if (t < 1) {
        wheelRafRef.current = requestAnimationFrame(step);
      } else {
        wheelRafRef.current = null;
        commitOutcomeReward(preRolledIdx, 'spin', tier);
      }
    };

    wheelRafRef.current = requestAnimationFrame(step);
  };

  // 2. HTML5 Canvas Scratch-Off Pointer Handlers
  const scratchAtClientPoint = (clientX: number, clientY: number) => {
    const canvas = scratchCanvasRef.current;
    if (!canvas || phase === 'revealed' || !entryChargedRef.current) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.fill();

    const now = performance.now();
    if (now - lastScratchTickRef.current > 110) {
      lastScratchTickRef.current = now;
      sound.playClick();
      vibratePulse(5);
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let cleared = 0;
      let total = 0;
      for (let i = 3; i < data.length; i += 4 * 24) {
        total++;
        if (data[i] < 40) cleared++;
      }
      const pct = total > 0 ? Math.round((cleared / total) * 100) : 0;
      setScratchPct(pct);
      if (pct >= 55) {
        scratchingRef.current = false;
        commitOutcomeReward(preRolledIdx, 'scratch', tier);
      }
    }
  };

  // 3. Realistic Scissor-Cut Envelope Handlers
  const triggerEnvelopePopOpen = () => {
    if (phase === 'envelope_opening' || phase === 'revealed' || !entryChargedRef.current) return;
    cuttingRef.current = false;
    setCutProgress(100);
    setPhase('envelope_opening');
    sound.playUnlock();
    vibratePulse([20, 35, 55]);
    openTimerRef.current = window.setTimeout(() => {
      commitOutcomeReward(preRolledIdx, 'envelope', tier);
    }, 1050);
  };

  const updateScissorCutFromClientX = (clientX: number) => {
    const track = cutTrackRef.current;
    if (!track || phase === 'envelope_opening' || phase === 'revealed' || !entryChargedRef.current) return;
    const rect = track.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const pct = Math.round(ratio * 100);
    setCutProgress((prev) => Math.max(prev, pct));
    const stepBucket = Math.floor(pct / 11);
    if (stepBucket !== lastCutTickRef.current) {
      lastCutTickRef.current = stepBucket;
      sound.playClick();
      vibratePulse(9);
    }
    if (pct >= 80) {
      triggerEnvelopePopOpen();
    }
  };

  const previewOutcome = activePool[preRolledIdx] ?? activePool[activePool.length - 1];

  return (
    <div
      className={`fixed inset-0 ${Z_CLASS.MODAL_BACKDROP} bg-slate-950/82 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto overscroll-contain`}
      role="dialog"
      aria-modal="true"
      aria-label="ലക്കി വോൾട്ട് — രണ്ട്-തട്ട് ഭാഗ്യ കേന്ദ്രം"
    >
      <div className="max-w-lg w-full my-auto rounded-3xl border-2 border-amber-400 bg-gradient-to-b from-slate-900 via-emerald-950 to-slate-950 text-white p-4 sm:p-5 space-y-4 shadow-2xl text-center transition-all">
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-black text-amber-300 flex items-center gap-1.5 truncate">
            <Gift className="w-3.5 h-3.5 shrink-0" />
            <span>ലക്കി വോൾട്ട് · രണ്ട്-തട്ട് ഭാഗ്യ കേന്ദ്രം</span>
          </span>
          <button
            type="button"
            onClick={() => {
              consumePendingPackReward();
              onClose();
            }}
            aria-label="അടയ്ക്കുക"
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live Vault Wallet & Pearls Strip */}
        <div className="grid grid-cols-5 gap-1.5 rounded-2xl bg-white/10 border border-white/15 p-2 text-[10px] font-black tabular-nums">
          <div className="flex flex-col items-center">
            <span className="text-emerald-200">🎟️ ഭാഗ്യ</span>
            <span className="text-sm text-white">{luckyTickets}</span>
          </div>
          <div className="flex flex-col items-center border-x border-white/10">
            <span className="text-amber-300">🎫 രാജകീയ</span>
            <span className="text-sm text-amber-200">{royalTickets}</span>
          </div>
          <div className="flex flex-col items-center border-r border-white/10">
            <span className="text-sky-300">🧩 മുത്ത്</span>
            <span className="text-sm text-sky-200">{knowledgePearls}/5</span>
          </div>
          <div className="flex flex-col items-center border-r border-white/10">
            <span className="text-slate-300">🪙 വെള്ളി</span>
            <span className="text-sm text-white">{state.wallet.silver}</span>
          </div>
          <div className="flex flex-col items-center">
            <span className="text-amber-300">🥇 സ്വർണ്ണം</span>
            <span className="text-sm text-amber-200">{state.wallet.gold}</span>
          </div>
        </div>

        {/* STAGE 0: TICKET / COIN ENTRY GATE (NO FREE UNLIMITED SPINS) */}
        {phase === 'gate' ? (
          <div className="space-y-3.5 text-left">
            {/* 2-Tier Switcher */}
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-950/70 border border-emerald-700/60">
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setTier('standard');
                  setEntryNotice(null);
                }}
                className={`min-h-[42px] px-2.5 py-2 rounded-xl text-xs font-black transition-colors cursor-pointer ${
                  tier === 'standard'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-emerald-200 hover:bg-white/5'
                }`}
              >
                🎡 സാധാരണ ചക്രം
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setTier('royal');
                  setEntryNotice(null);
                }}
                className={`min-h-[42px] px-2.5 py-2 rounded-xl text-xs font-black transition-colors cursor-pointer ${
                  tier === 'royal'
                    ? 'bg-amber-400 text-slate-950 shadow-sm'
                    : 'text-amber-200 hover:bg-white/5'
                }`}
              >
                👑 രാജകീയ ചക്രം
              </button>
            </div>

            {/* Active Tier Info Card */}
            <div
              className={`rounded-2xl border p-3.5 space-y-2.5 ${
                tier === 'royal'
                  ? 'border-amber-400/70 bg-gradient-to-br from-amber-950/60 via-slate-900 to-emerald-950'
                  : 'border-emerald-400/50 bg-gradient-to-br from-emerald-900/50 via-slate-900 to-slate-950'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm sm:text-base font-black text-white">
                    {tier === 'royal' ? '👑 രാജകീയ ഭാഗ്യ ചക്രം' : '🎡 സാധാരണ ഭാഗ്യ ചക്രം'}
                  </h3>
                  <p className="text-[11px] font-semibold text-emerald-100/90 mt-0.5 leading-snug">
                    {tier === 'royal'
                      ? 'ഓരോ 10 പാഠങ്ങൾക്കും മൈൽസ്റ്റോണുകൾക്കും 🎫 രാജകീയ ടിക്കറ്റ് ലഭിക്കും. ഉയർന്ന സ്വർണ്ണ-വജ്ര സമ്മാനങ്ങൾ!'
                      : 'ഓരോ 3 പാഠങ്ങൾ പൂർത്തിയാക്കുമ്പോഴും 🎟️ ഭാഗ്യ ടിക്കറ്റ് ലഭിക്കും.'}
                  </p>
                </div>
              </div>

              <div className="rounded-xl bg-white/10 px-3 py-2 text-[11px] font-bold text-amber-200 leading-relaxed">
                🧩 <strong>ഡിപ്ലോമാറ്റിക് ഉറപ്പ്:</strong> ഒരു കറക്കലും നഷ്ടമാകില്ല! “വീണ്ടും ശ്രമിക്കാം” സ്ലോട്ടുകളിൽ{' '}
                {tier === 'royal'
                  ? '+5 വെള്ളിയും 2 🧩 വിജ്ഞാന മുത്തുകളും'
                  : '+5 വെള്ളിയും 1 🧩 വിജ്ഞാന മുത്തും'}{' '}
                ഉറപ്പായും ലഭിക്കും. 5 മുത്തുകൾ ശേഖരിച്ചാൽ Market-ൽ നിന്ന് 🎟️ ഭാഗ്യ ടിക്കറ്റോ പ്രത്യേക Profile കവറോ നേടാം!
              </div>

              {/* Payment Buttons (Strict Ticket or Coin Entry) */}
              {tier === 'standard' ? (
                <div className="space-y-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handlePayAndUnlockVault('ticket')}
                    className={`w-full min-h-[44px] px-4 py-2.5 rounded-xl text-xs sm:text-sm font-black flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                      luckyTickets > 0
                        ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-md'
                        : 'bg-white/10 text-slate-300 border border-white/15'
                    }`}
                  >
                    <span>🎟️ 1 ഭാഗ്യ ടിക്കറ്റ് ഉപയോഗിക്കാം</span>
                    <span className="tabular-nums">കൈവശം: {luckyTickets}</span>
                  </button>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handlePayAndUnlockVault('silver')}
                      className="min-h-[42px] px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 border border-emerald-500 text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <SilverCoinSvg className="w-4 h-4 shrink-0" />
                      <span>{ANTI_INFLATION_CAPS.STANDARD_WHEEL_SILVER} വെള്ളി</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePayAndUnlockVault('gold')}
                      className="min-h-[42px] px-3 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 border border-amber-400 text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <GoldCoinSvg className="w-4 h-4 shrink-0" />
                      <span>{ANTI_INFLATION_CAPS.STANDARD_WHEEL_GOLD} സ്വർണ്ണം (10:1)</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handlePayAndUnlockVault('ticket')}
                    className={`w-full min-h-[44px] px-4 py-2.5 rounded-xl text-xs sm:text-sm font-black flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                      royalTickets > 0
                        ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-md'
                        : 'bg-white/10 text-slate-300 border border-white/15'
                    }`}
                  >
                    <span>🎫 1 രാജകീയ ടിക്കറ്റ് ഉപയോഗിക്കാം</span>
                    <span className="tabular-nums">കൈവശം: {royalTickets}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handlePayAndUnlockVault('gold')}
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 text-xs sm:text-sm font-black flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <GoldCoinSvg className="w-4 h-4 shrink-0" />
                    <span>{ANTI_INFLATION_CAPS.ROYAL_WHEEL_GOLD} സ്വർണ്ണം നൽകി രാജകീയ ചക്രം തുറക്കാം</span>
                  </button>
                </div>
              )}

              {entryNotice && (
                <p
                  className={`text-xs font-black px-3 py-2 rounded-xl ${
                    entryNotice.ok
                      ? 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-200'
                      : 'bg-rose-500/25 border border-rose-400/50 text-rose-200'
                  }`}
                >
                  {entryNotice.text}
                </p>
              )}
            </div>
          </div>
        ) : phase === 'revealed' && outcome ? (
          <motion.div
            initial={{ scale: 0.78, y: 24, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 260, damping: 18 }}
            className="py-2 space-y-3"
          >
            <div className="w-24 h-24 mx-auto rounded-full border-4 border-amber-300 bg-gradient-to-br from-emerald-600 via-teal-700 to-slate-900 flex items-center justify-center shadow-[0_0_32px_rgba(251,191,36,0.55)]">
              {outcome.orbTier === 'black_diamond' ? (
                <DiamondGemSvg className="w-12 h-12" />
              ) : outcome.orbTier === 'gold' ? (
                <GoldCoinSvg className="w-12 h-12" />
              ) : outcome.orbTier === 'pearl' ? (
                <span className="text-4xl" aria-hidden="true">🧩</span>
              ) : (
                <SilverCoinSvg className="w-12 h-12" />
              )}
            </div>
            <div className="rounded-2xl bg-white/10 border border-amber-300/40 p-3.5 space-y-1.5">
              <p className="text-sm font-black text-amber-300">{outcome.titleMl}</p>
              <p className="text-xs text-emerald-100 leading-relaxed">{outcome.descMl}</p>
              <p className="text-[11px] font-black text-sky-300 pt-1">
                🧩 നിങ്ങളുടെ വിജ്ഞാന മുത്തുകൾ: {knowledgePearls}/5{' '}
                {knowledgePearls >= ANTI_INFLATION_CAPS.PEARLS_FOR_REDEMPTION
                  ? '— Market-ൽ വിനിമയം ചെയ്യാം!'
                  : ''}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleResetForAnotherPlay}
                className="min-h-[44px] px-3 py-2.5 rounded-2xl bg-white/15 hover:bg-white/25 text-white font-black text-xs sm:text-sm cursor-pointer"
              >
                വീണ്ടും കളിക്കാം
              </button>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-3 py-2.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs sm:text-sm cursor-pointer"
              >
                സ്വീകരിച്ച് തുടരാം →
              </button>
            </div>
          </motion.div>
        ) : (
          <div className="space-y-3">
            {/* Mode Switcher while Ready (Entry Already Paid Once) */}
            {phase === 'ready' && (
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-white/10">
                {(
                  [
                    { id: 'spin' as const, label: '🎡 സ്പിൻ വീൽ' },
                    { id: 'scratch' as const, label: '🪙 സ്ക്രാച്ച്' },
                    { id: 'envelope' as const, label: '✂️ കവർ' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setSelectedCard(m.id);
                    }}
                    className={`min-h-[34px] rounded-lg text-[11px] font-black cursor-pointer transition-colors ${
                      selectedCard === m.id
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-emerald-100 hover:bg-white/10'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            )}

            {selectedCard === 'spin' ? (
              <div className="py-1 flex flex-col items-center space-y-3">
                <div className="relative w-56 h-56 flex items-center justify-center">
                  <div
                    aria-hidden="true"
                    className="absolute -top-2 left-1/2 -translate-x-1/2 z-20 w-0 h-0 border-l-[12px] border-r-[12px] border-t-[22px] border-l-transparent border-r-transparent border-t-amber-300 drop-shadow-md"
                  />
                  <svg
                    viewBox="0 0 220 220"
                    className="w-52 h-52 drop-shadow-2xl cursor-pointer select-none"
                    style={{ transform: `rotate(${wheelAngle}deg)` }}
                    onClick={handleSpinWheel}
                  >
                    <circle cx="110" cy="110" r="106" fill="#0F172A" stroke="#FBBF24" strokeWidth="6" />
                    {activeSlices.map((slice, idx) => {
                      const startDeg = idx * 45 - 90;
                      const endDeg = startDeg + 45;
                      const startRad = (startDeg * Math.PI) / 180;
                      const endRad = (endDeg * Math.PI) / 180;
                      const r = 100;
                      const x1 = 110 + r * Math.cos(startRad);
                      const y1 = 110 + r * Math.sin(startRad);
                      const x2 = 110 + r * Math.cos(endRad);
                      const y2 = 110 + r * Math.sin(endRad);
                      const midRad = ((startDeg + 22.5) * Math.PI) / 180;
                      const tx = 110 + 66 * Math.cos(midRad);
                      const ty = 110 + 66 * Math.sin(midRad);
                      const textRot = startDeg + 22.5 + 90;
                      return (
                        <g key={idx}>
                          <path
                            d={`M110,110 L${x1},${y1} A${r},${r} 0 0,1 ${x2},${y2} Z`}
                            fill={slice.fill}
                            stroke="#FFFFFF"
                            strokeWidth="1.5"
                          />
                          <text
                            x={tx}
                            y={ty}
                            fill={slice.textFill}
                            fontSize="9.5"
                            fontWeight="900"
                            textAnchor="middle"
                            dominantBaseline="middle"
                            transform={`rotate(${textRot}, ${tx}, ${ty})`}
                          >
                            {slice.label}
                          </text>
                        </g>
                      );
                    })}
                    <circle cx="110" cy="110" r="24" fill="#FDE047" stroke="#064E3B" strokeWidth="4" />
                    <text
                      x="110"
                      y="111"
                      fill="#064E3B"
                      fontSize="9.5"
                      fontWeight="900"
                      textAnchor="middle"
                      dominantBaseline="middle"
                    >
                      കറക്കൂ
                    </text>
                  </svg>
                </div>
                <button
                  type="button"
                  disabled={phase === 'interacting'}
                  onClick={handleSpinWheel}
                  className="w-full min-h-[44px] py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-black text-sm cursor-pointer"
                >
                  {phase === 'interacting'
                    ? '🎡 ചക്രം കറങ്ങുന്നു...'
                    : tier === 'royal'
                    ? '👑 രാജകീയ ചക്രം കറക്കാം!'
                    : '🎡 ഭാഗ്യ ചക്രം കറക്കാം!'}
                </button>
              </div>
            ) : selectedCard === 'scratch' ? (
              <div className="py-1 flex flex-col items-center space-y-3">
                <div className="relative w-[276px] h-[156px] rounded-2xl overflow-hidden border-2 border-amber-300 shadow-xl select-none touch-none">
                  <div className="absolute inset-0 bg-gradient-to-br from-emerald-800 via-teal-900 to-slate-900 flex flex-col items-center justify-center p-3 gap-1">
                    {previewOutcome.orbTier === 'black_diamond' ? (
                      <DiamondGemSvg className="w-11 h-11" />
                    ) : previewOutcome.orbTier === 'gold' ? (
                      <GoldCoinSvg className="w-11 h-11" />
                    ) : previewOutcome.orbTier === 'pearl' ? (
                      <span className="text-3xl">🧩</span>
                    ) : (
                      <SilverCoinSvg className="w-11 h-11" />
                    )}
                    <p className="text-base font-black text-amber-300">{previewOutcome.shortLabel}</p>
                    <p className="text-[11px] font-bold text-emerald-100 line-clamp-2">
                      {previewOutcome.titleMl}
                    </p>
                  </div>
                  <canvas
                    ref={scratchCanvasRef}
                    width={276}
                    height={156}
                    {...protectedCanvasHandlers}
                    onPointerDown={(e) => {
                      sound.unlockAudio();
                      scratchingRef.current = true;
                      e.currentTarget.setPointerCapture(e.pointerId);
                      scratchAtClientPoint(e.clientX, e.clientY);
                    }}
                    onPointerMove={(e) => {
                      if (!scratchingRef.current) return;
                      scratchAtClientPoint(e.clientX, e.clientY);
                    }}
                    onPointerUp={() => {
                      scratchingRef.current = false;
                    }}
                    onPointerCancel={() => {
                      scratchingRef.current = false;
                    }}
                    className={`relative z-10 w-full h-full cursor-crosshair touch-none ${PROTECTED_CANVAS_CLASS}`}
                  />
                </div>
                <div className="w-full space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-bold text-emerald-200 px-1">
                    <span>വിരൽ കൊണ്ട് ഉരച്ച് സമ്മാനം കാണൂ</span>
                    <span className="tabular-nums">
                      {Math.min(100, Math.round((scratchPct / 55) * 100))}%
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      sound.unlockAudio();
                      commitOutcomeReward(preRolledIdx, 'scratch', tier);
                    }}
                    className="w-full py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold text-amber-200 cursor-pointer"
                  >
                    വേഗം മുഴുവൻ തുറക്കാം →
                  </button>
                </div>
              </div>
            ) : (
              <div className="py-2 flex flex-col items-center space-y-4">
                <div className="relative w-64 pt-12 pb-2 flex flex-col items-center select-none touch-none">
                  <motion.div
                    initial={false}
                    animate={
                      phase === 'envelope_opening'
                        ? { y: -56, scale: 1.06, opacity: 1 }
                        : { y: 18, scale: 0.9, opacity: cutProgress > 35 ? 0.85 : 0 }
                    }
                    transition={{ type: 'spring', stiffness: 180, damping: 16 }}
                    className="absolute top-12 left-1/2 -translate-x-1/2 z-10 w-52 h-28 rounded-2xl border-2 border-amber-300 bg-gradient-to-br from-amber-300 via-yellow-200 to-emerald-200 text-slate-950 shadow-[0_0_28px_rgba(251,191,36,0.85)] flex flex-col items-center justify-center p-3 gap-1 pointer-events-none"
                  >
                    {previewOutcome.orbTier === 'black_diamond' ? (
                      <DiamondGemSvg className="w-9 h-9" />
                    ) : previewOutcome.orbTier === 'gold' ? (
                      <GoldCoinSvg className="w-9 h-9" />
                    ) : previewOutcome.orbTier === 'pearl' ? (
                      <span className="text-2xl">🧩</span>
                    ) : (
                      <SilverCoinSvg className="w-9 h-9" />
                    )}
                    <p className="text-base font-black text-emerald-950">{previewOutcome.shortLabel}</p>
                    <p className="text-[10px] font-extrabold text-emerald-900 line-clamp-1">
                      {previewOutcome.titleMl}
                    </p>
                  </motion.div>

                  <motion.div
                    ref={cutTrackRef}
                    animate={
                      phase === 'envelope_opening'
                        ? { y: 42, x: 32, rotate: 22, opacity: 0 }
                        : { y: 0, x: 0, rotate: 0, opacity: 1 }
                    }
                    transition={{ duration: 0.55, ease: 'easeIn' }}
                    onPointerDown={(e) => {
                      if (phase === 'envelope_opening') return;
                      sound.unlockAudio();
                      cuttingRef.current = true;
                      e.currentTarget.setPointerCapture(e.pointerId);
                      updateScissorCutFromClientX(e.clientX);
                    }}
                    onPointerMove={(e) => {
                      if (!cuttingRef.current || phase === 'envelope_opening') return;
                      updateScissorCutFromClientX(e.clientX);
                    }}
                    onPointerUp={() => {
                      cuttingRef.current = false;
                    }}
                    onPointerCancel={() => {
                      cuttingRef.current = false;
                    }}
                    className="relative z-30 w-60 h-12 rounded-t-2xl bg-gradient-to-r from-emerald-900 via-teal-900 to-emerald-900 border-2 border-b-0 border-amber-300 flex items-center cursor-ew-resize overflow-visible"
                  >
                    <div className="absolute -bottom-[2px] inset-x-0 border-b-2 border-dashed border-amber-300 pointer-events-none" />
                    <div
                      className="absolute -bottom-[3px] left-0 h-[4px] bg-amber-300 shadow-[0_0_10px_#FDE047] transition-all duration-75"
                      style={{ width: `${cutProgress}%` }}
                    />
                    <div
                      className="absolute -bottom-3.5 z-40 transition-all duration-75 pointer-events-none flex items-center justify-center w-8 h-8 rounded-full bg-amber-400 text-slate-950 shadow-lg border-2 border-white"
                      style={{
                        left: `calc(${Math.min(96, Math.max(2, cutProgress))}% - 16px)`,
                        transform: `rotate(${cutProgress % 14 > 7 ? -14 : 6}deg)`,
                      }}
                    >
                      <span className="text-base leading-none" aria-hidden="true">
                        ✂️
                      </span>
                    </div>
                    <span className="w-full text-center text-[11px] font-black text-amber-200 px-3 pointer-events-none">
                      {phase === 'envelope_opening'
                        ? '✨ കവർ തുറന്നു!'
                        : cutProgress > 10
                        ? `✂️ മുറിക്കുന്നു... ${cutProgress}%`
                        : '✂️ വലത്തോട്ട് വലിച്ചു മുറിക്കൂ →'}
                    </span>
                  </motion.div>

                  <div className="relative z-20 w-60 h-36 rounded-b-2xl border-2 border-t-0 border-amber-300 bg-gradient-to-b from-emerald-800 via-emerald-900 to-slate-950 shadow-2xl overflow-hidden flex flex-col items-center justify-center gap-2 p-4">
                    <svg
                      viewBox="0 0 240 144"
                      className="absolute inset-0 w-full h-full opacity-25 pointer-events-none"
                      aria-hidden="true"
                    >
                      <polygon points="0,0 120,76 240,0" fill="none" stroke="#FBBF24" strokeWidth="2" />
                      <polygon points="0,144 120,66 240,144" fill="none" stroke="#34D399" strokeWidth="1.5" />
                    </svg>
                    <div className="relative w-12 h-12 rounded-full bg-amber-400/20 border-2 border-amber-300 flex items-center justify-center">
                      <Sparkles className="w-6 h-6 text-amber-300" />
                    </div>
                    <p className="relative text-xs font-black tracking-wide text-amber-200">
                      {tier === 'royal' ? 'SKSSF രാജകീയ സമ്മാനക്കവർ' : 'SKSSF ഭാഗ്യ സമ്മാനക്കവർ'}
                    </p>
                    <p className="relative text-[10px] font-bold text-emerald-200">
                      വരയിലൂടെ കത്രിക വലത്തോട്ട് നീക്കൂ!
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={phase === 'envelope_opening'}
                  onClick={() => {
                    sound.unlockAudio();
                    triggerEnvelopePopOpen();
                  }}
                  className="w-full py-2 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-50 border border-white/20 text-xs font-bold text-amber-200 cursor-pointer"
                >
                  {phase === 'envelope_opening' ? '✨ സമ്മാന കാർഡ് ഉയരുന്നു...' : '✂️ ഒറ്റ ടാപ്പിൽ കവർ മുറിക്കാം →'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

// ==================== SEASONAL SPECIAL MINI-GAME (LIVE DATES ONLY) ====================

interface FallingToken {
  id: number;
  x: number; // 10..90%
  y: number; // 0..100%
  icon: string;
  isGood: boolean;
  speed: number;
}

const SeasonalSpecialCatchGame: React.FC<{
  event: SeasonalEventDef;
  onWin: () => void;
}> = ({ event, onWin }) => {
  const cfg = event.specialGame;
  const [basketX, setBasketX] = useState(50);
  const [caught, setCaught] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [tokens, setTokens] = useState<FallingToken[]>([]);
  const [status, setStatus] = useState<'playing' | 'won' | 'lost'>('playing');

  const basketRef = useRef(50);
  const caughtRef = useRef(0);
  const heartsRef = useRef(3);
  const nextIdRef = useRef(1);
  const statusRef = useRef<'playing' | 'won' | 'lost'>('playing');
  const stageRef = useRef<HTMLDivElement | null>(null);

  basketRef.current = basketX;

  const restartGame = () => {
    sound.unlockAudio();
    sound.playClick();
    basketRef.current = 50;
    caughtRef.current = 0;
    heartsRef.current = 3;
    statusRef.current = 'playing';
    setBasketX(50);
    setCaught(0);
    setHearts(3);
    setTokens([]);
    setStatus('playing');
  };

  useEffect(() => {
    if (status !== 'playing') return;
    let rafId = 0;
    let lastTs = performance.now();
    let spawnAcc = 0;
    let items: FallingToken[] = [];

    const tick = (now: number) => {
      if (statusRef.current !== 'playing') return;
      const dt = Math.min(0.05, Math.max(0.008, (now - lastTs) / 1000));
      lastTs = now;
      spawnAcc += dt;

      if (spawnAcc >= 0.72) {
        spawnAcc = 0;
        const isGood = Math.random() < 0.74;
        const pool = isGood ? cfg.goodIcons : cfg.badIcons;
        items.push({
          id: nextIdRef.current++,
          x: 12 + Math.random() * 76,
          y: -6,
          icon: pool[Math.floor(Math.random() * pool.length)] ?? '⭐',
          isGood,
          speed: isGood ? 34 + Math.random() * 14 : 38 + Math.random() * 14,
        });
      }

      const nextList: FallingToken[] = [];
      for (const t of items) {
        const ny = t.y + t.speed * dt;
        // Check basket catch zone near bottom (y: 77..92)
        if (ny >= 77 && ny <= 92 && Math.abs(t.x - basketRef.current) <= 13) {
          if (t.isGood) {
            sound.playPop();
            caughtRef.current += 1;
            setCaught(caughtRef.current);
            if (caughtRef.current >= cfg.targetCount) {
              statusRef.current = 'won';
              setStatus('won');
              sound.playUnlock();
              onWin();
              return;
            }
          } else {
            sound.playError();
            heartsRef.current = Math.max(0, heartsRef.current - 1);
            setHearts(heartsRef.current);
            if (heartsRef.current <= 0) {
              statusRef.current = 'lost';
              setStatus('lost');
              return;
            }
          }
          continue;
        }
        if (ny <= 104) {
          nextList.push({ ...t, y: ny });
        }
      }
      items = nextList;
      setTokens(nextList);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [status, cfg.goodIcons, cfg.badIcons, cfg.targetCount, onWin]);

  const moveBasketToPointer = (clientX: number) => {
    if (!stageRef.current || statusRef.current !== 'playing') return;
    const rect = stageRef.current.getBoundingClientRect();
    const pct = ((clientX - rect.left) / Math.max(1, rect.width)) * 100;
    const clamped = Math.max(10, Math.min(90, pct));
    basketRef.current = clamped;
    setBasketX(clamped);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs sm:text-sm font-black text-emerald-950">{cfg.titleMl}</p>
          <p className="text-[11px] font-semibold text-slate-600">{cfg.subtitleMl}</p>
        </div>
        <div className="flex items-center gap-2 text-xs font-black tabular-nums">
          <span className="px-2.5 py-1 rounded-xl bg-emerald-100 text-emerald-900">
            ⭐ {caught}/{cfg.targetCount}
          </span>
          <span className="px-2.5 py-1 rounded-xl bg-rose-50 text-rose-700 border border-rose-200">
            {'❤️'.repeat(hearts)}{'🤍'.repeat(Math.max(0, 3 - hearts))}
          </span>
        </div>
      </div>

      {/* Interactive Catch Stage (Pointer Drag/Tap + Left/Right Controls) */}
      <div
        ref={stageRef}
        onPointerDown={(e) => moveBasketToPointer(e.clientX)}
        onPointerMove={(e) => {
          if (e.buttons > 0) moveBasketToPointer(e.clientX);
        }}
        className="relative h-60 sm:h-64 rounded-2xl border-2 border-amber-300 overflow-hidden select-none touch-none shadow-inner"
        style={{ background: `linear-gradient(180deg, ${cfg.skyFrom} 0%, ${cfg.skyTo} 100%)` }}
      >
        {/* Falling Festive Icons */}
        {tokens.map((t) => (
          <div
            key={t.id}
            style={{ left: `${t.x}%`, top: `${t.y}%` }}
            className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full flex items-center justify-center text-xl shadow-md border ${
              t.isGood
                ? 'bg-white/20 border-amber-300/80'
                : 'bg-rose-950/70 border-rose-400/80'
            }`}
          >
            {t.icon}
          </div>
        ))}

        {/* Player Pure-Geometric Golden Collector Tray */}
        <div
          style={{ left: `${basketX}%`, borderColor: cfg.accentHex }}
          className="pointer-events-none absolute bottom-3 -translate-x-1/2 w-24 h-10 rounded-2xl bg-gradient-to-b from-amber-300 to-amber-500 border-2 shadow-[0_0_18px_rgba(251,191,36,0.75)] flex items-center justify-center text-xs font-black text-slate-950"
        >
          🎁 {caught}/{cfg.targetCount}
        </div>

        {status === 'lost' && (
          <div className="absolute inset-0 bg-slate-950/80 flex flex-col items-center justify-center p-4 text-center space-y-2.5 text-white">
            <p className="text-base font-black text-amber-300">ഇടിമേഘത്തിൽ തട്ടി! വീണ്ടും ശ്രമിക്കാം</p>
            <button
              type="button"
              onClick={restartGame}
              className="px-4 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs font-black cursor-pointer"
            >
              വീണ്ടും കളിക്കാം
            </button>
          </div>
        )}
      </div>

      {/* Tactile Left / Right Mobile Buttons */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            setBasketX((x) => {
              const next = Math.max(10, x - 16);
              basketRef.current = next;
              return next;
            });
          }}
          className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-100 hover:bg-emerald-50 text-slate-900 font-black text-xs flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>ഇടത്തോട്ട്</span>
        </button>
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            setBasketX((x) => {
              const next = Math.min(90, x + 16);
              basketRef.current = next;
              return next;
            });
          }}
          className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-100 hover:bg-emerald-50 text-slate-900 font-black text-xs flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer"
        >
          <span>വലത്തോട്ട്</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

// ==================== STRICT REAL-DATE ANNUAL SEASONAL EVENT MODAL ====================

export const AnnualSeasonalEventModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
}> = ({ isOpen, onClose }) => {
  const { state, recordSeasonalResult } = useEcosystem();
  const [stage, setStage] = useState<'game' | 'quiz' | 'done'>('game');
  const [miniGameWon, setMiniGameWon] = useState(false);
  const [qIdx, setQIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [lastFeedback, setLastFeedback] = useState<string | null>(null);

  const snapshot = getSeasonalCalendarSnapshot(new Date());
  const liveEvent = snapshot.liveEvent;

  useEffect(() => {
    if (isOpen) {
      setStage('game');
      setMiniGameWon(false);
      setQIdx(0);
      setScore(0);
      setLastFeedback(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const activeQ = liveEvent ? liveEvent.questions[qIdx] : null;
  const earnedTrophies = state.progression.seasonalRecords.filter((r) => r.trophyAwarded);

  const handleAnswer = (optIdx: number) => {
    if (!liveEvent || !activeQ || stage !== 'quiz') return;
    sound.unlockAudio();
    const ok = optIdx === activeQ.correctIdx;
    const nextScore = ok ? score + 1 : score;
    if (ok) {
      sound.playSuccess(2);
      setScore(nextScore);
      setLastFeedback(`✅ ശരിയാണ്! ${activeQ.fact}`);
    } else {
      sound.playError();
      setLastFeedback(`💡 ശരിയായ ഉത്തരം: ${activeQ.options[activeQ.correctIdx]}. ${activeQ.fact}`);
    }

    if (qIdx + 1 >= liveEvent.questions.length) {
      window.setTimeout(() => {
        setStage('done');
        recordSeasonalResult(liveEvent.id, nextScore, liveEvent.questions.length, miniGameWon);
      }, 650);
    } else {
      window.setTimeout(() => {
        setQIdx((i) => i + 1);
        setLastFeedback(null);
      }, 1050);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[110] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto overscroll-contain"
      role="dialog"
      aria-modal="true"
      aria-label="വാർഷിക സീസണൽ ആഘോഷങ്ങൾ"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-w-2xl w-full max-h-[88vh] overflow-y-auto overscroll-contain my-auto rounded-3xl border-2 border-amber-300 bg-white shadow-2xl overflow-hidden"
      >
        <div className="bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-800 px-5 py-4 text-white border-b-4 border-amber-400 flex items-center justify-between gap-3 sticky top-0 z-10">
          <div className="min-w-0">
            <p className="text-[11px] font-extrabold text-amber-300 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 shrink-0" />
              <span>ഇന്നത്തെ തീയതി: {snapshot.todayLabelMl}</span>
            </p>
            <h2 className="text-base sm:text-lg font-black truncate">
              {liveEvent ? liveEvent.nameMl : '📅 വാർഷിക സീസണൽ കലണ്ടർ'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="അടയ്ക്കുക"
            className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          {/* LIVE REAL-DATE SEASONAL FESTIVAL (ONLY OPEN ON ITS REAL CALENDAR DATES!) */}
          {liveEvent ? (
            <div className="space-y-4">
              <div className="rounded-2xl border-2 border-amber-300 bg-amber-50/80 p-3.5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-black text-emerald-950">
                    🎉 ഇന്ന് ലൈവ് സീസണൽ ആഘോഷം തുറന്നിരിക്കുന്നു!
                  </span>
                  <span className="text-[11px] font-black text-amber-900">
                    {liveEvent.windowLabel}
                  </span>
                </div>
                <p className="text-xs font-semibold text-slate-700">{liveEvent.descriptionMl}</p>
                <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-black text-emerald-900">
                  <span>പ്രത്യേക സമ്മാനം:</span>
                  <span className="inline-flex items-center gap-1">
                    <SilverCoinSvg className="w-3.5 h-3.5" /> +{liveEvent.specialReward.silver}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <GoldCoinSvg className="w-3.5 h-3.5" /> +{liveEvent.specialReward.gold}
                  </span>
                  <span className="inline-flex items-center gap-1 text-sky-900">
                    <DiamondGemSvg className="w-3.5 h-3.5" /> +{liveEvent.specialReward.diamond}
                  </span>
                  <span className="text-amber-800">· {liveEvent.trophyTitleMl}</span>
                </div>
              </div>

              {/* 2-Stage Progress Indicator */}
              <div className="grid grid-cols-2 gap-2">
                <div
                  className={`rounded-xl border px-3 py-2 text-xs font-black flex items-center gap-1.5 ${
                    stage === 'game'
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-950'
                      : 'border-emerald-200 bg-emerald-50/40 text-emerald-800'
                  }`}
                >
                  <Gamepad2 className="w-4 h-4 shrink-0" />
                  <span>1. സ്പെഷ്യൽ ഗെയിം {miniGameWon ? '✅' : ''}</span>
                </div>
                <div
                  className={`rounded-xl border px-3 py-2 text-xs font-black flex items-center gap-1.5 ${
                    stage === 'quiz' || stage === 'done'
                      ? 'border-amber-400 bg-amber-50 text-amber-950'
                      : 'border-slate-200 bg-slate-50 text-slate-500'
                  }`}
                >
                  <Trophy className="w-4 h-4 shrink-0" />
                  <span>2. ക്വിസ് &amp; പ്രത്യേക ട്രോഫി {stage === 'done' ? '✅' : ''}</span>
                </div>
              </div>

              {stage === 'game' && (
                <SeasonalSpecialCatchGame
                  event={liveEvent}
                  onWin={() => {
                    setMiniGameWon(true);
                    window.setTimeout(() => setStage('quiz'), 700);
                  }}
                />
              )}

              {stage === 'quiz' && activeQ && (
                <div className="rounded-2xl border-2 border-emerald-200 bg-white p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs font-extrabold text-emerald-800">
                    <span>
                      സീസണൽ ക്വിസ് · ചോദ്യം {qIdx + 1} / {liveEvent.questions.length}
                    </span>
                    <span>സ്കോർ: {score}</span>
                  </div>
                  <p className="text-sm font-black text-slate-900 leading-snug">{activeQ.q}</p>
                  <div className="grid grid-cols-1 gap-2">
                    {activeQ.options.map((opt, idx) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => handleAnswer(idx)}
                        className="min-h-[44px] px-3.5 py-2 rounded-xl border-2 border-slate-200 hover:border-emerald-500 hover:bg-emerald-50 text-left text-xs font-extrabold text-slate-800 cursor-pointer"
                      >
                        {['A', 'B', 'C', 'D'][idx]}. {opt}
                      </button>
                    ))}
                  </div>
                  {lastFeedback && (
                    <p className="text-xs font-bold text-emerald-950 bg-amber-50 border border-amber-200 rounded-xl p-2.5">
                      {lastFeedback}
                    </p>
                  )}
                </div>
              )}

              {stage === 'done' && (
                <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-5 text-center space-y-3">
                  <Trophy className="w-10 h-10 text-amber-600 mx-auto" />
                  <p className="text-base font-black text-emerald-950">
                    🎉 സീസണൽ സ്പെഷ്യൽ ഗെയിമും ക്വിസും പൂർത്തിയായി!
                  </p>
                  <p className="text-xs font-bold text-slate-700">
                    ക്വിസ് സ്കോർ: {score} / {liveEvent.questions.length} · പ്രത്യേക ട്രോഫി:{' '}
                    <span className="text-emerald-900 font-black">
                      {liveEvent.trophyTitleMl} ({snapshot.year})
                    </span>
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setStage('game');
                      setMiniGameWon(false);
                      setQIdx(0);
                      setScore(0);
                      setLastFeedback(null);
                    }}
                    className="px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-black cursor-pointer"
                  >
                    വീണ്ടും കളിക്കാം
                  </button>
                </div>
              )}
            </div>
          ) : (
            /* NO LIVE EVENT TODAY: CLEAR REAL-DATE LOCKED NOTICE (NEVER PLAY AUG 15 IN NOV/DEC!) */
            <div className="rounded-2xl border-2 border-slate-200 bg-slate-50 p-4 space-y-2.5">
              <div className="flex items-start gap-2.5">
                <span className="w-10 h-10 rounded-xl bg-amber-100 border border-amber-300 flex items-center justify-center shrink-0">
                  <Lock className="w-5 h-5 text-amber-800" />
                </span>
                <div className="space-y-1">
                  <p className="text-sm font-black text-slate-900">
                    ഇന്ന് ({snapshot.todayLabelMl}) സീസണൽ ആഘോഷ ദിനമല്ല
                  </p>
                  <p className="text-xs font-semibold text-slate-600 leading-relaxed">
                    ഓരോ സീസണൽ സ്പെഷ്യൽ ഗെയിമും ക്വിസും പ്രത്യേക ട്രോഫിയും അതിന്റെ{' '}
                    <strong className="text-emerald-900">യഥാർത്ഥ തീയതിയിൽ മാത്രം</strong> സ്വയം തുറക്കും. മറ്റു ദിവസങ്ങളിൽ അവ ലോക്കായിരിക്കും.
                  </p>
                </div>
              </div>
              {snapshot.items[0] && (
                <div className="rounded-xl bg-white border border-emerald-200 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-emerald-950">
                  <span>അടുത്ത ആഘോഷം: {snapshot.items[0].event.shortTitleMl}</span>
                  <span className="text-amber-800 font-black">
                    {snapshot.items[0].daysUntil !== null
                      ? `ഇനി ${snapshot.items[0].daysUntil} ദിവസം (${snapshot.items[0].event.windowLabel})`
                      : snapshot.items[0].event.windowLabel}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Earned Seasonal Trophies Shelf */}
          {earnedTrophies.length > 0 && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-3.5 space-y-2">
              <p className="text-xs font-black text-amber-950 flex items-center gap-1.5">
                <Award className="w-4 h-4 text-amber-600" />
                <span>എന്റെ സീസണൽ ട്രോഫികൾ ({earnedTrophies.length})</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {earnedTrophies.map((rec) => (
                  <div
                    key={`${rec.eventId}_${rec.year}`}
                    className="rounded-xl bg-white border border-amber-300 px-2.5 py-1.5 text-xs font-black text-emerald-950 flex items-center gap-1.5"
                  >
                    <span>{rec.trophyTitleMl ?? '🏆 സീസണൽ ട്രോഫി'}</span>
                    <span className="text-[10px] text-slate-500">({rec.year})</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Annual Calendar Schedule (Locked Outside Their Real Dates) */}
          <div className="space-y-2">
            <p className="text-xs font-black text-slate-700">
              വാർഷിക സീസണൽ കലണ്ടർ (യഥാർത്ഥ തീയതികളിൽ മാത്രം തുറക്കും)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {snapshot.items.map(({ event: ev, isLiveToday, daysUntil }) => {
                const wonYears = state.progression.seasonalRecords
                  .filter((r) => r.eventId === ev.id && r.trophyAwarded)
                  .map((r) => r.year);
                return (
                  <div
                    key={ev.id}
                    className={`rounded-2xl border p-3 space-y-1 ${
                      isLiveToday
                        ? 'border-emerald-400 bg-emerald-50/70'
                        : 'border-slate-200 bg-slate-50/80'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-black text-slate-900 leading-snug">
                        {ev.shortTitleMl}
                      </p>
                      {isLiveToday ? (
                        <span className="text-[10px] font-black text-emerald-800 shrink-0">
                          🔓 തുറന്നു
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-slate-500 shrink-0">
                          <Lock className="w-3 h-3" />
                          <span>ലോക്ക്</span>
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] font-bold text-slate-600">
                      {ev.windowLabel}
                      {daysUntil !== null && daysUntil > 0 ? ` · ഇനി ${daysUntil} ദിവസം` : ''}
                    </p>
                    <p className="text-[10px] font-semibold text-amber-800">
                      {ev.specialGame.titleMl} + {ev.trophyTitleMl}
                    </p>
                    {wonYears.length > 0 && (
                      <p className="text-[10px] font-black text-emerald-700 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>നേടിയ വർഷം: {wonYears.join(', ')}</span>
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
