import React, { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Lock, X } from 'lucide-react';
import {
  ANTI_INFLATION_CAPS,
  PASS_14_TIERS,
  useEcosystem,
} from '../../storage/ecosystemStore';
import { sound } from '../../audio/ui-sfx/sound';
import { DiamondGemSvg, GoldCoinSvg, SilverCoinSvg } from '../../ui/artwork/CurrencyIcons';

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

