import React, { useRef, useState } from 'react';
import {
  ArrowUp,
  Droplets,
  Flashlight,
  Footprints,
  Lock,
  LockOpen,
  MapPin,
  MousePointer2,
  Sliders,
  Umbrella,
} from 'lucide-react';

export interface OnFootJoystickVector {
  x: number;
  y: number;
}

interface OnFootTouchControlsProps {
  joystickRef: React.MutableRefObject<OnFootJoystickVector>;
  onLookDelta: (deltaYawRad: number, deltaPitchRad: number) => void;
  onUnlockAudio?: () => void;
  sprintOn?: boolean;
  walkLockActive?: boolean;
  flashlightOn?: boolean;
  umbrellaOpen?: boolean;
  pointerLockActive?: boolean;
  lookSensitivity?: number;
  wateringActive?: boolean;
  nearGardenZone?: boolean;
  showJoystick?: boolean;
  showActions?: boolean;
  showAuxBar?: boolean;
  onToggleSprint?: () => void;
  onSetWalkLock?: (locked: boolean) => void;
  onJump?: () => void;
  onToggleFlashlight?: () => void;
  onToggleUmbrella?: () => void;
  onTogglePointerLock?: () => void;
  onChangeLookSensitivity?: (v: number) => void;
  onPingWaypoint?: () => void;
  onWaterGarden?: () => void;
}

