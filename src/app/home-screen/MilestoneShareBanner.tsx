import React, { useState } from 'react';
import { Trophy, X } from 'lucide-react';
import { ALL_LESSONS } from '../../utils/lessonTracker';
import { copyAppShareLink, getAppShareUrl, getWhatsAppShareHref } from '../../utils/shareLink';
import { sound } from '../../audio/ui-sfx/sound';
import { WhatsAppBrandSvg } from '../../ui/artwork/WhatsAppBrandSvg';

const STAGE_MILESTONE_LABELS: Record<number, { title: string; badgePreset: string }> = {
  6: { title: 'ആമുഖ ഘട്ടം പൂർത്തിയാക്കി!', badgePreset: 'starter_member' },
  18: { title: 'പ്രായോഗിക യാത്ര പൂർത്തിയാക്കി!', badgePreset: 'jeep_starter' },
  26: { title: 'യൂണിറ്റ് തലം പൂർത്തിയാക്കി!', badgePreset: 'flag_keeper' },
  35: { title: 'ക്ലസ്റ്റർ & മേഖലാ തലം പൂർത്തിയാക്കി!', badgePreset: 'madrasa_guardian' },
  40: { title: 'ജില്ലാ തലം പൂർത്തിയാക്കി!', badgePreset: 'viqaya_hero' },
  [ALL_LESSONS.length]: {
    title: `എല്ലാ ${ALL_LESSONS.length} പാഠങ്ങളും പൂർത്തിയാക്കി!`,
    badgePreset: 'master_guide',
  },
};

export interface MilestoneShareBannerProps {
  activeMilestone: number | null;
  xp: number;
  currentRank: string;
  onOpenBadgeStudio: (presetId: string) => void;
  onDismiss: () => void;
}

export const MilestoneShareBanner: React.FC<MilestoneShareBannerProps> = ({
  activeMilestone,
  xp,
  currentRank,
  onOpenBadgeStudio,
  onDismiss,
}) => {
  const [copied, setCopied] = useState(false);

  if (!activeMilestone) return null;

  const meta = STAGE_MILESTONE_LABELS[activeMilestone] ?? {
    title: `${activeMilestone} പാഠങ്ങൾ പൂർത്തിയാക്കി!`,
    badgePreset: 'starter_member',
  };
  const shareText = `🏆 SKSSF ഗൈഡ് ഗെയിമിൽ ഞാൻ "${meta.title}" (${activeMilestone}/${ALL_LESSONS.length} പാഠങ്ങൾ · ${xp} XP · ${currentRank})! നിങ്ങളും കളിച്ചു പഠിക്കൂ →`;
  const whatsappHref = getWhatsAppShareHref(shareText, getAppShareUrl());

  return (
    <div className="mb-3 rounded-2xl border-2 border-amber-400 bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-800 text-white p-3.5 sm:p-4 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
      <div className="flex items-start gap-2.5 min-w-0">
        <span className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
          <Trophy className="w-5 h-5" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-black text-amber-300 leading-snug break-words">
            അഭിനന്ദനങ്ങൾ! {meta.title} ({activeMilestone}/{ALL_LESSONS.length})
          </p>
          <p className="text-xs text-emerald-50 font-medium leading-snug mt-0.5 break-words">
            നിങ്ങളുടെ നേട്ടം ({xp} XP · {currentRank}) വാട്സ്ആപ്പിൽ ഷെയർ ചെയ്യാം അല്ലെങ്കിൽ ഫോട്ടോ ബാഡ്ജ് നിർമ്മിക്കാം.
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 shrink-0 w-full sm:w-auto justify-end">
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => sound.playPop()}
          className="px-3 py-1.5 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-slate-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
        >
          <WhatsAppBrandSvg variant="glyph" className="w-4 h-4 shrink-0" />
          <span>WhatsApp ഷെയർ</span>
        </a>
        <button
          type="button"
          onClick={() => {
            sound.unlockAudio();
            sound.playPop();
            onOpenBadgeStudio(meta.badgePreset);
          }}
          className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer"
        >
          ഫോട്ടോ ബാഡ്ജ്
        </button>
        <button
          type="button"
          onClick={async () => {
            sound.playClick();
            const ok = await copyAppShareLink();
            if (ok) {
              setCopied(true);
              window.setTimeout(() => setCopied(false), 2200);
            }
          }}
          className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-extrabold cursor-pointer"
        >
          {copied ? 'കോപ്പി ചെയ്തു!' : 'ലിങ്ക്'}
        </button>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="അടയ്ക്കുക"
          className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
