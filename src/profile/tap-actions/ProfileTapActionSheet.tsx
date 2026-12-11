import React, { useMemo, useRef, useState } from 'react';
import { Check, Download, Eye, Sparkles, User, X } from 'lucide-react';
import { ProfileAvatarBadge, sanitizeAvatarEmblemId } from '../../utils/profileAvatar';
import { type RankTierNumber } from '../../utils/rankSystem';
import { loadMessengerStories, type MessengerStory } from '../../social/messenger/messengerEcosystemStore';
import { downloadSvgElementAsPng } from '../../utils/svgPngExport';
import { sound } from '../../audio/ui-sfx/sound';

export interface ProfileTapTarget {
  userId: string;
  displayName: string;
  avatarEmblemId?: string;
  rankTier?: RankTierNumber;
  regionLabel?: string;
  isSelf?: boolean;
}

export interface ProfileTapActionSheetProps {
  target: ProfileTapTarget | null;
  onClose: () => void;
  onGoToProfile: (target: ProfileTapTarget) => void;
  onViewStory?: (target: ProfileTapTarget, stories: MessengerStory[]) => void;
  onUseAsMyProfilePhoto?: (avatarId: string) => void;
}

export const ProfileTapActionSheet: React.FC<ProfileTapActionSheetProps> = ({
  target,
  onClose,
  onGoToProfile,
  onViewStory,
  onUseAsMyProfilePhoto,
}) => {
  const [subView, setSubView] = useState<'menu' | 'photo' | 'story'>('menu');
  const [toastMl, setToastMl] = useState<string | null>(null);
  const [storyIdx, setStoryIdx] = useState(0);
  const photoWrapRef = useRef<HTMLDivElement | null>(null);

  const userStories = useMemo(() => {
    if (!target) return [];
    const all = loadMessengerStories();
    return all.filter(
      (s) =>
        s.authorUserId === target.userId ||
        (target.isSelf && s.isSelf) ||
        s.authorName.trim().toLowerCase() === target.displayName.trim().toLowerCase()
    );
  }, [target]);

  if (!target) return null;

  const safeAvatarId = sanitizeAvatarEmblemId(target.avatarEmblemId);
  const hasStory = userStories.length > 0;
  const activeStory = userStories[storyIdx] || userStories[0] || null;

  const handleSavePhotoToPhone = async () => {
    sound.playPop();
    const svgEl = photoWrapRef.current?.querySelector('svg') as SVGSVGElement | null;
    if (!svgEl) {
      setToastMl('ഈ പ്രൊഫൈൽ ചിഹ്നം ഫോണിൽ സേവ് ചെയ്യാൻ SVG ഫ്രെയിം ലഭ്യമല്ല.');
      window.setTimeout(() => setToastMl(null), 2600);
      return;
    }
    const ok = await downloadSvgElementAsPng(svgEl, `${target.displayName}_profile`, 512);
    setToastMl(
      ok
        ? '✅ പ്രൊഫൈൽ ഫോട്ടോ ഫോണിലേക്ക് (PNG) സേവ് ചെയ്തു!'
        : '⚠️ സേവ് ചെയ്യാനായില്ല — വീണ്ടും ശ്രമിക്കാം.'
    );
    window.setTimeout(() => setToastMl(null), 2600);
  };

  const handleApplyAsMine = () => {
    if (!onUseAsMyProfilePhoto) return;
    sound.playSuccess();
    onUseAsMyProfilePhoto(safeAvatarId);
    setToastMl('✨ ഇത് നിങ്ങളുടെ പുതിയ പ്രൊഫൈൽ ഫോട്ടോയായി സെറ്റ് ചെയ്തു!');
    window.setTimeout(() => {
      setToastMl(null);
      setSubView('menu');
      onClose();
    }, 1200);
  };

  return (
    <div
      className="fixed inset-0 z-[130] bg-slate-950/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={() => {
        setSubView('menu');
        onClose();
      }}
    >
      {/* 1. PROFILE PHOTO LIGHTBOX */}
      {subView === 'photo' ? (
        <div
          className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl bg-slate-900 border-2 border-emerald-500/40 text-white shadow-2xl overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="px-4 py-3 bg-slate-950/70 flex items-center justify-between gap-2 border-b border-white/10">
            <div className="min-w-0">
              <p className="text-xs font-black truncate">{target.displayName}</p>
              <p className="text-[10px] font-bold text-emerald-300">പ്രൊഫൈൽ ഫോട്ടോ</p>
            </div>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setSubView('menu');
              }}
              aria-label="അടയ്ക്കുക"
              className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 inline-flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-6 flex flex-col items-center gap-4">
            <div
              ref={photoWrapRef}
              className="w-52 h-52 rounded-full bg-gradient-to-br from-emerald-900 via-slate-900 to-emerald-950 p-2 border-4 border-amber-300/80 shadow-2xl flex items-center justify-center overflow-hidden"
            >
              <ProfileAvatarBadge
                avatarEmblemId={safeAvatarId}
                displayName={target.displayName}
                rankTier={target.rankTier || 2}
                size="xl"
                showRankRing={false}
                className="!w-full !h-full !text-6xl !border-0"
              />
            </div>

            {toastMl && (
              <div className="w-full rounded-xl bg-emerald-800/90 border border-emerald-400/50 px-3 py-2 text-center text-xs font-black text-white">
                {toastMl}
              </div>
            )}

            <div className="w-full space-y-2">
              {onUseAsMyProfilePhoto && !target.isSelf && (
                <button
                  type="button"
                  onClick={handleApplyAsMine}
                  className="w-full min-h-[44px] rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-300 hover:from-amber-300 hover:to-yellow-200 text-slate-950 text-xs font-black inline-flex items-center justify-center gap-2 shadow-md cursor-pointer active:scale-[0.98] transition-transform"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>എന്റെ പ്രൊഫൈൽ ഫോട്ടോയാക്കാം</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleSavePhotoToPhone}
                className="w-full min-h-[44px] rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black inline-flex items-center justify-center gap-2 shadow-md cursor-pointer active:scale-[0.98] transition-transform"
              >
                <Download className="w-4 h-4" />
                <span>ഫോണിൽ സേവ് ചെയ്യാം (PNG)</span>
              </button>
            </div>
          </div>
        </div>
      ) : subView === 'story' && activeStory ? (
        /* 2. QUICK DIRECT STORY VIEWER FOR THIS USER */
        <div
          className="w-full sm:max-w-sm h-[76vh] sm:h-[580px] rounded-t-3xl sm:rounded-3xl overflow-hidden flex flex-col justify-between p-4 text-white shadow-2xl relative select-none"
          style={{ backgroundImage: activeStory.bgGradient }}
          onClick={(e) => {
            e.stopPropagation();
            const rect = e.currentTarget.getBoundingClientRect();
            const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
            if (relX < 0.35) {
              setStoryIdx((i) => Math.max(0, i - 1));
            } else if (storyIdx + 1 < userStories.length) {
              setStoryIdx((i) => i + 1);
            } else {
              setSubView('menu');
              onClose();
            }
          }}
        >
          <div className="space-y-2.5 relative z-10" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-1">
              {userStories.map((st, idx) => (
                <div key={st.id} className="flex-1 h-1 rounded-full bg-white/30 overflow-hidden">
                  <div
                    className="h-full bg-white rounded-full transition-all duration-300"
                    style={{ width: idx <= storyIdx ? '100%' : '0%' }}
                  />
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <ProfileAvatarBadge
                  avatarEmblemId={safeAvatarId}
                  displayName={target.displayName}
                  rankTier={target.rankTier || 2}
                  size="xs"
                />
                <div className="min-w-0">
                  <p className="text-xs font-black truncate">{target.displayName}</p>
                  <p className="text-[10px] font-bold text-white/80">
                    സ്റ്റോറി {storyIdx + 1}/{userStories.length}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSubView('menu');
                  onClose();
                }}
                className="w-8 h-8 rounded-full bg-black/30 hover:bg-black/45 inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="my-auto text-center space-y-3 px-3 pointer-events-none">
            <div className="text-6xl drop-shadow">{activeStory.emoji}</div>
            {activeStory.arabic && (
              <p className="text-xl font-black text-amber-100">
                <bdi dir="rtl" lang="ar">{activeStory.arabic}</bdi>
              </p>
            )}
            <h4 className="text-xl font-black leading-snug">{activeStory.headlineMl}</h4>
            <p className="text-xs font-bold text-white/90">{activeStory.sublineMl}</p>
          </div>

          <p className="text-center text-[10px] font-bold text-white/70">
            ← മുമ്പത്തേത് · അടുത്തത് →
          </p>
        </div>
      ) : (
        /* 3. MAIN 3-OPTION PROFILE TAP MENU */
        <div
          className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl bg-white border-2 border-slate-200 shadow-2xl overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="px-4 py-3.5 bg-gradient-to-r from-emerald-900 to-teal-800 text-white flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <ProfileAvatarBadge
                avatarEmblemId={safeAvatarId}
                displayName={target.displayName}
                rankTier={target.rankTier || 2}
                hasActiveStory={hasStory}
                size="sm"
              />
              <div className="min-w-0">
                <p className="text-sm font-black truncate">{target.displayName}</p>
                <p className="text-[10px] font-bold text-emerald-200 truncate">
                  {target.regionLabel || (hasStory ? '✨ പുതിയ സ്റ്റോറി ലഭ്യമാണ്' : 'പ്രൊഫൈൽ ഓപ്ഷനുകൾ')}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="അടയ്ക്കുക"
              className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 inline-flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-3.5 space-y-2">
            {/* Option 1: Go to Profile */}
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onClose();
                onGoToProfile(target);
              }}
              className="w-full min-h-[48px] px-3.5 rounded-2xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-950 flex items-center gap-3 text-left cursor-pointer transition-colors"
            >
              <span className="w-9 h-9 rounded-xl bg-emerald-700 text-white inline-flex items-center justify-center shrink-0">
                <User className="w-4 h-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-black">1. പ്രൊഫൈൽ കാണാം</p>
                <p className="text-[10px] font-semibold text-emerald-800">
                  പോസ്റ്റുകൾ, നേട്ടങ്ങൾ, സമ്മാനങ്ങൾ കാണുക
                </p>
              </div>
            </button>

            {/* Option 2: See Status / Story */}
            <button
              type="button"
              disabled={!hasStory}
              onClick={() => {
                sound.playClick();
                if (onViewStory && userStories.length > 0) {
                  onClose();
                  onViewStory(target, userStories);
                } else if (userStories.length > 0) {
                  setStoryIdx(0);
                  setSubView('story');
                }
              }}
              className={`w-full min-h-[48px] px-3.5 rounded-2xl border flex items-center gap-3 text-left transition-colors ${
                hasStory
                  ? 'bg-amber-50 hover:bg-amber-100 border-amber-300 text-amber-950 cursor-pointer'
                  : 'bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              <span
                className={`w-9 h-9 rounded-xl inline-flex items-center justify-center shrink-0 ${
                  hasStory
                    ? 'bg-gradient-to-tr from-emerald-500 to-amber-400 text-white'
                    : 'bg-slate-200 text-slate-400'
                }`}
              >
                <Sparkles className="w-4 h-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-black">
                  2. സ്റ്റാറ്റസ് / സ്റ്റോറി കാണാം{' '}
                  {hasStory && (
                    <span className="ml-1 px-1.5 py-0.5 rounded-full bg-emerald-600 text-white text-[9px]">
                      {userStories.length}
                    </span>
                  )}
                </p>
                <p className="text-[10px] font-semibold opacity-80">
                  {hasStory
                    ? '24 മണിക്കൂർ സജീവമായ സ്റ്റാറ്റസ് കാണുക'
                    : 'നിലവിൽ പുതിയ സ്റ്റാറ്റസ് ഇല്ല'}
                </p>
              </div>
            </button>

            {/* Option 3: See Profile Photo */}
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setSubView('photo');
              }}
              className="w-full min-h-[48px] px-3.5 rounded-2xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-950 flex items-center gap-3 text-left cursor-pointer transition-colors"
            >
              <span className="w-9 h-9 rounded-xl bg-sky-600 text-white inline-flex items-center justify-center shrink-0">
                <Eye className="w-4 h-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-black">3. പ്രൊഫൈൽ ഫോട്ടോ കാണാം</p>
                <p className="text-[10px] font-semibold text-sky-800">
                  വലുതായി കാണാം · എന്റെ പ്രൊഫൈൽ ആക്കാം · ഫോണിൽ സേവ് ചെയ്യാം
                </p>
              </div>
              {onUseAsMyProfilePhoto && !target.isSelf && (
                <Check className="w-4 h-4 text-sky-600 shrink-0" />
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
