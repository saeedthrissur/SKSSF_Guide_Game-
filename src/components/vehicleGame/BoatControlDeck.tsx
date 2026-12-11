import React from 'react';
import { Anchor, Camera, Compass, Fuel, Package, Sun, Volume2 } from 'lucide-react';

export interface BoatInputState {
  /** -1 (Full Reverse) to +1 (Full Forward) */
  throttle: number;
  /** -1 (Port/Left) to +1 (Starboard/Right) */
  rudder: number;
  anchored: boolean;
  spotlightOn: boolean;
}

export interface BoatControlDeckProps {
  boatInputRef: React.MutableRefObject<BoatInputState>;
  throttleUi: number;
  anchored: boolean;
  spotlightOn: boolean;
  fuelPct: number;
  cratesLoaded: number;
  maxCrates: number;
  cameraModeLabel: string;
  canLoadAtJetty: boolean;
  canDeliverAtHouse: boolean;
  deliverTargetLabel?: string;
  showSteering?: boolean;
  showThrottle?: boolean;
  showHorn?: boolean;
  showLights?: boolean;
  showBoatAux?: boolean;
  showCamera?: boolean;
  onSetThrottle: (val: number) => void;
  onToggleAnchor: () => void;
  onToggleSpotlight: () => void;
  onSoundHorn: () => void;
  onCycleCamera: () => void;
  onCrateAction: () => void;
}

