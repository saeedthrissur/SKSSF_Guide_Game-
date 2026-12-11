import React from 'react';
import type { JeepGearMode } from '../../components/AnnouncementJeep3DScene';
import { computeDisplayGearLabel } from '../../controls/cameraAndGearSpecs';

export const DigitalSpeedNumberChip: React.FC<{
  speedKmh: number;
  gearMode: JeepGearMode;
  handbrakeOn: boolean;
  engineOn: boolean;
  speedLimitKmh: number | null;
  zebraSlowWarning?: boolean;
}> = ({ speedKmh, gearMode, handbrakeOn, engineOn, speedLimitKmh, zebraSlowWarning = false }) => {
  const absSpeed = Math.min(75, Math.abs(speedKmh));
  const rounded = Math.round(absSpeed);
  const gearLabel = engineOn ? computeDisplayGearLabel(gearMode, speedKmh) : 'OFF';
  const isReverse = gearMode === 'R';
  const overLimit =
    (speedLimitKmh !== null && absSpeed > speedLimitKmh + 2) || (zebraSlowWarning && absSpeed > 28);

  return (
    <div
      className={`relative inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-950/92 border shadow-lg select-none ${
        overLimit
          ? 'border-rose-400 ring-2 ring-rose-500/80'
          : handbrakeOn
          ? 'border-rose-500/80'
          : 'border-emerald-400/60'
      }`}
      aria-label={`വേഗത ${rounded}`}
    >
      {speedLimitKmh !== null && (
        <span
          className={`w-6 h-6 rounded-full bg-red-600 border-2 border-white flex items-center justify-center text-[9.5px] font-black text-white tabular-nums shrink-0 ${
            overLimit ? 'animate-pulse' : ''
          }`}
        >
          {speedLimitKmh}
        </span>
      )}
      <span
        className={`text-lg sm:text-xl font-black tabular-nums leading-none ${
          overLimit ? 'text-rose-400' : 'text-white'
        }`}
      >
        {isReverse && rounded > 0 ? `-${rounded}` : rounded}
      </span>
      <span
        className={`px-1 py-0.5 rounded text-[8.5px] font-black leading-none tabular-nums ${
          handbrakeOn
            ? 'bg-rose-600 text-white'
            : gearMode === 'S'
            ? 'bg-amber-400 text-slate-950'
            : gearMode === 'R'
            ? 'bg-rose-500 text-white'
            : 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
        }`}
      >
        {handbrakeOn ? 'P' : gearLabel}
      </span>
    </div>
  );
};

// 7 closed-cabin fleet traffic vehicles ONLY (Jeep, Ambulance, Fire Force, JCB, Utility Van — ZERO generic autos/cars/open bikes!)
