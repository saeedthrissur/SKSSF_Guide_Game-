import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2, Download, Palette, RotateCcw, Share2, Sparkles, X } from 'lucide-react';
import { type PostCardThemeId } from '../types/appContracts';
import { KERALA_AND_BORDER_DISTRICTS } from '../utils/communityPeersEngine';
import { publishPlayerWallPost } from '../utils/ilmAndIbadahStore';
import {
  buildCardSurfaceStyle,
  getPostCardThemeDef,
  inferPostCardThemeId,
  normalizeHexColor,
  POST_CARD_THEMES,
  PostCardGeometricBackdrop,
  renderSquarePostCardCanvas,
} from '../utils/postCardThemes';
import { type AvatarEmblemId } from '../utils/profileAvatar';
import { type RankTierNumber } from '../utils/rankSystem';
import { containsAbusiveLanguage, sanitizeFinalPlayerText, sanitizePlayerText } from '../utils/sanitize';
import { getAppShareUrl, getWhatsAppShareHref } from '../utils/shareLink';
import { sound } from '../utils/sound';
import { WhatsAppBrandSvg } from './WhatsAppBrandSvg';

export interface CelebrationMilestonePayload {
  id: string;
  kind:
    | 'gold_milestone'
    | 'diamond_reward'
    | 'mystery_card'
    | 'badge_unlock'
    | 'lesson_complete';
  titleMl: string;
  subtitleMl: string;
  metricBadge: string;
  headlineMl: string;
  defaultThemeId?: PostCardThemeId;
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
  const [downloadingPng, setDownloadingPng] = useState(false);

  const [selectedThemeId, setSelectedThemeId] = useState<PostCardThemeId>('lesson_badge');
  const [customBgHex, setCustomBgHex] = useState<string>('');
  const [hexDraft, setHexDraft] = useState<string>('#065f46');
  const [headlineDraft, setHeadlineDraft] = useState<string>('');
  const [sublineDraft, setSublineDraft] = useState<string>('');
  const [editorExpanded, setEditorExpanded] = useState(false);

  useEffect(() => {
    if (!milestone) return;
    const resolved =
      milestone.defaultThemeId ||
      inferPostCardThemeId({
        kind: milestone.kind,
        metricBadge: milestone.metricBadge,
        headlineMl: milestone.headlineMl,
      });
    const themeDef = getPostCardThemeDef(resolved);
    setSelectedThemeId(resolved);
    setCustomBgHex('');
    setHexDraft(themeDef.bgMid);
    setHeadlineDraft(milestone.headlineMl);
    setSublineDraft(milestone.subtitleMl);
    setPosted(false);
    setErrorMsg(null);
    setShowProfileStep(false);
    setEditorExpanded(false);
  }, [milestone]);

  if (!milestone) return null;

  const needsIdentity = !cleanExistingName || !cleanExistingPlace;
  const activeTheme = getPostCardThemeDef(selectedThemeId);
  const cleanCustomHex = normalizeHexColor(customBgHex);
  const finalHeadline =
    sanitizeFinalPlayerText(headlineDraft, 95).trim() || milestone.headlineMl;
  const finalSubline =
    sanitizeFinalPlayerText(sublineDraft, 120).trim() || milestone.subtitleMl;
  const displayAuthorName = cleanExistingName || nameInput.trim() || 'SKSSF പഠിതാവ്';
  const displayAuthorPlace = cleanExistingPlace || placeInput.trim() || 'കേരളം';
  const statsSummary = `${xp} XP · ${completedLessonsCount}/62 പാഠങ്ങൾ`;

