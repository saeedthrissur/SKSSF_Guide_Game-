import React from 'react';
import { ArrowLeft, Award, BookOpen, Compass, Sparkles } from 'lucide-react';
import { sound } from '../../audio/ui-sfx/sound';
import { VEHICLE_MISSIONS, type CityWorldMissionId } from '../../data/cityVehicleMissions';
import { MISSION_PROGRESSION_ORDER } from '../../utils/mahalluLoopRoute';
import type { CommunityPeerProfile } from '../../utils/communityPeersEngine';
import { ProfileAvatarBadge } from '../../utils/profileAvatar';
import { GameDefeatBurstOverlay } from '../../components/GameLivesHud';

export interface SimulationRivalStanding {
  id: string;
  label: string;
  coveragePct: number;
  colorHex: string;
  peer?: CommunityPeerProfile;
}

interface SimulationVictoryOverlayProps {
  failed: boolean;
  freeRoam: boolean;
  campaignMode?: string;
  wrongMsg: string | null;
  handleRetryDrive: () => void;
  quickTimeUpModal: boolean;
  isQuickMode: boolean;
  missionDone: boolean;
  isRaceMode: boolean;
  setQuickTimeUpModal: React.Dispatch<React.SetStateAction<boolean>>;
  setQuickTimeLeft: React.Dispatch<React.SetStateAction<number>>;
  onDriveComplete: () => void;
  activeQuickMission?: CityWorldMissionId | null;
  playerDisplayName?: string;
  coveragePct: number;
  driveScore: number;
  rivalPositionsUi: SimulationRivalStanding[];
  driverBonusXp: number;
  mistakes: number;
  quickPlayerCount: number;
  quickConnectionMode: string;
  isGardenMode: boolean;
  allowFreeRoam: boolean;
  onInspectPeer?: (peer: CommunityPeerProfile) => void;
  onOpenChatPeer?: (peer: CommunityPeerProfile) => void;
  onProceedNext?: () => void;
  onSelectNextMission?: (missionId: CityWorldMissionId) => void;
  onLaunchStoryMode?: () => void;
  onEnterFreeRoam: () => void;
  onExitQuickMode?: () => void;
  onOpenBadgeStudio?: (badgeId: string) => void;
}

