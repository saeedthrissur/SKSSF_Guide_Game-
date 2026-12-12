import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Smartphone } from 'lucide-react';
import type { JeepTurnSignal } from '../../components/AnnouncementJeep3DScene';
import { clearBrowserSelection, type SteeringControlMode } from '../../controls/hudLayoutPersistence';
import { sound } from '../../audio/ui-sfx/sound';

export const FourModeSteeringDeck: React.FC<{
  mode: SteeringControlMode;
  angle: number;
  steerSens: number;
  turnSignal: JeepTurnSignal;
  tiltRollRadRef: React.MutableRefObject<number>;
  onToggleTurnSignal: (dir: 'left' | 'right') => void;
  onSteerChange: (angle: number) => void;
  onSteerRelease: () => void;
  onStepSteer: (dir: -1 | 0 | 1) => void;
  showButtonLabels?: boolean;
}> = ({
  mode,
  angle,
  steerSens,
  turnSignal,
  tiltRollRadRef,
  onToggleTurnSignal,
  onSteerChange,
  onSteerRelease,
  onStepSteer,
  showButtonLabels = false,
}) => {
  const wheelDraggingRef = useRef(false);
  const wheelCenterRef = useRef<{ cx: number; cy: number }>({ cx: 0, cy: 0 });
  const prevPointerRadRef = useRef(0);
  const accumAngleRef = useRef(0);

  const sliderDraggingRef = useRef(false);
  const sliderTrackRef = useRef<HTMLDivElement>(null);

  // Mobile Tilt Gyroscope state
  const [tiltPermNeeded, setTiltPermNeeded] = useState(false);
  const [tiltSupported, setTiltSupported] = useState(true);
  const [tiltDegLive, setTiltDegLive] = useState(0);
  const onSteerChangeRef = useRef(onSteerChange);
  onSteerChangeRef.current = onSteerChange;
  const steerSensRef = useRef(steerSens);
  steerSensRef.current = steerSens;

  // Bind DeviceOrientationEvent when mode === 'tilt'
  useEffect(() => {
    if (mode !== 'tilt') {
      tiltRollRadRef.current = 0;
      setTiltDegLive(0);
      return;
    }

    const DOE = window.DeviceOrientationEvent as
      | (typeof DeviceOrientationEvent & { requestPermission?: () => Promise<'granted' | 'denied'> })
      | undefined;

    if (!DOE) {
      setTiltSupported(false);
      return;
    }

    if (typeof DOE.requestPermission === 'function') {
      setTiltPermNeeded(true);
    }

    const handleOrientation = (ev: DeviceOrientationEvent) => {
      const beta = ev.beta;
      const gamma = ev.gamma;
      if (beta === null && gamma === null) return;
      setTiltPermNeeded(false);

      // Detect screen orientation angle (0 portrait, 90 / -90 / 270 landscape)
      const orientAngle =
        typeof window.screen?.orientation?.angle === 'number'
          ? window.screen.orientation.angle
          : typeof (window as unknown as { orientation?: number }).orientation === 'number'
          ? ((window as unknown as { orientation?: number }).orientation ?? 0)
          : 0;

      let rawTiltDeg = 0;
      if (orientAngle === 90) {
        rawTiltDeg = beta ?? 0;
      } else if (orientAngle === -90 || orientAngle === 270) {
        rawTiltDeg = -(beta ?? 0);
      } else {
        rawTiltDeg = gamma ?? 0;
      }

      // Apply gentle deadzone (±3 deg) so straight driving is rock steady
      const deadzoned =
        Math.abs(rawTiltDeg) < 3.0 ? 0 : rawTiltDeg - Math.sign(rawTiltDeg) * 3.0;
      const clampedDeg = Math.max(-42, Math.min(42, deadzoned));
      setTiltDegLive(clampedDeg);

      // Steer angle (-55..+55) scaled by sensitivity
      const targetSteer = Math.max(
        -55,
        Math.min(55, (clampedDeg / 32) * 55 * steerSensRef.current)
      );
      onSteerChangeRef.current(targetSteer);

      // Feed exact device tilt angle in radians for opposite camera horizon compensation!
      tiltRollRadRef.current = (clampedDeg * Math.PI) / 180;
    };

    window.addEventListener('deviceorientation', handleOrientation, true);
    return () => {
      window.removeEventListener('deviceorientation', handleOrientation, true);
      tiltRollRadRef.current = 0;
    };
  }, [mode, tiltRollRadRef]);

  const requestTiltPermission = async () => {
    sound.unlockAudio();
    try {
      const DOE = window.DeviceOrientationEvent as
        | (typeof DeviceOrientationEvent & {
            requestPermission?: () => Promise<'granted' | 'denied'>;
          })
        | undefined;
      if (DOE && typeof DOE.requestPermission === 'function') {
        const res = await DOE.requestPermission();
        if (res === 'granted') {
          setTiltPermNeeded(false);
        }
      }
    } catch {
      setTiltSupported(false);
    }
  };

  // 1. Polar Angular Wheel Drag (works seamlessly with both horizontal & vertical finger drags!)
  const handleWheelDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    sound.unlockAudio();
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    wheelCenterRef.current = { cx, cy };
    prevPointerRadRef.current = Math.atan2(e.clientY - cy, e.clientX - cx);
    accumAngleRef.current = angle;
    wheelDraggingRef.current = true;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const handleWheelMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!wheelDraggingRef.current) return;
    const { cx, cy } = wheelCenterRef.current;
    const dx = e.clientX - cx;
    const dy = e.clientY - cy;
    // Ignore tiny center dead-zone jitter near wheel hub (< 10px)
    if (Math.hypot(dx, dy) < 10) return;
    const curRad = Math.atan2(dy, dx);
    let deltaRad = curRad - prevPointerRadRef.current;
    // Wrap delta cleanly across -π/+π boundary
    if (deltaRad > Math.PI) deltaRad -= Math.PI * 2;
    if (deltaRad < -Math.PI) deltaRad += Math.PI * 2;
    prevPointerRadRef.current = curRad;

    const deltaDeg = ((deltaRad * 180) / Math.PI) * 0.62 * steerSens;
    const next = Math.max(-55, Math.min(55, accumAngleRef.current + deltaDeg));
    accumAngleRef.current = next;
    onSteerChange(next);
  };

  const handleWheelEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!wheelDraggingRef.current) return;
    wheelDraggingRef.current = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
    onSteerRelease();
  };

  // 3. Horizontal Slider Drag (← ● →)
  const applySliderClientX = (clientX: number) => {
    const track = sliderTrackRef.current;
    if (!track) return;
    const rect = track.getBoundingClientRect();
    const norm = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1; // -1..+1
    const next = Math.max(-55, Math.min(55, norm * 55 * Math.min(1.25, steerSens)));
    onSteerChange(next);
  };

  const handleSliderDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    sound.unlockAudio();
    sliderDraggingRef.current = true;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    applySliderClientX(e.clientX);
  };

  const handleSliderMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!sliderDraggingRef.current) return;
    applySliderClientX(e.clientX);
  };

  const handleSliderEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!sliderDraggingRef.current) return;
    sliderDraggingRef.current = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    onSteerRelease();
  };

  const sliderThumbPct = 50 + (angle / 55) * 42;

  return (
    <div className="flex flex-col items-center gap-1.5 select-none">
      {/* Left & Right Blinking Turn Indicator Switches (Clean Icon-Only by default) */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onToggleTurnSignal('left')}
          aria-pressed={turnSignal === 'left'}
          aria-label="ഇടത് ഇൻഡിക്കേറ്റർ"
          title="ഇടത് ഇൻഡിക്കേറ്റർ"
          className={`inline-flex items-center justify-center gap-1 min-w-[36px] px-2 min-h-[28px] rounded-lg border text-[10px] font-black transition-all cursor-pointer ${
            turnSignal === 'left'
              ? 'bg-amber-400 text-slate-950 border-white animate-pulse shadow-[0_0_12px_rgba(251,191,36,0.9)]'
              : 'bg-slate-950/90 hover:bg-slate-800 text-amber-300 border-slate-600'
          }`}
        >
          <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
          {showButtonLabels && <span>ഇടത്</span>}
        </button>

        <button
          type="button"
          onClick={() => onToggleTurnSignal('right')}
          aria-pressed={turnSignal === 'right'}
          aria-label="വലത് ഇൻഡിക്കേറ്റർ"
          title="വലത് ഇൻഡിക്കേറ്റർ"
          className={`inline-flex items-center justify-center gap-1 min-w-[36px] px-2 min-h-[28px] rounded-lg border text-[10px] font-black transition-all cursor-pointer ${
            turnSignal === 'right'
              ? 'bg-amber-400 text-slate-950 border-white animate-pulse shadow-[0_0_12px_rgba(251,191,36,0.9)]'
              : 'bg-slate-950/90 hover:bg-slate-800 text-amber-300 border-slate-600'
          }`}
        >
          {showButtonLabels && <span>വലത്</span>}
          <ArrowRight className="w-3.5 h-3.5 shrink-0" />
        </button>
      </div>

      {mode === 'wheel' ? (
        <div className="p-1.5 rounded-full bg-slate-950/85 border border-slate-700/80 shadow-xl">
          <div
            role="slider"
            tabIndex={0}
            aria-label="സ്റ്റിയറിംഗ് വീൽ — വട്ടത്തിൽ തിരിക്കൂ"
            aria-valuemin={-55}
            aria-valuemax={55}
            aria-valuenow={Math.round(angle)}
            onPointerDown={handleWheelDown}
            onPointerMove={handleWheelMove}
            onPointerUp={handleWheelEnd}
            onPointerCancel={handleWheelEnd}
            className="relative w-[104px] h-[104px] sm:w-[116px] sm:h-[116px] rounded-full flex items-center justify-center touch-none cursor-grab active:cursor-grabbing"
          >
            <svg
              viewBox="0 0 120 120"
              className="w-full h-full drop-shadow-[0_6px_14px_rgba(0,0,0,0.75)]"
              style={{
                transform: `rotate(${angle * 2.15}deg)`,
                transition: wheelDraggingRef.current
                  ? 'none'
                  : 'transform 130ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <circle cx="60" cy="60" r="50" fill="none" stroke="#090D16" strokeWidth="14" />
              <circle cx="60" cy="60" r="50" fill="none" stroke="#334155" strokeWidth="10" />
              <path d="M 11 50 Q 9 60 11 70" fill="none" stroke="#64748B" strokeWidth="5" strokeLinecap="round" />
              <path d="M 109 50 Q 111 60 109 70" fill="none" stroke="#64748B" strokeWidth="5" strokeLinecap="round" />
              <rect x="56" y="4" width="8" height="11" rx="2.5" fill="#FBBF24" />
              <path d="M 16 62 L 45 58 L 45 66 L 19 71 Z" fill="#475569" stroke="#94A3B8" strokeWidth="1.2" />
              <path d="M 104 62 L 75 58 L 75 66 L 101 71 Z" fill="#475569" stroke="#94A3B8" strokeWidth="1.2" />
              <path d="M 54 72 L 66 72 L 64 104 L 56 104 Z" fill="#475569" stroke="#94A3B8" strokeWidth="1.2" />
              <circle cx="60" cy="60" r="18" fill="#064E3B" stroke="#10B981" strokeWidth="2.8" />
              <circle cx="60" cy="60" r="9" fill="#047857" stroke="#FBBF24" strokeWidth="1.6" />
            </svg>
          </div>
        </div>
      ) : mode === 'buttons' ? (
        <div className="flex items-center gap-2 p-1.5 rounded-2xl bg-slate-950/88 border border-slate-700/80 shadow-xl">
          <button
            type="button"
            onContextMenu={(e) => e.preventDefault()}
            onDoubleClick={(e) => e.preventDefault()}
            onPointerDown={(e) => {
              e.preventDefault();
              clearBrowserSelection();
              sound.unlockAudio();
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                // Ignore
              }
              onStepSteer(-1);
            }}
            onPointerUp={() => onStepSteer(0)}
            onPointerLeave={() => onStepSteer(0)}
            onPointerCancel={() => onStepSteer(0)}
            aria-label="ഇടത്തോട്ട് തിരിക്കുക"
            className="game-no-select min-w-[60px] min-h-[58px] sm:min-w-[68px] sm:min-h-[64px] rounded-xl bg-slate-800 hover:bg-slate-700 active:bg-emerald-500 active:text-slate-950 border-2 border-slate-500 text-white flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer touch-none shadow-md"
          >
            <ChevronLeft className="w-7 h-7 pointer-events-none" />
            {showButtonLabels && (
              <span className="text-[9.5px] font-black pointer-events-none">ഇടത്</span>
            )}
          </button>

          <button
            type="button"
            onContextMenu={(e) => e.preventDefault()}
            onDoubleClick={(e) => e.preventDefault()}
            onPointerDown={(e) => {
              e.preventDefault();
              clearBrowserSelection();
              sound.unlockAudio();
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                // Ignore
              }
              onStepSteer(1);
            }}
            onPointerUp={() => onStepSteer(0)}
            onPointerLeave={() => onStepSteer(0)}
            onPointerCancel={() => onStepSteer(0)}
            aria-label="വലത്തോട്ട് തിരിക്കുക"
            className="game-no-select min-w-[60px] min-h-[58px] sm:min-w-[68px] sm:min-h-[64px] rounded-xl bg-slate-800 hover:bg-slate-700 active:bg-emerald-500 active:text-slate-950 border-2 border-slate-500 text-white flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer touch-none shadow-md"
          >
            <ChevronRight className="w-7 h-7 pointer-events-none" />
            {showButtonLabels && (
              <span className="text-[9.5px] font-black pointer-events-none">വലത്</span>
            )}
          </button>
        </div>
      ) : mode === 'slider' ? (
        <div className="p-2 rounded-2xl bg-slate-950/90 border border-slate-700/80 shadow-xl w-[158px] sm:w-[178px]">
          <div
            ref={sliderTrackRef}
            role="slider"
            tabIndex={0}
            aria-label="സ്റ്റിയറിംഗ് സ്ലൈഡർ"
            aria-valuemin={-55}
            aria-valuemax={55}
            aria-valuenow={Math.round(angle)}
            onPointerDown={handleSliderDown}
            onPointerMove={handleSliderMove}
            onPointerUp={handleSliderEnd}
            onPointerCancel={handleSliderEnd}
            className="relative h-12 rounded-xl bg-slate-900 border-2 border-emerald-500/50 flex items-center justify-between px-2.5 touch-none cursor-ew-resize"
          >
            <ChevronLeft className="w-4 h-4 text-slate-400 pointer-events-none" />
            <span className="w-0.5 h-5 rounded-full bg-slate-600 pointer-events-none" />
            <ChevronRight className="w-4 h-4 text-slate-400 pointer-events-none" />
            <div
              className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-9 h-9 rounded-full bg-gradient-to-b from-emerald-400 to-emerald-600 border-2 border-white shadow-lg flex items-center justify-center"
              style={{
                left: `${sliderThumbPct}%`,
                transition: sliderDraggingRef.current ? 'none' : 'left 130ms ease-out',
              }}
            >
              <span className="w-2.5 h-2.5 rounded-full bg-amber-300" />
            </div>
          </div>
          {showButtonLabels && (
            <div className="text-center text-[8.5px] font-black text-emerald-300 mt-1">
              സ്ലൈഡ് സ്റ്റിയറിംഗ്
            </div>
          )}
        </div>
      ) : (
        <div className="p-2 rounded-2xl bg-slate-950/92 border border-sky-400/70 shadow-xl w-[148px] sm:w-[164px] flex flex-col items-center gap-1.5">
          {tiltPermNeeded ? (
            <button
              type="button"
              onClick={requestTiltPermission}
              className="w-full py-2 px-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[9.5px] font-black cursor-pointer inline-flex items-center justify-center gap-1"
            >
              <Smartphone className="w-3.5 h-3.5 shrink-0" />
              <span>ടിൽറ്റ് സെൻസർ ON</span>
            </button>
          ) : !tiltSupported ? (
            <span className="text-[9px] font-bold text-rose-300 text-center">
              ഈ ഉപകരണത്തിൽ ടിൽറ്റ് ലഭ്യമല്ല
            </span>
          ) : (
            <>
              <div className="flex items-center gap-1.5 text-[9.5px] font-black text-sky-300">
                <Smartphone
                  className="w-4 h-4 shrink-0 transition-transform duration-75"
                  style={{ transform: `rotate(${Math.max(-35, Math.min(35, tiltDegLive))}deg)` }}
                />
                <span>ഫോൺ ചരിച്ച് തിരിക്കൂ</span>
              </div>
              <div className="relative w-full h-3 rounded-full bg-slate-800 border border-slate-600 overflow-hidden">
                <span className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-slate-500 -translate-x-1/2" />
                <div
                  className="absolute top-0.5 bottom-0.5 w-3.5 rounded-full bg-emerald-400 shadow -translate-x-1/2"
                  style={{ left: `${50 + (angle / 55) * 44}%` }}
                />
              </div>
              <span className="text-[8px] font-bold text-slate-400">
                ക്യാമറ ഹൊറൈസൺ ബാലൻസ് ON ✓
              </span>
            </>
          )}
        </div>
      )}
    </div>
  );
};

/* ============================================================================
 * PUBLIC COMPONENT: AnnouncementVehicleActivity
 * ========================================================================== */

// Exact world positions of the Water Tap (പൈപ്പ്) & 6 Al-Birr Madrasa Garden spots inside MADRASA_GARDEN_ZONE
