import React, { useRef, useState } from 'react';

export interface OnFootJoystickVector {
  /** Lateral strafe/turn input in [-1..+1] (-1 left, +1 right) */
  x: number;
  /** Forward/backward walk input in [-1..+1] (+1 forward, -1 backward) */
  y: number;
}

interface OnFootTouchControlsProps {
  joystickRef: React.MutableRefObject<OnFootJoystickVector>;
  onLookDelta: (deltaYawRad: number, deltaPitchRad: number) => void;
  onUnlockAudio?: () => void;
}

/**
 * Modern Mobile & Touch-Friendly On-Foot POV Controls:
 * - Left Side: Semi-transparent high-contrast Virtual Joystick (smooth 360° walking)
 * - Right Side: Dedicated invisible touch-and-drag Look Area (smooth horizontal yaw + vertical pitch)
 * - PC players continue using WASD + Mouse Look seamlessly alongside this overlay!
 */
export const OnFootTouchControls: React.FC<OnFootTouchControlsProps> = ({
  joystickRef,
  onLookDelta,
  onUnlockAudio,
}) => {
  const joyBaseRef = useRef<HTMLDivElement | null>(null);
  const joyPointerIdRef = useRef<number | null>(null);
  const lookPointerIdRef = useRef<number | null>(null);
  const lastLookPosRef = useRef<{ x: number; y: number } | null>(null);
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const MAX_RADIUS = 44;

  const updateJoystickFromClient = (clientX: number, clientY: number) => {
    const base = joyBaseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > MAX_RADIUS) {
      dx = (dx / dist) * MAX_RADIUS;
      dy = (dy / dist) * MAX_RADIUS;
    }
    setKnobOffset({ x: dx, y: dy });
    joystickRef.current.x = dx / MAX_RADIUS;
    joystickRef.current.y = -dy / MAX_RADIUS; // Up on screen = +1 forward
  };

  const resetJoystick = () => {
    joyPointerIdRef.current = null;
    setKnobOffset({ x: 0, y: 0 });
    joystickRef.current.x = 0;
    joystickRef.current.y = 0;
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 select-none">
      {/* RIGHT HALF: Smooth Touch-and-Drag Look Surface */}
      <div
        className="pointer-events-auto absolute top-20 right-0 bottom-24 w-1/2 touch-none"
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
          onLookDelta(-dx * 0.0055, -dy * 0.0038);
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
      >
        <div className="pointer-events-none absolute right-4 bottom-2 rounded-lg bg-slate-950/45 px-2.5 py-1 text-[10px] font-semibold text-white/80 backdrop-blur-sm border border-white/15">
          👀 സ്വൈപ്പ് ചെയ്ത് നോക്കാം · Drag to Look
        </div>
      </div>

      {/* LEFT SIDE: Semi-Transparent High-Contrast Virtual Walking Joystick */}
      <div className="pointer-events-auto absolute left-5 bottom-7 sm:left-8 sm:bottom-9 touch-none">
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
            if (joyPointerIdRef.current === e.pointerId) resetJoystick();
          }}
          onPointerCancel={resetJoystick}
          className="relative flex h-32 w-32 items-center justify-center rounded-full bg-slate-950/40 backdrop-blur-md border-2 border-white/55 shadow-[0_0_24px_rgba(15,23,42,0.5)]"
          aria-label="On-Foot Movement Virtual Joystick"
        >
          {/* Subtle inner crosshairs */}
          <div className="pointer-events-none absolute inset-4 rounded-full border border-white/25" />
          <div className="pointer-events-none absolute top-2 text-[9px] font-bold text-white/75">▲</div>
          <div className="pointer-events-none absolute bottom-2 text-[9px] font-bold text-white/75">▼</div>
          <div className="pointer-events-none absolute left-2 text-[9px] font-bold text-white/75">◀</div>
          <div className="pointer-events-none absolute right-2 text-[9px] font-bold text-white/75">▶</div>

          {/* Movable thumb puck */}
          <div
            style={{
              transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
            }}
            className="pointer-events-none h-13 w-13 rounded-full bg-emerald-400/85 border-2 border-white shadow-lg transition-transform duration-75"
          />
        </div>
        <div className="mt-1 text-center text-[10px] font-bold text-white drop-shadow">
          നടക്കാം · Walk
        </div>
      </div>
    </div>
  );
};