export const SimulationVictoryOverlay: React.FC<SimulationVictoryOverlayProps> = ({
  failed,
  freeRoam,
  campaignMode,
  wrongMsg,
  handleRetryDrive,
  quickTimeUpModal,
  isQuickMode,
  missionDone,
  isRaceMode,
  setQuickTimeUpModal,
  setQuickTimeLeft,
  onDriveComplete,
  activeQuickMission,
  playerDisplayName,
  coveragePct,
  driveScore,
  rivalPositionsUi,
  driverBonusXp,
  mistakes,
  quickPlayerCount,
  quickConnectionMode,
  isGardenMode,
  allowFreeRoam,
  onInspectPeer,
  onOpenChatPeer,
  onProceedNext,
  onSelectNextMission,
  onLaunchStoryMode,
  onEnterFreeRoam,
  onExitQuickMode,
  onOpenBadgeStudio,
}) => (
  <>
    {/* IN-SCREEN DEFEAT OVERLAY (Strictly never shown in Free Roam!) */}
    {failed && !freeRoam && campaignMode !== 'free_roam' && (
      <div className="absolute inset-x-3 bottom-3 z-30 max-w-lg mx-auto">
        <GameDefeatBurstOverlay
          title="വീണ്ടും ശ്രമിക്കാം"
          reason={wrongMsg || 'വാഹന ഫിറ്റ്നസ് പോയിന്റുകൾ തീർന്നു — ശ്രദ്ധയോടെ ഒരിക്കൽ കൂടി പൂർത്തിയാക്കാം.'}
          onRetry={handleRetryDrive}
          overlay={false}
        />
      </div>
    )}

    {/* QUICK MODE NON-PUNISHING +1 MINUTE EXTRA TIME MODAL */}
    {quickTimeUpModal && isQuickMode && !missionDone && !freeRoam && campaignMode !== 'free_roam' && (
      <div className="absolute inset-0 z-40 bg-slate-950/75 flex items-center justify-center p-4">
        <div className="w-full max-w-sm rounded-2xl bg-emerald-950 border-2 border-amber-400 p-5 text-white space-y-3 shadow-2xl text-center">
          <p className="text-base font-black text-amber-300">⏱️ 5 മിനിറ്റ് പൂർത്തിയായി!</p>
          <p className="text-xs font-semibold text-emerald-100">
            {isRaceMode
              ? 'ഇപ്പോഴത്തെ മത്സര ഫലം കാണണോ അതോ +1 മിനിറ്റ് കൂടി കളിക്കണോ?'
              : 'സാരമില്ല — നിങ്ങളുടെ പുരോഗതി സുരക്ഷിതമാണ്. അധിക സമയം എടുത്ത് ഈ മിഷൻ പൂർത്തിയാക്കാം!'}
          </p>
          <div className="flex flex-col gap-2 pt-1">
            {isRaceMode && (
              <button
                type="button"
                onClick={() => {
                  sound.playSuccess(2);
                  setQuickTimeUpModal(false);
                  onDriveComplete();
                }}
                className="w-full py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black cursor-pointer"
              >
                🏆 ഫലം കാണൂ (1st / 2nd / 3rd) →
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                sound.playSuccess(2);
                setQuickTimeLeft(60);
                setQuickTimeUpModal(false);
              }}
              className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer"
            >
              +1 മിനിറ്റ് അധിക സമയം എടുക്കാം →
            </button>
            <button
              type="button"
              onClick={handleRetryDrive}
              className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
            >
              വീണ്ടും തുടങ്ങാം
            </button>
          </div>
        </div>
      </div>
    )}

    {/* IN-SCREEN VICTORY / RACE STANDINGS OVERLAY */}
    {missionDone && !freeRoam && (
      <div className="absolute inset-x-3 bottom-3 z-30 max-w-2xl mx-auto p-3.5 rounded-2xl bg-emerald-950/98 text-white border-2 border-amber-300 shadow-2xl space-y-2.5 max-h-[84%] overflow-y-auto">
        {isRaceMode ? (
          (() => {
            const vmXp = activeQuickMission ? VEHICLE_MISSIONS[activeQuickMission].rewardXp : 60;
            const rows = [
              {
                id: 'self',
                isSelf: true,
                name: playerDisplayName?.trim() || 'നിങ്ങൾ',
                coveragePct,
                marks: Math.round(coveragePct * 12 + driveScore),
                colorHex: '#10B981',
                peer: undefined as CommunityPeerProfile | undefined,
              },
              ...rivalPositionsUi.map((rv) => ({
                id: rv.id,
                isSelf: false,
                name: rv.label,
                coveragePct: rv.coveragePct,
                marks: Math.round(rv.coveragePct * 12 + 80),
                colorHex: rv.colorHex,
                peer: rv.peer,
              })),
            ].sort((a, b) => {
              if (b.coveragePct !== a.coveragePct) return b.coveragePct - a.coveragePct;
              return a.isSelf ? -1 : b.isSelf ? 1 : 0;
            });

            const rankBadges = ['🥇 1st', '🥈 2nd', '🥉 3rd', '4th'];
            const rankCoins = [30, 20, 15, 10];
            const rankBonusXp = [40, 25, 15, 10];

            const exitFsThen = (fn: () => void) => {
              if (typeof document !== 'undefined' && document.fullscreenElement) {
                document.exitFullscreen?.().catch(() => {});
              }
              fn();
            };

            return (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-800/80 pb-2">
                  <span className="text-xs sm:text-sm font-black text-amber-300 inline-flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 shrink-0" />
                    <span>
                      🏆 {quickPlayerCount}P {quickConnectionMode === 'online' ? 'ഓൺലൈൻ' : 'മത്സരാർത്ഥി'} മത്സര ഫലം
                    </span>
                  </span>
                  <span className="text-[11px] font-bold text-emerald-200">
                    {activeQuickMission ? VEHICLE_MISSIONS[activeQuickMission].nameMl : 'മഹല്ല് റേസ്'}
                  </span>
                </div>

                <div className="space-y-1.5">
                  {rows.map((row, idx) => {
                    const earnedXp = row.isSelf
                      ? vmXp + driverBonusXp + (rankBonusXp[idx] ?? 10)
                      : Math.round(vmXp + row.coveragePct * 1.1 + (rankBonusXp[idx] ?? 10));
                    const earnedCoins = rankCoins[idx] ?? 10;
                    return (
                      <div
                        key={row.id}
                        className={`rounded-xl px-2.5 py-2 border flex flex-wrap items-center justify-between gap-2 ${
                          row.isSelf
                            ? 'bg-emerald-900/90 border-amber-300/85'
                            : 'bg-slate-900/80 border-slate-700/80'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-xs font-black text-amber-300 w-11 shrink-0 tabular-nums">
                            {rankBadges[idx] ?? `${idx + 1}th`}
                          </span>
                          {row.peer ? (
                            <ProfileAvatarBadge
                              avatarEmblemId={row.peer.avatarEmblemId}
                              displayName={row.peer.displayName}
                              rankTier={row.peer.rankTier}
                              size="xs"
                            />
                          ) : (
                            <span
                              className="w-6 h-6 rounded-full border border-white/70 shrink-0"
                              style={{ backgroundColor: row.colorHex }}
                            />
                          )}
                          <div className="min-w-0">
                            <p className="text-xs font-black text-white truncate">
                              {row.name} {row.isSelf ? '(നിങ്ങൾ)' : ''}
                            </p>
                            <p className="text-[10px] font-bold text-emerald-200 tabular-nums">
                              റോഡ് {row.coveragePct}% · മാർക്ക് {row.marks} · +{earnedXp} XP · 🪙 {earnedCoins}
                            </p>
                          </div>
                        </div>

                        {row.peer && (onInspectPeer || onOpenChatPeer) && (
                          <div className="flex items-center gap-1.5 shrink-0">
                            {onInspectPeer && (
                              <button
                                type="button"
                                onClick={() => {
                                  sound.playClick();
                                  exitFsThen(() => onInspectPeer(row.peer!));
                                }}
                                className="px-2.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[10px] font-black cursor-pointer whitespace-nowrap"
                              >
                                പ്രൊഫൈൽ / +ഫ്രണ്ട്
                              </button>
                            )}
                            {onOpenChatPeer && (
                              <button
                                type="button"
                                onClick={() => {
                                  sound.playClick();
                                  exitFsThen(() => onOpenChatPeer(row.peer!));
                                }}
                                className="px-2.5 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-[10px] font-black cursor-pointer whitespace-nowrap"
                              >
                                💬 ചാറ്റ്
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs sm:text-sm font-extrabold text-amber-300 inline-flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 shrink-0" />
              {isQuickMode && activeQuickMission
                ? `🎉 ${VEHICLE_MISSIONS[activeQuickMission].nameMl} മിഷൻ വിജയിച്ചു! +${
                    VEHICLE_MISSIONS[activeQuickMission].rewardXp
                  } XP + ${driverBonusXp} മാതൃകാ ഡ്രൈവർ ബോണസ് XP`
                : mistakes === 0
                ? '✨ തെറ്റില്ലാത്ത ഡ്രൈവിംഗ് ബോണസ്! +75 XP · +40 Silver · +2 Gold'
                : 'പ്രധാന മഹല്ല് പ്രചാരണം വിജയകരം · +50 XP'}
            </span>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          {!isQuickMode && (
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                if (typeof document !== 'undefined' && document.fullscreenElement) {
                  document.exitFullscreen?.().catch(() => {});
                }
                if (onProceedNext) {
                  onProceedNext();
                } else {
                  window.dispatchEvent(new CustomEvent('skssf:go-to-study'));
                }
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer shadow-md"
            >
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>പാഠത്തിലേക്ക് പോകാം & ക്വിസ് →</span>
            </button>
          )}
          {isQuickMode && onSelectNextMission && activeQuickMission && (() => {
            const curIdx = MISSION_PROGRESSION_ORDER.indexOf(
              activeQuickMission as (typeof MISSION_PROGRESSION_ORDER)[number]
            );
            const nextMissionId =
              MISSION_PROGRESSION_ORDER[
                curIdx >= 0 ? (curIdx + 1) % MISSION_PROGRESSION_ORDER.length : 0
              ];
            const nextVm = VEHICLE_MISSIONS[nextMissionId];
            return (
              <button
                type="button"
                onClick={() => onSelectNextMission(nextMissionId)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer shadow-md"
              >
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>അടുത്ത മിഷൻ: {nextVm.emoji} {nextVm.nameMl} →</span>
              </button>
            );
          })()}
          {isQuickMode && onLaunchStoryMode && (
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onLaunchStoryMode();
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-emerald-50 text-emerald-950 text-xs font-black cursor-pointer shadow-md"
            >
              <BookOpen className="w-4 h-4 shrink-0" /> സ്റ്റോറി മോഡിൽ കഥ വായിക്കാം →
            </button>
          )}
          {allowFreeRoam && !isGardenMode && (
            <button
              type="button"
              onClick={onEnterFreeRoam}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5 shrink-0" /> ഗേറ്റ് തുറന്ന് ഫ്രീ റോം (മഹല്ലിൽ കറങ്ങാം)
            </button>
          )}
          {isQuickMode && onExitQuickMode && (
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onExitQuickMode();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-extrabold cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" /> ക്വിക്ക് ഗെയിം ഹബ്ബ്
            </button>
          )}
          {!isQuickMode && !isGardenMode && onOpenBadgeStudio && (
            <button
              type="button"
              onClick={() => {
                sound.playSuccess();
                if (typeof document !== 'undefined' && document.fullscreenElement) {
                  document.exitFullscreen?.().catch(() => {});
                }
                onOpenBadgeStudio('jeep_starter');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-amber-400/60 text-amber-300 text-xs font-extrabold cursor-pointer"
            >
              <Award className="w-4 h-4 shrink-0" /> ബാഡ്ജ്
            </button>
          )}
        </div>
      </div>
    )}
  </>
);