export const BoatControlDeck: React.FC<BoatControlDeckProps> = ({
  boatInputRef,
  throttleUi,
  anchored,
  spotlightOn,
  fuelPct,
  cratesLoaded,
  maxCrates,
  cameraModeLabel,
  canLoadAtJetty,
  canDeliverAtHouse,
  deliverTargetLabel,
  showSteering = true,
  showThrottle = true,
  showHorn = true,
  showLights = false,
  showBoatAux = false,
  showCamera = true,
  onSetThrottle,
  onToggleAnchor,
  onToggleSpotlight,
  onSoundHorn,
  onCycleCamera,
  onCrateAction,
}) => {
  const setRudder = (dir: number) => {
    boatInputRef.current.rudder = dir;
  };

  const hasLeftUtilityButtons = showHorn || showLights || showBoatAux || showCamera;
  const showLeftCard = showSteering || hasLeftUtilityButtons;
  const showRightCard = showThrottle || canLoadAtJetty || canDeliverAtHouse;

  if (!showLeftCard && !showRightCard) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-3 z-30 flex items-end justify-between px-3 sm:px-5 gap-3">
      {/* LEFT: Marine Rudder Steering + Optional Utility Switches */}
      {showLeftCard ? (
        <div className="pointer-events-auto rounded-2xl bg-slate-950/88 border border-sky-400/35 p-2.5 text-white shadow-xl space-y-2 max-w-[46vw]">
          <div className="flex items-center justify-between gap-2 text-[10px] font-bold text-sky-300">
            <span className="inline-flex items-center gap-1">
              <Compass className="w-3.5 h-3.5" />
              <span>റഡർ</span>
            </span>
            <span className="inline-flex items-center gap-1 tabular-nums text-amber-300">
              <Fuel className="w-3 h-3" />
              <span>{Math.round(fuelPct)}%</span>
            </span>
          </div>

          {showSteering && (
            <div className="grid grid-cols-3 gap-1">
              <button
                type="button"
                onPointerDown={() => setRudder(1)}
                onPointerUp={() => setRudder(0)}
                onPointerLeave={() => setRudder(0)}
                onPointerCancel={() => setRudder(0)}
                className="min-h-[42px] px-2 rounded-xl bg-slate-800 hover:bg-sky-700 active:bg-sky-500 text-xs font-black cursor-pointer select-none"
              >
                ◀ ഇടത്
              </button>
              <button
                type="button"
                onClick={() => setRudder(0)}
                className="min-h-[42px] px-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-[11px] font-bold cursor-pointer"
              >
                നേരെ
              </button>
              <button
                type="button"
                onPointerDown={() => setRudder(-1)}
                onPointerUp={() => setRudder(0)}
                onPointerLeave={() => setRudder(0)}
                onPointerCancel={() => setRudder(0)}
                className="min-h-[42px] px-2 rounded-xl bg-slate-800 hover:bg-sky-700 active:bg-sky-500 text-xs font-black cursor-pointer select-none"
              >
                വലത് ▶
              </button>
            </div>
          )}

          {hasLeftUtilityButtons && (
            <div className="flex flex-wrap items-center gap-1">
              {showHorn && (
                <button
                  type="button"
                  onClick={onSoundHorn}
                  className="min-h-[34px] px-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5 text-amber-300" />
                  <span>ഹോൺ</span>
                </button>
              )}
              {showLights && (
                <button
                  type="button"
                  onClick={onToggleSpotlight}
                  className={`min-h-[34px] px-2 rounded-lg text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                    spotlightOn
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-slate-800 hover:bg-slate-700 text-white'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" />
                  <span>ലൈറ്റ്</span>
                </button>
              )}
              {showBoatAux && (
                <button
                  type="button"
                  onClick={onToggleAnchor}
                  className={`min-h-[34px] px-2 rounded-lg text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                    anchored
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-slate-800 hover:bg-slate-700 text-white'
                  }`}
                >
                  <Anchor className="w-3.5 h-3.5" />
                  <span>{anchored ? 'ആങ്കർ ON' : 'ആങ്കർ'}</span>
                </button>
              )}
              {showCamera && (
                <button
                  type="button"
                  onClick={onCycleCamera}
                  className="min-h-[34px] px-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5 text-sky-300" />
                  <span>{cameraModeLabel}</span>
                </button>
              )}
            </div>
          )}
        </div>
      ) : (
        <div />
      )}

      {/* RIGHT: Marine Throttle/Reverse Lever + Relief Crate Action */}
      {showRightCard ? (
        <div className="pointer-events-auto rounded-2xl bg-slate-950/88 border border-sky-400/35 p-2.5 text-white shadow-xl space-y-2 max-w-[48vw]">
          <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
            <span className="text-sky-300 inline-flex items-center gap-1">
              <Package className="w-3.5 h-3.5 text-amber-400" />
              <span>കിറ്റ്: {cratesLoaded}/{maxCrates}</span>
            </span>
            <span className="tabular-nums text-slate-300">
              {throttleUi > 0.05 ? 'FWD' : throttleUi < -0.05 ? 'REV' : 'N'}
            </span>
          </div>

          {showThrottle && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onSetThrottle(-0.7)}
                className={`min-h-[38px] px-2 rounded-lg text-xs font-black cursor-pointer ${
                  throttleUi < -0.1 ? 'bg-rose-500 text-white' : 'bg-slate-800 hover:bg-slate-700'
                }`}
              >
                REV
              </button>
              <input
                type="range"
                min={-1}
                max={1}
                step={0.1}
                value={throttleUi}
                onChange={(e) => onSetThrottle(parseFloat(e.target.value))}
                aria-label="Boat Throttle Lever"
                className="w-16 sm:w-24 accent-sky-400 cursor-pointer"
              />
              <button
                type="button"
                onClick={() => onSetThrottle(0)}
                className="min-h-[38px] px-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-xs font-black cursor-pointer"
              >
                N
              </button>
              <button
                type="button"
                onClick={() => onSetThrottle(1)}
                className={`min-h-[38px] px-2 rounded-lg text-xs font-black cursor-pointer ${
                  throttleUi > 0.1 ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 hover:bg-slate-700'
                }`}
              >
                FWD
              </button>
            </div>
          )}

          {(canLoadAtJetty || canDeliverAtHouse) && (
            <button
              type="button"
              onClick={onCrateAction}
              className="w-full min-h-[40px] px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black shadow-md cursor-pointer"
            >
              {canLoadAtJetty
                ? `📦 കിറ്റുകൾ കയറ്റൂ (${maxCrates}/${maxCrates})`
                : `📦 ${deliverTargetLabel || 'ഗ്രാമീണ വീട്'} — കിറ്റ് നൽകൂ`}
            </button>
          )}
        </div>
      ) : (
        <div />
      )}
    </div>
  );
};
