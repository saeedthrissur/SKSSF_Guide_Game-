import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Gamepad2, Info, RotateCcw, Sparkles } from 'lucide-react';
import { sound } from '../../audio/ui-sfx/sound';
import { narrator } from '../../audio/malayalam-narrator/narrator';
import { GameFullscreenShell } from '../../components/GameFullscreenShell';
import { scrollToActiveQuiz } from '../quizzes/LessonCheckQuiz';
import { getOfficialLogosForLesson } from '../../data/officialLogos';
import {
  AirplaneSicFlightGame,
  BalloonPopArcadeGame,
  GreenCampusSortGame,
  HelicopterRescueDropGame,
  OrganetChainGame,
  SargalayamSpotlightGame,
  TagoreHallPassGateGame,
  TrendCareerCompassGame,
} from './vehicle-arcade/NewVehicleArcadeGames';
import {
  FoodPackDeliverGame,
  MasjidCleanSweepGame,
  PaintRollerGame,
  PhotoCropEditGame,
  ScratchCleanBoardGame,
  StageSetupDragGame,
  TrophyGiftPackGame,
  UnitRoomDecorGame,
} from './hands-on/HandsOnSkssfGames';
import { CyberWingCyconFeedGame } from './cyber-cycon-feed/CyberWingCyconFeedGame';
import {
  IslamicLibraryShelfGame,
  MajlisAgendaNoticeGame,
  ProgramBudgetCheeraniGame,
  ProgramReviewReportGame,
  StadiumCleanupViqayaGame,
  StageBuildSequenceGame,
  WallWritingPaintGame,
} from './practical-games/SkssfPracticalGames';
import { TreeRainGardenGame } from './tree-rain-garden/TreeRainGardenGame';
import { RoadVehicleDriveGame } from './road-vehicle-drive/RoadVehicleDriveGame';
import { TrainStationVoyageGame } from './train-station-voyage/TrainStationVoyageGame';
import { CraneBuilderGame } from './crane-builder/CraneBuilderGame';
import { FlagRopeHoistGame } from './flag-rope-hoist/FlagRopeHoistGame';
import { ShipHarborSailGame } from './ship-harbor-sail/ShipHarborSailGame';
import { BalloonClimbGame } from './balloon-climb/BalloonClimbGame';
import { CyberGuardArcadeGame } from './cyber-guard-arcade/CyberGuardArcadeGame';
import { SCENE_GAME_CONFIGS } from './scene-configs/sceneGameConfigs';
import type { MiniGameLessonKey, SceneGameConfig } from './scene-configs/types';

export type { MiniGameLessonKey } from './scene-configs/types';

/* ============================================================================
 * MANDATORY ANIMATED LESSON GAME WRAPPER (NO SKIP / NO OPTIONAL LABEL!)
 * ========================================================================== */
export interface OptionalLessonMiniGameProps {
  lessonKey: MiniGameLessonKey;
  onAwardXp: (amount: number, actionId: string) => void;
  onComplete?: () => void;
  isCompleted?: boolean;
  defaultOpen?: boolean;
}

