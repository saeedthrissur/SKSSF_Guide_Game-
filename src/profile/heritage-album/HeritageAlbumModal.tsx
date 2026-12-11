import React, { useEffect, useState } from 'react';
import { Award, Lock, X } from 'lucide-react';
import {
  HERITAGE_ALBUM_CARDS,
  HeritageCardDef,
  useEcosystem,
} from '../../storage/ecosystemStore';
import { sound } from '../../audio/ui-sfx/sound';
import { DiamondGemSvg, GoldCoinSvg, SilverCoinSvg } from '../../ui/artwork/CurrencyIcons';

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