  const doPublish = (finalName: string, finalPlace: string) => {
    if (containsAbusiveLanguage(finalHeadline) || containsAbusiveLanguage(finalSubline)) {
      sound.playError();
      setErrorMsg('പോസ്റ്റിൽ അനുചിതമായ വാക്കുകൾ പാടില്ല.');
      return;
    }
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
      headlineMl: finalHeadline,
      sublineMl: `${statsSummary} · ${finalSubline}`,
      metricBadge: milestone.metricBadge,
      cardThemeId: selectedThemeId,
      ...(cleanCustomHex ? { customBgHex: cleanCustomHex } : {}),
    });
    setPosted(true);
    onPostedToWall('നിങ്ങളുടെ സ്ക്വയർ കാർഡ് എന്റെ പേജിലും കമ്മ്യൂണിറ്റി ഫീഡിലും പങ്കുവെച്ചു!');
    window.setTimeout(() => onClose(), 950);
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
      setErrorMsg('പോസ്റ്റ് ചെയ്യാൻ നിങ്ങളുടെ പേരും സ്ഥലവും നൽകുക.');
      return;
    }
    if (needsIdentity) {
      onUpdateProfile({
        playerName: finalName,
        district: KERALA_AND_BORDER_DISTRICTS.includes(
          finalPlace as (typeof KERALA_AND_BORDER_DISTRICTS)[number]
        )
          ? finalPlace
          : undefined,
        unitName: finalPlace,
      });
    }
    setErrorMsg(null);
    doPublish(finalName, finalPlace);
  };

  const handleDownloadSquarePng = async () => {
    sound.unlockAudio();
    setDownloadingPng(true);
    try {
      const canvas = await renderSquarePostCardCanvas({
        themeId: selectedThemeId,
        customBgHex: cleanCustomHex,
        metricBadge: milestone.metricBadge,
        headlineMl: finalHeadline,
        sublineMl: finalSubline,
        authorName: displayAuthorName,
        authorPlace: displayAuthorPlace,
        statsLine: statsSummary,
      });
      const link = document.createElement('a');
      link.download = `SKSSF-PostCard-${selectedThemeId}-1080x1080.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      sound.playSuccess(2);
    } catch {
      sound.playError();
    } finally {
      setDownloadingPng(false);
    }
  };

  const whatsAppText = `${activeTheme.emoji} ${finalHeadline}\n${finalSubline}\n${statsSummary}\n\n— ${displayAuthorName} · SKSSF Guide Game`;

  return (
    <div
      className="fixed inset-0 z-[150] bg-slate-950/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto overscroll-contain"
      role="dialog"
      aria-modal="true"
      aria-label={milestone.titleMl}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-lg max-h-[92dvh] overflow-y-auto overscroll-contain rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border-t-2 sm:border-2 border-amber-400 shadow-2xl"
      >
        {/* Top Modal Header */}
        <div className="sticky top-0 z-20 bg-emerald-950 text-white px-4 py-3 flex items-center justify-between gap-2 border-b border-emerald-800">
          <div className="flex items-center gap-2 min-w-0">
            {milestone.kind === 'badge_unlock' ? (
              <Award className="w-4 h-4 text-amber-300 shrink-0" />
            ) : (
              <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
            )}
            <span className="text-xs sm:text-sm font-black truncate">{milestone.titleMl}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="അടയ്ക്കുക"
            className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          {/* Live 1:1 Square Post Card Preview (Noto Serif Malayalam) */}
          <div
            className="relative aspect-square max-w-[330px] mx-auto rounded-3xl border-2 p-5 text-white overflow-hidden shadow-lg flex flex-col justify-between"
            style={buildCardSurfaceStyle(selectedThemeId, cleanCustomHex)}
          >
            <PostCardGeometricBackdrop themeId={selectedThemeId} />

            <div className="relative z-10 flex items-center justify-between gap-2">
              <span
                className={`px-2.5 py-1 rounded-xl border text-[11px] font-black leading-tight ${activeTheme.badgeBgClass}`}
              >
                {activeTheme.emoji} {milestone.metricBadge}
              </span>
              <span className="text-[10px] font-black tracking-wider text-white/80 uppercase">
                SKSSF Guide
              </span>
            </div>

            <div className="relative z-10 space-y-2 my-auto py-2">
              <h2
                className="text-lg sm:text-xl font-black leading-snug text-white break-words"
                style={{ fontFamily: '"Noto Serif Malayalam", "Noto Serif", Georgia, serif' }}
              >
                {finalHeadline}
              </h2>
              <p
                className="text-xs font-semibold text-white/90 leading-relaxed break-words"
                style={{ fontFamily: '"Noto Serif Malayalam", "Noto Serif", Georgia, serif' }}
              >
                {finalSubline}
              </p>
            </div>

            <div className="relative z-10 rounded-2xl bg-slate-950/35 border border-white/15 px-3 py-2 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-black text-white truncate">{displayAuthorName}</p>
                <p className="text-[10px] font-bold text-amber-200 truncate">{statsSummary}</p>
              </div>
              <span className="text-[10px] font-bold text-white/75 shrink-0">
                {activeTheme.shortLabelMl}
              </span>
            </div>
          </div>

          {/* 5 Category Background Style Selector */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-black text-slate-700 dark:text-slate-200">
                കാർഡ് പശ്ചാത്തല ശൈലി തിരഞ്ഞെടുക്കാം
              </p>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setEditorExpanded((v) => !v);
                }}
                className="text-[11px] font-black text-emerald-700 dark:text-emerald-300 hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <Palette className="w-3.5 h-3.5 shrink-0" />
                <span>{editorExpanded ? 'എഡിറ്റർ മറയ്ക്കാം' : 'എഴുത്തും നിറവും മാറ്റാം'}</span>
              </button>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {POST_CARD_THEMES.map((t) => {
                const active = selectedThemeId === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setSelectedThemeId(t.id);
                      setCustomBgHex('');
                      setHexDraft(t.bgMid);
                    }}
                    className={`min-h-[44px] px-1 py-1.5 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 ${
                      active
                        ? 'border-emerald-700 ring-2 ring-amber-400 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-950 dark:text-white font-black'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold hover:border-emerald-400'
                    }`}
                  >
                    <span className="text-sm leading-none">{t.emoji}</span>
                    <span className="text-[9.5px] leading-tight truncate w-full">
                      {t.shortLabelMl}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Expandable Custom Text + Color Wheel / Hex Editor */}
          {editorExpanded && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 p-3 space-y-2.5">
              <div className="space-y-1">
                <label className="block text-[10.5px] font-black text-slate-700 dark:text-slate-200">
                  തലക്കെട്ട് (Noto Serif Malayalam)
                </label>
                <input
                  type="text"
                  maxLength={95}
                  value={headlineDraft}
                  onChange={(e) => {
                    setHeadlineDraft(sanitizePlayerText(e.target.value, 95));
                    setErrorMsg(null);
                  }}
                  className="w-full min-h-[38px] px-3 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[10.5px] font-black text-slate-700 dark:text-slate-200">
                  ചെറിയ കുറിപ്പ്
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={sublineDraft}
                  onChange={(e) => {
                    setSublineDraft(sanitizePlayerText(e.target.value, 120));
                    setErrorMsg(null);
                  }}
                  className="w-full min-h-[38px] px-3 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-white"
                />
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-[10.5px] font-black text-slate-700 dark:text-slate-200">
                    കസ്റ്റം പശ്ചാത്തല നിറം (Color Wheel / Hex)
                  </label>
                  {customBgHex && (
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setCustomBgHex('');
                        setHexDraft(activeTheme.bgMid);
                      }}
                      className="text-[10px] font-black text-emerald-700 dark:text-emerald-300 hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3 shrink-0" />
                      <span>റീസെറ്റ്</span>
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    aria-label="കാർഡ് പശ്ചാത്തല നിറം"
                    value={normalizeHexColor(hexDraft) || activeTheme.bgMid}
                    onChange={(e) => {
                      const v = e.target.value.toLowerCase();
                      setHexDraft(v);
                      setCustomBgHex(v);
                    }}
                    className="w-9 h-9 rounded-lg border border-slate-300 dark:border-slate-600 bg-transparent cursor-pointer shrink-0"
                  />
                  <input
                    type="text"
                    maxLength={7}
                    value={hexDraft}
                    onChange={(e) => {
                      setHexDraft(e.target.value);
                      const valid = normalizeHexColor(e.target.value);
                      if (valid) setCustomBgHex(valid);
                    }}
                    placeholder="#065f46"
                    className="flex-1 min-h-[36px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-mono font-bold text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            </div>
          )}

          {showProfileStep && needsIdentity && !posted && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 space-y-2.5">
              <p className="text-xs font-black text-emerald-950">
                എന്റെ പേജിലും ഫീഡിലും കാണിക്കാൻ പേരും സ്ഥലവും ചേർക്കൂ:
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
            </div>
          )}

          {errorMsg && (
            <p className="text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
              {errorMsg}
            </p>
          )}

          {posted ? (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-300 p-4 text-center flex items-center justify-center gap-2 text-emerald-900 text-sm font-black">
              <CheckCircle2 className="w-5 h-5 text-emerald-700" />
              <span>എന്റെ പേജിലും കമ്മ്യൂണിറ്റി ഫീഡിലും പോസ്റ്റ് ചെയ്തു!</span>
            </div>
          ) : (
            <div className="space-y-2">
              <button
                type="button"
                onClick={handleClickPost}
                className="w-full min-h-[44px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-black inline-flex items-center justify-center gap-2 cursor-pointer shadow-xs"
              >
                <Share2 className="w-4 h-4 shrink-0" />
                <span>
                  {showProfileStep
                    ? 'സേവ് ചെയ്ത് എന്റെ പേജിലേക്ക് പങ്കുവെക്കാം'
                    : 'എന്റെ പേജിലേക്ക് പോസ്റ്റ് ചെയ്യാം'}
                </span>
              </button>

              <div className="grid grid-cols-3 gap-2">
                <a
                  href={getWhatsAppShareHref(whatsAppText, getAppShareUrl())}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => sound.playClick()}
                  className="min-h-[42px] px-3 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs font-black inline-flex items-center justify-center gap-1.5"
                >
                  <WhatsAppBrandSvg className="w-4 h-4 shrink-0" />
                  <span>WhatsApp</span>
                </a>
                <button
                  type="button"
                  disabled={downloadingPng}
                  onClick={handleDownloadSquarePng}
                  className="min-h-[42px] px-3 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span>{downloadingPng ? '...' : 'PNG സേവ്'}</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[42px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-black cursor-pointer"
                >
                  പിന്നീട്
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