const SceneGameRunner: React.FC<{
  lessonKey: MiniGameLessonKey;
  config: SceneGameConfig;
  onAwardXp: (amount: number, actionId: string) => void;
  onComplete?: () => void;
  externalCompleted: boolean;
}> = ({ lessonKey, config, onAwardXp, onComplete, externalCompleted }) => {
  const [completed, setCompleted] = useState(externalCompleted);
  const [resetSignal, setResetSignal] = useState(0);
  const [showInfo, setShowInfo] = useState(false);

  useEffect(() => {
    setCompleted(externalCompleted);
    setShowInfo(false);
  }, [externalCompleted, lessonKey]);

  const handleWin = () => {
    if (!completed) {
      setCompleted(true);
      sound.playHoist();
      onAwardXp(25, `scene_game_${lessonKey}`);
      onComplete?.();
      narrator.speak(config.doneMessage, config.title);
    }
  };

  const handleReplay = () => {
    sound.playClick();
    setResetSignal((k) => k + 1);
  };

  const wingLogos = getOfficialLogosForLesson(lessonKey);

  return (
    <GameFullscreenShell
      title={config.title}
      isGameDone={completed}
      onSkipGame={onComplete}
    >
      <div
        className={`rounded-2xl border-2 shadow-sm overflow-hidden ${
          completed
            ? 'border-emerald-400 bg-gradient-to-br from-emerald-50/90 via-white to-amber-50/60'
            : 'border-amber-400 bg-gradient-to-br from-amber-50/95 via-white to-sky-50/70'
        }`}
      >
        {/* Minimal Icon-Only Game Strip + Official Wing Logo */}
        <div className="px-3 py-1.5 bg-gradient-to-r from-emerald-900 via-teal-900 to-emerald-950 text-white flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setShowInfo((v) => !v);
              }}
              aria-label="വിവരം"
              className="w-7 h-7 rounded-lg bg-amber-400 text-slate-950 flex items-center justify-center shrink-0 shadow-xs"
            >
              <Gamepad2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setShowInfo((v) => !v);
              }}
              aria-label="സഹായം"
              className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                showInfo ? 'bg-white text-emerald-950' : 'bg-white/15 hover:bg-white/25 text-amber-200'
              }`}
            >
              <Info className="w-4 h-4" />
            </button>
            {wingLogos.slice(0, 2).map((logo) => (
              <div
                key={logo.id}
                className="h-7 px-1.5 rounded-lg bg-white border border-emerald-200 flex items-center justify-center shrink-0 shadow-xs"
                title={logo.label}
              >
                <img
                  src={logo.src}
                  alt={logo.label}
                  className="h-5 w-auto max-w-[68px] object-contain"
                />
              </div>
            ))}
            {completed && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-600/80 text-white text-xs font-extrabold shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5" /> +25
              </span>
            )}
          </div>

          {completed && (
            <button
              type="button"
              onClick={handleReplay}
              aria-label="വീണ്ടും കളിക്കാം"
              className="w-7 h-7 rounded-lg bg-white/15 hover:bg-white/25 text-white flex items-center justify-center shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {showInfo && (
          <div className="px-3.5 py-2 bg-emerald-950/95 text-emerald-100 border-b border-emerald-800 space-y-0.5">
            <p className="text-xs font-extrabold text-amber-300 leading-snug">{config.title}</p>
            <p className="text-[11px] font-semibold leading-snug">{config.subtitle}</p>
          </div>
        )}

        <div className="p-2.5 sm:p-3 space-y-2.5 text-slate-900">
          {config.engine === 'tree_rain_garden' && (
            <TreeRainGardenGame
              config={config}
              onWin={handleWin}
              resetSignal={resetSignal}
              enableSpotlightTutorial={lessonKey === 'p0_creator'}
            />
          )}
          {config.engine === 'road_vehicle_drive' && (
            <RoadVehicleDriveGame config={config} onWin={handleWin} resetSignal={resetSignal} />
          )}
          {config.engine === 'train_station_voyage' && (
            <TrainStationVoyageGame config={config} onWin={handleWin} resetSignal={resetSignal} />
          )}
          {config.engine === 'mosque_crane_builder' && (
            <CraneBuilderGame config={config} onWin={handleWin} resetSignal={resetSignal} />
          )}
          {config.engine === 'flag_rope_hoist' && (
            <FlagRopeHoistGame config={config} onWin={handleWin} resetSignal={resetSignal} />
          )}
          {config.engine === 'ship_harbor_sail' && (
            <ShipHarborSailGame config={config} onWin={handleWin} resetSignal={resetSignal} />
          )}
          {config.engine === 'balloon_altitude_climb' && (
            <BalloonClimbGame config={config} onWin={handleWin} resetSignal={resetSignal} />
          )}
          {config.engine === 'cyber_shield_arcade' && (
            <CyberGuardArcadeGame config={config} onWin={handleWin} resetSignal={resetSignal} />
          )}
          {config.engine === 'airplane_sic_flight' && (
            <AirplaneSicFlightGame config={config} onWin={handleWin} resetSignal={resetSignal} />
          )}
          {config.engine === 'helicopter_rescue_drop' && (
            <HelicopterRescueDropGame config={config} onWin={handleWin} resetSignal={resetSignal} />
          )}
          {config.engine === 'balloon_pop_arcade' && (
            <BalloonPopArcadeGame config={config} onWin={handleWin} resetSignal={resetSignal} />
          )}
          {config.engine === 'tagore_hall_pass_gate' && (
            <TagoreHallPassGateGame config={config} onWin={handleWin} resetSignal={resetSignal} />
          )}
          {config.engine === 'trend_career_compass' && (
            <TrendCareerCompassGame config={config} onWin={handleWin} resetSignal={resetSignal} />
          )}
          {config.engine === 'green_campus_sort' && (
            <GreenCampusSortGame config={config} onWin={handleWin} resetSignal={resetSignal} />
          )}
          {config.engine === 'organet_chain_connect' && (
            <OrganetChainGame config={config} onWin={handleWin} resetSignal={resetSignal} />
          )}
          {config.engine === 'sargalayam_spotlight' && (
            <SargalayamSpotlightGame config={config} onWin={handleWin} resetSignal={resetSignal} />
          )}

          {completed && (
            <div className="p-2.5 rounded-xl bg-gradient-to-r from-emerald-800 via-teal-800 to-emerald-900 text-white border border-amber-300 flex flex-wrap items-center justify-between gap-2 shadow-sm">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-300">
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>🎉 +25 XP</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  sound.unlockAudio();
                  sound.playClick();
                  window.dispatchEvent(new CustomEvent('skssf:go-to-study'));
                  window.setTimeout(() => scrollToActiveQuiz(), 160);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                <span>📖 പാഠത്തിലേക്ക് · ക്വിസ്</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </GameFullscreenShell>
  );
};

export const OptionalLessonMiniGame: React.FC<OptionalLessonMiniGameProps> = ({
  lessonKey,
  onAwardXp,
  onComplete,
  isCompleted: externalCompleted = false,
}) => {
  // 7 Authentic Kerala SKSSF Practical Games (POV Lessons)
  if (lessonKey === 'pov_1') {
    const title = '📚 ഇസ്‌ലാമിക ലൈബ്രറി അദബ് — പുസ്തകങ്ങൾ ക്രമത്തിൽ അടുക്കാം!';
    return (
      <GameFullscreenShell title={title} isGameDone={externalCompleted} onSkipGame={onComplete}>
        <IslamicLibraryShelfGame
          xpKey="pov_1_library"
          onAwardXp={onAwardXp}
          onComplete={onComplete}
          isCompleted={externalCompleted}
        />
      </GameFullscreenShell>
    );
  }
  if (lessonKey === 'pov_2') {
    const title = '📜 മജ്‌ലിസുന്നൂർ അജണ്ടയും നോട്ടീസും തയ്യാറാക്കാം!';
    return (
      <GameFullscreenShell title={title} isGameDone={externalCompleted} onSkipGame={onComplete}>
        <MajlisAgendaNoticeGame
          xpKey="pov_2_majlis_notice"
          onAwardXp={onAwardXp}
          onComplete={onComplete}
          isCompleted={externalCompleted}
        />
      </GameFullscreenShell>
    );
  }
  if (lessonKey === 'pov_3') {
    const title = '🖌️ സമ്മേളന ചുമരിലെഴുത്ത് (Wall Writing)!';
    return (
      <GameFullscreenShell
        title={title}
        subtitle="അനുവാദമുള്ള ചുമരിൽ 5 ഭാഗങ്ങൾക്കും ചേരുന്ന നിറം തിരഞ്ഞെടുത്ത് പെയിന്റ് ചെയ്യൂ — തെറ്റായ നിറമോ സ്വകാര്യ ഗേറ്റിൽ തട്ടലോ സമയം തീരലോ കവചം തകർക്കും!"
        isGameDone={externalCompleted}
        onSkipGame={onComplete}
      >
        <WallWritingPaintGame
          xpKey="pov_3_wall_writing"
          onAwardXp={onAwardXp}
          onComplete={onComplete}
          isCompleted={externalCompleted}
        />
      </GameFullscreenShell>
    );
  }
  if (lessonKey === 'pov_4') {
    const title = '🏗️ സമ്മേളന സ്റ്റേജ് നിർമ്മാണം (7 ഘട്ടങ്ങൾ)!';
    return (
      <GameFullscreenShell
        title={title}
        subtitle="കലക്കിവെച്ച ഭാഗങ്ങളിൽ നിന്ന് 30 സെക്കൻഡിനുള്ളിൽ തറ മുതൽ പ്രസംഗപീഠം വരെ ശരിയായ ക്രമത്തിൽ തിരഞ്ഞെടുക്കൂ! അപകട വസ്തുക്കളും തെറ്റായ ക്രമവും കവചം തകർക്കും."
        isGameDone={externalCompleted}
        onSkipGame={onComplete}
      >
        <StageBuildSequenceGame
          xpKey="pov_4_stage_build"
          onAwardXp={onAwardXp}
          onComplete={onComplete}
          isCompleted={externalCompleted}
        />
      </GameFullscreenShell>
    );
  }
  if (lessonKey === 'pov_6') {
    const title = '💰 വരവ്–ചെലവ്–നീക്കിയിരിപ്പും ചീരണി വിതരണവും!';
    return (
      <GameFullscreenShell title={title} isGameDone={externalCompleted} onSkipGame={onComplete}>
        <ProgramBudgetCheeraniGame
          xpKey="pov_6_budget_cheerani"
          onAwardXp={onAwardXp}
          onComplete={onComplete}
          isCompleted={externalCompleted}
        />
      </GameFullscreenShell>
    );
  }
  if (lessonKey === 'pov_7') {
    const title = '🏟️ പരിപാടിക്ക് ശേഷം സ്റ്റേഡിയം ശുചീകരണം (വിഖായ)!';
    return (
      <GameFullscreenShell title={title} isGameDone={externalCompleted} onSkipGame={onComplete}>
        <StadiumCleanupViqayaGame
          xpKey="pov_7_stadium_cleanup"
          onAwardXp={onAwardXp}
          onComplete={onComplete}
          isCompleted={externalCompleted}
        />
      </GameFullscreenShell>
    );
  }
  if (lessonKey === 'pov_8') {
    const title = '📋 പരിപാടി അവലോകന റിപ്പോർട്ട് തയ്യാറാക്കാം!';
    return (
      <GameFullscreenShell title={title} isGameDone={externalCompleted} onSkipGame={onComplete}>
        <ProgramReviewReportGame
          xpKey="pov_8_review_report"
          onAwardXp={onAwardXp}
          onComplete={onComplete}
          isCompleted={externalCompleted}
        />
      </GameFullscreenShell>
    );
  }

  // Route dedicated tactile Drag-and-Drop / Scratch-Clean / Welcome Arch Painting / Stage / Room / Food / Photo-Crop / Trophy games
  if (lessonKey === 'p1') {
    const title = '🎨 സമ്മേളന സ്വാഗത കമാനം പെയിന്റ് ചെയ്യാം!';
    return (
      <GameFullscreenShell title={title} isGameDone={externalCompleted} onSkipGame={onComplete}>
        <PaintRollerGame
          xpKey="p1_paint"
          title={title}
          subtitle="ഇഷ്ടമുള്ള നിറങ്ങൾ തിരഞ്ഞെടുത്ത് സമ്മേളന നഗരിയിലേക്കുള്ള സ്വാഗത കമാനത്തിന്റെ 6 ഭാഗങ്ങളും മനോഹരമായി പെയിന്റ് ചെയ്യൂ!"
          onAwardXp={onAwardXp}
          onComplete={onComplete}
          isCompleted={externalCompleted}
        />
      </GameFullscreenShell>
    );
  }
  if (lessonKey === 'p3') {
    const title = '🧽 1951 SKIMVB മദ്രസാ ബോർഡ് (11,000+ മദ്രസകൾ · അൽബിർ · SNEC) സ്ക്രാച്ച് & ക്ലീൻ!';
    return (
      <GameFullscreenShell title={title} isGameDone={externalCompleted} onSkipGame={onComplete}>
        <ScratchCleanBoardGame
          xpKey="p3_scratch_board"
          title={title}
          subtitle="വിരൽ / മൗസ് കൊണ്ട് ബോർഡിലെ പൊടി ഉരച്ചു കളഞ്ഞ് 1951 SKIMVB, 1989 SKSSF, 1993 SKSBV വിവരങ്ങൾ തെളിയിക്കൂ!"
          onAwardXp={onAwardXp}
          onComplete={onComplete}
          isCompleted={externalCompleted}
        />
      </GameFullscreenShell>
    );
  }
  if (lessonKey === 'storyboard') {
    const title = '📱 SKSSF സൈബർ വിംഗ് (സൈകോൺ) — ലൈവ് ഫീഡ് മോഡറേറ്റർ!';
    const subtitle =
      'നല്ല സൈകോൺ / SKICR / സഹചാരി പോസ്റ്റുകൾ പബ്ലിഷ് (➡️) ചെയ്യൂ, വ്യാജ വാർത്തകളും പ്രകോപന തർക്കങ്ങളും ബ്ലോക്ക് (⬅️) ചെയ്യൂ! തെറ്റായ തീരുമാനമോ സമയം തീരലോ വ്യാജ സ്പാം ആക്രമണമോ സുരക്ഷാ പോയിന്റ് കുറയ്ക്കും.';
    return (
      <GameFullscreenShell
        title={title}
        subtitle={subtitle}
        isGameDone={externalCompleted}
        onSkipGame={onComplete}
      >
        <CyberWingCyconFeedGame
          xpKey="storyboard_posters"
          title={title}
          subtitle={subtitle}
          onAwardXp={onAwardXp}
          onComplete={onComplete}
          isCompleted={externalCompleted}
        />
      </GameFullscreenShell>
    );
  }
  if (lessonKey === 'l1_cosmic') {
    const title = '🏆 അൽബിർ കിഡ്‌സ് ഫെസ്റ്റ് (Albirr) & SKSBV മജ്‌ലിസുൽ മആരിഫ് ട്രോഫി, ഗിഫ്റ്റ് & സ്ക്രാച്ച്!';
    return (
      <GameFullscreenShell title={title} isGameDone={externalCompleted} onSkipGame={onComplete}>
        <TrophyGiftPackGame
          xpKey="l1_trophy_gift"
          title={title}
          subtitle="അൽബിർ & SKSBV മദ്രസാ വിജയികൾക്കുള്ള ട്രോഫികളിൽ സ്റ്റിക്കർ ഒട്ടിച്ചും സമ്മാനപ്പൊതിയിൽ റിബ്ബൺ കെട്ടിയും സ്വർണ്ണ കാർഡ് സ്ക്രാച്ച് ചെയ്യൂ!"
          onAwardXp={onAwardXp}
          onComplete={onComplete}
          isCompleted={externalCompleted}
        />
      </GameFullscreenShell>
    );
  }
  if (lessonKey === 'l2_election_roles') {
    const title = '🎙️ SKSSF സമ്മേളന & സർഗലയം (Sargalayam) വേദി ക്രമീകരണം!';
    return (
      <GameFullscreenShell title={title} isGameDone={externalCompleted} onSkipGame={onComplete}>
        <StageSetupDragGame
          xpKey="l2_stage_setup"
          title={title}
          subtitle="കസേരകൾ വരിയായി അടുക്കിയും SKSSF സർഗലയം ബാനർ ഒട്ടിച്ചും പോഡിയത്തിൽ മൈക്ക് ശരിയാക്കിയും വേദി ഒരുക്കൂ!"
          onAwardXp={onAwardXp}
          onComplete={onComplete}
          isCompleted={externalCompleted}
        />
      </GameFullscreenShell>
    );
  }
  if (lessonKey === 'l2_centres') {
    const title = '🧹 വിഖായ പള്ളി & ഇസ്‌ലാമിക് സെന്റർ മുറ്റം വൃത്തിയാക്കാം!';
    return (
      <GameFullscreenShell title={title} isGameDone={externalCompleted} onSkipGame={onComplete}>
        <MasjidCleanSweepGame
          xpKey="l2_masjid_clean"
          title={title}
          subtitle="മുറ്റത്ത് വീണ ഇലകളും മാലിന്യങ്ങളും വിഖായ ഗ്രീൻ ബിന്നിലേക്ക് വലിച്ചിടൂ അല്ലെങ്കിൽ തൊട്ട് വൃത്തിയാക്കൂ!"
          onAwardXp={onAwardXp}
          onComplete={onComplete}
          isCompleted={externalCompleted}
        />
      </GameFullscreenShell>
    );
  }
  // l2_dawa_age now routes cleanly to SCENE_GAME_CONFIGS.l2_dawa_age (BalloonPopArcadeGame!) so it is no longer a PosterWallStickGame clone.
  if (lessonKey === 'l2_dawa_lanterns') {
    const title = '🏠 എസ്കെഎസ്എസ്എഫ് ഓഫീസ്, സഹചാരി & സത്യധാര ലൈബ്രറി റൂം ഒരുക്കാം!';
    return (
      <GameFullscreenShell title={title} isGameDone={externalCompleted} onSkipGame={onComplete}>
        <UnitRoomDecorGame
          xpKey="l2_unit_room"
          title={title}
          subtitle="SKSSF കൊടി സ്റ്റാൻഡ്, നോട്ടീസ് ബോർഡ്, സത്യധാര ലൈബ്രറി, മേശ, ക്ലോക്ക് എന്നിവ വലിച്ചിട്ട് ഓഫീസ് ഒരുക്കൂ!"
          onAwardXp={onAwardXp}
          onComplete={onComplete}
          isCompleted={externalCompleted}
        />
      </GameFullscreenShell>
    );
  }
  if (lessonKey === 'l2_vault') {
    const title = '📸 SKSSF മീഡിയ & സൈബർ വിംഗ് (സുപ്രഭാതം · സത്യധാര) ഫോട്ടോ സ്റ്റുഡിയോ!';
    return (
      <GameFullscreenShell title={title} isGameDone={externalCompleted} onSkipGame={onComplete}>
        <PhotoCropEditGame
          xpKey="l2_photo_studio"
          title={title}
          subtitle="സുപ്രഭാതം & സത്യധാര റിപ്പോർട്ടിനായി ക്യാമറ ഫോക്കസ് ചെയ്ത് ഫോട്ടോ എടുക്കൂ, ശേഷം ക്രോപ്പ് ചെയ്ത് എഡിറ്റ് ചെയ്ത് സേവ് ചെയ്യൂ!"
          onAwardXp={onAwardXp}
          onComplete={onComplete}
          isCompleted={externalCompleted}
        />
      </GameFullscreenShell>
    );
  }
  if (lessonKey === 'l3_scrolls') {
    const title = '🍱 സഹചാരി റിലീഫ് സെൽ & വിഖായ ഭക്ഷണ/കരുതൽ പാക്ക് വിതരണം!';
    return (
      <GameFullscreenShell title={title} isGameDone={externalCompleted} onSkipGame={onComplete}>
        <FoodPackDeliverGame
          xpKey="l3_food_pack"
          title={title}
          subtitle="ഭക്ഷണപ്പൊതിയും വെള്ളവും ഈത്തപ്പഴവും സഹചാരി ബോക്സിലേക്ക് വലിച്ചിട്ട് പാക്ക് ചെയ്ത് 3 കുടുംബങ്ങൾക്ക് എത്തിക്കൂ!"
          onAwardXp={onAwardXp}
          onComplete={onComplete}
          isCompleted={externalCompleted}
        />
      </GameFullscreenShell>
    );
  }

  const config = SCENE_GAME_CONFIGS[lessonKey as keyof typeof SCENE_GAME_CONFIGS];

  if (!config) return null;

  return (
    <SceneGameRunner
      lessonKey={lessonKey}
      config={config}
      onAwardXp={onAwardXp}
      onComplete={onComplete}
      externalCompleted={externalCompleted}
    />
  );
};
