import React, { useState } from 'react';
import { Award, CheckCircle2, Share2, Sparkles, X } from 'lucide-react';
import { KERALA_AND_BORDER_DISTRICTS } from '../utils/communityPeersEngine';
import { publishPlayerWallPost } from '../utils/ilmAndIbadahStore';
import { type AvatarEmblemId } from '../utils/profileAvatar';
import { type RankTierNumber } from '../utils/rankSystem';
import { sound } from '../utils/sound';

export interface CelebrationMilestonePayload {
  id: string;
  kind: 'gold_milestone' | 'diamond_reward' | 'mystery_card' | 'badge_unlock';
  titleMl: string;
  subtitleMl: string;
  metricBadge: string;
  headlineMl: string;
}

export interface CelebrationMilestoneModalProps {
  milestone: CelebrationMilestonePayload | null;
  userId: string;
  playerName: string;
  playerPlace: string;
  avatarId: AvatarEmblemId;
  rankTier: RankTierNumber;
  rankTitleMl: string;
  xp: number;
  completedLessonsCount: number;
  onUpdateProfile: (patch: { playerName?: string; district?: string; unitName?: string }) => void;
  onPostedToWall: (msg: string) => void;
  onClose: () => void;
}

export const CelebrationMilestoneModal: React.FC<CelebrationMilestoneModalProps> = ({
  milestone,
  userId,
  playerName,
  playerPlace,
  avatarId,
  rankTier,
  rankTitleMl,
  xp,
  completedLessonsCount,
  onUpdateProfile,
  onPostedToWall,
  onClose,
}) => {
  const cleanExistingName =
    playerName.trim() && !['പഠിതാവ്', 'Learner', 'SKSSF പഠിതാവ്'].includes(playerName.trim())
      ? playerName.trim()
      : '';
  const cleanExistingPlace = playerPlace.trim();

  const [nameInput, setNameInput] = useState(cleanExistingName);
  const [placeInput, setPlaceInput] = useState(cleanExistingPlace);
  const [showProfileStep, setShowProfileStep] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [posted, setPosted] = useState(false);

  if (!milestone) return null;

  const needsIdentity = !cleanExistingName || !cleanExistingPlace;

  const doPublish = (finalName: string, finalPlace: string) => {
    sound.unlockAudio();
    sound.playUnlock();
    publishPlayerWallPost({
      kind: 'achievement',
      userId,
      displayName: finalName,
      regionLabel: finalPlace,
      avatarId,
      rankTier,
      rankTitleMl,
      headlineMl: milestone.headlineMl,
      sublineMl: `${xp} XP · ${completedLessonsCount}/62 പാഠങ്ങൾ · ${milestone.subtitleMl}`,
      metricBadge: milestone.metricBadge,
    });
    setPosted(true);
    onPostedToWall('നിങ്ങളുടെ നേട്ടം സോഷ്യൽ വാളിൽ പങ്കുവെച്ചു!');
    window.setTimeout(() => onClose(), 900);
  };

  const handleClickPost = () => {
    sound.unlockAudio();
    if (needsIdentity && !showProfileStep) {
      sound.playClick();
      setShowProfileStep(true);
      return;
    }
    const finalName = (needsIdentity ? nameInput : cleanExistingName).trim().slice(0, 40);
    const finalPlace = (needsIdentity ? placeInput : cleanExistingPlace).trim().slice(0, 45);
    if (finalName.length < 2 || finalPlace.length < 2) {
      sound.playError();
      setErrorMsg('വാളിൽ പോസ്റ്റ് ചെയ്യാൻ നിങ്ങളുടെ പേരും സ്ഥലവും നൽകുക.');
      return;
    }
    if (needsIdentity) {
      onUpdateProfile({
        playerName: finalName,
        district: KERALA_AND_BORDER_DISTRICTS.includes(finalPlace as (typeof KERALA_AND_BORDER_DISTRICTS)[number])
          ? finalPlace
          : undefined,
        unitName: finalPlace,
      });
    }
    setErrorMsg(null);
    doPublish(finalName, finalPlace);
  };

  return (
    <div
      className="fixed inset-0 z-[150] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={milestone.titleMl}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-3xl bg-white border-2 border-amber-400 shadow-2xl overflow-hidden"
      >
        <div className="relative bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-900 px-5 py-6 text-white text-center space-y-2">
          <button
            type="button"
            onClick={onClose}
            aria-label="അടയ്ക്കുക"
            className="absolute top-3.5 right-3.5 w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <span className="w-14 h-14 mx-auto rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center shadow-lg">
            {milestone.kind === 'badge_unlock' ? (
              <Award className="w-7 h-7" />
            ) : (
              <Sparkles className="w-7 h-7" />
            )}
          </span>
          <p className="text-xs font-black text-amber-300 tracking-wide">
            {milestone.metricBadge}
          </p>
          <h2 className="text-xl font-black leading-tight">{milestone.titleMl}</h2>
          <p className="text-xs font-semibold text-emerald-100 leading-relaxed">
            {milestone.subtitleMl}
          </p>
        </div>

        <div className="p-5 space-y-4">
          {showProfileStep && needsIdentity && !posted && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 space-y-2.5">
              <p className="text-xs font-black text-emerald-950">
                സോഷ്യൽ വാളിൽ നിങ്ങളുടെ നേട്ടം കാണിക്കാൻ പേരും സ്ഥലവും ചേർക്കൂ:
              </p>
              <input
                type="text"
                value={nameInput}
                onChange={(e) => {
                  setNameInput(e.target.value);
                  setErrorMsg(null);
                }}
                placeholder="നിങ്ങളുടെ പേര് (ഉദാ: മുഹമ്മദ് അനസ്)"
                maxLength={40}
                className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
              <input
                type="text"
                value={placeInput}
                onChange={(e) => {
                  setPlaceInput(e.target.value);
                  setErrorMsg(null);
                }}
                placeholder="സ്ഥലം / ജില്ല (ഉദാ: പാണ്ടിക്കാട്, മലപ്പുറം)"
                maxLength={45}
                className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
              {errorMsg && (
                <p className="text-[11px] font-bold text-rose-700">{errorMsg}</p>
              )}
            </div>
          )}

          {posted ? (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-300 p-4 text-center flex items-center justify-center gap-2 text-emerald-900 text-sm font-black">
              <CheckCircle2 className="w-5 h-5 text-emerald-700" />
              <span>സോഷ്യൽ വാളിൽ പോസ്റ്റ് ചെയ്തു!</span>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                onClick={handleClickPost}
                className="flex-1 min-h-[44px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-black inline-flex items-center justify-center gap-2 cursor-pointer shadow-xs"
              >
                <Share2 className="w-4 h-4 shrink-0" />
                <span>
                  {showProfileStep ? 'സേവ് ചെയ്ത് വാളിൽ പോസ്റ്റ് ചെയ്യാം' : 'സോഷ്യൽ വാളിൽ പോസ്റ്റ് ചെയ്യാം'}
                </span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-black cursor-pointer"
              >
                പിന്നീട്
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