export const OnFootTouchControls: React.FC<OnFootTouchControlsProps> = ({
  joystickRef,
  onLookDelta,
  onUnlockAudio,
  sprintOn = false,
  walkLockActive = false,
  flashlightOn = false,
  umbrellaOpen = false,
  pointerLockActive = false,
  lookSensitivity = 1.0,
  wateringActive = false,
  nearGardenZone = false,
  showJoystick = true,
  showActions = true,
  showAuxBar = false,
  onToggleSprint,
  onSetWalkLock,
  onJump,
  onToggleFlashlight,
  onToggleUmbrella,
  onTogglePointerLock,
  onChangeLookSensitivity,
  onPingWaypoint,
  onWaterGarden,
}) => {
  const joyBaseRef = useRef<HTMLDivElement | null>(null);
  const joyPointerIdRef = useRef<number | null>(null);
  const lookPointerIdRef = useRef<number | null>(null);
  const lastLookPosRef = useRef<{ x: number; y: number } | null>(null);
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [dragHoverLockZone, setDragHoverLockZone] = useState(false);
  const [sensOpen, setSensOpen] = useState(false);

  const MAX_RADIUS = 44;

  const updateJoystickFromClient = (clientX: number, clientY: number) => {
    const base = joyBaseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const rawDx = clientX - cx;
    const rawDy = clientY - cy;

    // Dragging upward past the top rim enters the Forward Walk Lock zone!
    const inLockZone = rawDy < -(MAX_RADIUS + 18) && Math.abs(rawDx) < 42;
    setDragHoverLockZone(inLockZone);

    // Pulling backward cancels any active Walk Lock immediately
    if (walkLockActive && rawDy > 18) {
      onSetWalkLock?.(false);
    }

    let dx = rawDx;
    let dy = rawDy;
    const dist = Math.hypot(dx, dy);
    if (dist > MAX_RADIUS) {
      dx = (dx / dist) * MAX_RADIUS;
      dy = (dy / dist) * MAX_RADIUS;
    }
    setKnobOffset({ x: dx, y: dy });
    joystickRef.current.x = dx / MAX_RADIUS;
    joystickRef.current.y = -dy / MAX_RADIUS;
  };

  const resetJoystick = (commitLock = false) => {
    joyPointerIdRef.current = null;
    if (commitLock && dragHoverLockZone && onSetWalkLock) {
      onSetWalkLock(true);
    }
    setDragHoverLockZone(false);
    setKnobOffset({ x: 0, y: 0 });
    joystickRef.current.x = 0;
    joystickRef.current.y = 0;
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 select-none">
      {/* RIGHT HALF: Smooth Touch-and-Drag Look Surface */}
      <div
        className="pointer-events-auto absolute top-20 right-0 bottom-28 w-1/2 touch-none"
        onPointerDown={(e) => {
          if (lookPointerIdRef.current !== null) return;
          onUnlockAudio?.();
          lookPointerIdRef.current = e.pointerId;
          lastLookPosRef.current = { x: e.clientX, y: e.clientY };
          (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (lookPointerIdRef.current !== e.pointerId || !lastLookPosRef.current) return;
          const dx = e.clientX - lastLookPosRef.current.x;
          const dy = e.clientY - lastLookPosRef.current.y;
          lastLookPosRef.current = { x: e.clientX, y: e.clientY };
          onLookDelta(-dx * 0.0055 * lookSensitivity, -dy * 0.0038 * lookSensitivity);
        }}
        onPointerUp={(e) => {
          if (lookPointerIdRef.current === e.pointerId) {
            lookPointerIdRef.current = null;
            lastLookPosRef.current = null;
          }
        }}
        onPointerCancel={() => {
          lookPointerIdRef.current = null;
          lastLookPosRef.current = null;
        }}
        aria-label="Touch and drag to look around"
      />

      {/* LEFT SIDE: Semi-Transparent Virtual Walking Joystick + Side-Mounted Walk Lock Button (Zero Mini-Map Overlap!) */}
      {showJoystick && (
        <div className="pointer-events-auto absolute left-4 bottom-[max(1.1rem,env(safe-area-inset-bottom))] sm:left-8 sm:bottom-8 touch-none flex flex-row items-end gap-2">
          <div
            ref={joyBaseRef}
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onUnlockAudio?.();
              joyPointerIdRef.current = e.pointerId;
              (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
              updateJoystickFromClient(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (joyPointerIdRef.current !== e.pointerId) return;
              updateJoystickFromClient(e.clientX, e.clientY);
            }}
            onPointerUp={(e) => {
              if (joyPointerIdRef.current === e.pointerId) resetJoystick(true);
            }}
            onPointerCancel={() => resetJoystick(false)}
            className={`relative flex h-28 w-28 sm:h-32 sm:w-32 items-center justify-center rounded-full bg-slate-950/55 border-2 shadow-xl transition-colors ${
              walkLockActive ? 'border-emerald-400 ring-2 ring-emerald-400/50' : 'border-white/55'
            }`}
            aria-label="On-Foot Movement Virtual Joystick"
          >
            <div className="pointer-events-none absolute inset-4 rounded-full border border-white/25" />
            {/* Uniform 4-way crisp inline SVG directional arrows (immune to iOS emoji boxes) */}
            <svg
              viewBox="0 0 12 12"
              aria-hidden="true"
              className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 w-2.5 h-2.5 text-white/80 fill-current"
            >
              <polygon points="6,1.5 10.5,9.5 1.5,9.5" />
            </svg>
            <svg
              viewBox="0 0 12 12"
              aria-hidden="true"
              className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 w-2.5 h-2.5 text-white/80 fill-current"
            >
              <polygon points="6,10.5 10.5,2.5 1.5,2.5" />
            </svg>
            <svg
              viewBox="0 0 12 12"
              aria-hidden="true"
              className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 w-2.5 h-2.5 text-white/80 fill-current"
            >
              <polygon points="1.5,6 9.5,1.5 9.5,10.5" />
            </svg>
            <svg
              viewBox="0 0 12 12"
              aria-hidden="true"
              className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 w-2.5 h-2.5 text-white/80 fill-current"
            >
              <polygon points="10.5,6 2.5,1.5 2.5,10.5" />
            </svg>
            <div
              style={{
                transform: `translate3d(${knobOffset.x}px, ${
                  walkLockActive && joyPointerIdRef.current === null ? -24 : knobOffset.y
                }px, 0)`,
              }}
              className={`pointer-events-none h-12 w-12 sm:h-13 sm:w-13 rounded-full border-2 border-white shadow-lg ${
                walkLockActive ? 'bg-emerald-300' : 'bg-emerald-400/90'
              }`}
            />
          </div>

          {/* Side-Mounted Walk Lock Toggle Button (Never collides with Mini-Map pills above!) */}
          {onSetWalkLock && (
            <button
              type="button"
              onClick={() => {
                onUnlockAudio?.();
                onSetWalkLock(!walkLockActive);
              }}
              aria-pressed={walkLockActive}
              aria-label={walkLockActive ? 'നടത്തം ലോക്ക് ON' : 'നടത്തം ലോക്ക്'}
              title={
                walkLockActive
                  ? 'നടത്തം ലോക്ക് ON — നിർത്താൻ തൊടുക'
                  : 'മുന്നോട്ട് നടത്തം ലോക്ക് ചെയ്യുക'
              }
              className={`mb-1 w-9 h-9 rounded-full border inline-flex items-center justify-center shadow-lg transition-all cursor-pointer ${
                walkLockActive
                  ? 'bg-emerald-400 border-white text-slate-950 scale-105'
                  : dragHoverLockZone
                  ? 'bg-amber-300 border-white text-slate-950 scale-110'
                  : 'bg-slate-950/85 border-white/35 text-white/90 hover:bg-slate-800'
              }`}
            >
              {walkLockActive || dragHoverLockZone ? (
                <Lock className="w-4 h-4" />
              ) : (
                <LockOpen className="w-4 h-4 text-emerald-300" />
              )}
            </button>
          )}
        </div>
      )}

      {/* BOTTOM-RIGHT ACTION CLUSTER: Jump, Sprint, Garden Water Hose + Optional Aux Bar */}
      {(showActions || showAuxBar || (nearGardenZone && onWaterGarden)) && (
        <div className="pointer-events-auto absolute right-4 bottom-[max(1.25rem,env(safe-area-inset-bottom))] sm:right-7 sm:bottom-7 flex flex-col items-end gap-2">
          {sensOpen && onChangeLookSensitivity && (
            <div className="rounded-xl bg-slate-950/92 border border-slate-700 px-3 py-2 text-white text-[11px] flex items-center gap-2 shadow-xl">
              <span className="font-bold">ലുക്ക് സെൻസിറ്റിവിറ്റി</span>
              <input
                type="range"
                min={0.4}
                max={2.2}
                step={0.1}
                value={lookSensitivity}
                onChange={(e) => onChangeLookSensitivity(parseFloat(e.target.value))}
                className="w-24 accent-emerald-400 cursor-pointer"
              />
              <span className="tabular-nums font-bold">{lookSensitivity.toFixed(1)}x</span>
            </div>
          )}

          {nearGardenZone && onWaterGarden && (
            <button
              type="button"
              onClick={() => {
                onUnlockAudio?.();
                onWaterGarden();
              }}
              className={`min-h-[44px] px-4 rounded-xl text-xs font-black inline-flex items-center gap-1.5 shadow-xl cursor-pointer ${
                wateringActive
                  ? 'bg-sky-400 text-slate-950'
                  : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
              }`}
            >
              <Droplets className="w-4 h-4" />
              <span>{wateringActive ? '🚿 ചെടികൾ നനയ്ക്കുന്നു...' : '🚿 പൂന്തോട്ടം നനയ്ക്കൂ (Hose)'}</span>
            </button>
          )}

          {showActions && (
            <div className="flex items-center gap-2.5">
              {onToggleSprint && (
                <button
                  type="button"
                  data-symbol-id="run_footprints"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onUnlockAudio?.();
                    const nextSprint = !sprintOn;
                    onToggleSprint();
                    // Immediately engage forward running on tap even before joystick is touched!
                    if (nextSprint) {
                      onSetWalkLock?.(true);
                    } else if (walkLockActive) {
                      onSetWalkLock?.(false);
                    }
                  }}
                  aria-label="ഓട്ടം / Sprint"
                  aria-pressed={sprintOn}
                  className={`w-13 h-13 rounded-2xl border-2 inline-flex items-center justify-center shadow-lg active:scale-95 transition-transform cursor-pointer ${
                    sprintOn
                      ? 'bg-amber-400 border-white text-slate-950 ring-2 ring-amber-300/60'
                      : 'bg-slate-950/85 border-white/35 text-white hover:bg-slate-800'
                  }`}
                  title="ഓട്ടം (Run / Sprint)"
                >
                  <Footprints className="w-6 h-6" />
                </button>
              )}
              {onJump && (
                <button
                  type="button"
                  data-symbol-id="jump_arrow"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onUnlockAudio?.();
                    onJump();
                  }}
                  aria-label="ചാടാം / Jump"
                  className="w-13 h-13 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-2 border-emerald-200/80 text-slate-950 inline-flex items-center justify-center shadow-lg active:scale-90 transition-transform cursor-pointer"
                  title="ചാടാം (Jump / Step-Up)"
                >
                  <ArrowUp className="w-6 h-6 stroke-[2.8]" />
                </button>
              )}
            </div>
          )}

          {showAuxBar && (
            <div className="flex flex-wrap items-center justify-end gap-1.5 rounded-xl bg-slate-950/88 border border-slate-700 px-2 py-1.5 text-white shadow-lg">
              {onToggleFlashlight && (
                <button
                  type="button"
                  onClick={() => {
                    onUnlockAudio?.();
                    onToggleFlashlight();
                  }}
                  className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                    flashlightOn ? 'bg-amber-300 text-slate-950' : 'bg-slate-800 hover:bg-slate-700'
                  }`}
                >
                  <Flashlight className="w-3.5 h-3.5" />
                  <span>ടോർച്ച്</span>
                </button>
              )}
              {onToggleUmbrella && (
                <button
                  type="button"
                  onClick={() => {
                    onUnlockAudio?.();
                    onToggleUmbrella();
                  }}
                  className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                    umbrellaOpen ? 'bg-emerald-400 text-slate-950' : 'bg-slate-800 hover:bg-slate-700'
                  }`}
                >
                  <Umbrella className="w-3.5 h-3.5" />
                  <span>കുട</span>
                </button>
              )}
              {onPingWaypoint && (
                <button
                  type="button"
                  onClick={() => {
                    onUnlockAudio?.();
                    onPingWaypoint();
                  }}
                  className="min-h-[34px] px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5 text-pink-400" />
                  <span>പിൻ</span>
                </button>
              )}
              {onTogglePointerLock && (
                <button
                  type="button"
                  onClick={() => {
                    onUnlockAudio?.();
                    onTogglePointerLock();
                  }}
                  className={`hidden sm:inline-flex min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold items-center gap-1 cursor-pointer ${
                    pointerLockActive ? 'bg-sky-400 text-slate-950' : 'bg-slate-800 hover:bg-slate-700'
                  }`}
                >
                  <MousePointer2 className="w-3.5 h-3.5" />
                  <span>മൗസ് ലോക്ക്</span>
                </button>
              )}
              {onChangeLookSensitivity && (
                <button
                  type="button"
                  onClick={() => setSensOpen((v) => !v)}
                  className={`min-h-[34px] px-2 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                    sensOpen ? 'bg-emerald-400 text-slate-950' : 'bg-slate-800 hover:bg-slate-700'
                  }`}
                  aria-label="Look Sensitivity"
                >
                  <Sliders className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
