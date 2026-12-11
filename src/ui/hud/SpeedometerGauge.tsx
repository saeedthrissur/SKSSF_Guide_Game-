import React from 'react';
import type { JeepGearMode } from '../../components/AnnouncementJeep3DScene';
import { computeDisplayGearLabel } from '../../controls/cameraAndGearSpecs';

export const SpeedometerGauge: React.FC<{
  speedKmh: number;
  rpm: number;
  gearMode: JeepGearMode;
  handbrakeOn: boolean;
  engineOn: boolean;
  speedLimitKmh: number | null;
  zebraSlowWarning?: boolean;
}> = ({
  speedKmh,
  rpm,
  gearMode,
  handbrakeOn,
  engineOn,
  speedLimitKmh,
  zebraSlowWarning = false,
}) => {
  const absSpeed = Math.min(75, Math.abs(speedKmh));
  const rounded = Math.round(absSpeed);
  const needleAngle = -115 + (absSpeed / 75) * 230;
  const rpmPct = engineOn ? Math.max(10, Math.min(100, ((rpm - 700) / 6400) * 100)) : 0;
  const gearLabel = engineOn ? computeDisplayGearLabel(gearMode, speedKmh) : 'OFF';
  const isSport = gearMode === 'S';
  const isReverse = gearMode === 'R';
  const overLimit =
    (speedLimitKmh !== null && absSpeed > speedLimitKmh + 2) || (zebraSlowWarning && absSpeed > 28);

  return (
    <div
      className={`relative flex flex-col items-center justify-center rounded-xl bg-slate-950/92 border px-1.5 py-1 select-none min-w-[74px] shadow-lg ${
        overLimit
          ? 'border-rose-400 ring-2 ring-rose-500/80'
          : handbrakeOn
          ? 'border-rose-500/80'
          : isSport
          ? 'border-amber-400/80'
          : 'border-emerald-500/50'
      }`}
      aria-label={`വേഗത ${rounded} km/h, ഗിയർ ${gearLabel}`}
    >
      {speedLimitKmh !== null && (
        <div
          title={`വേഗതാ പരിധി ${speedLimitKmh} km/h`}
          className={`absolute -bottom-2.5 -left-2.5 w-7 h-7 rounded-full bg-red-600 border-2 border-white shadow-lg flex items-center justify-center ${
            overLimit ? 'animate-pulse ring-2 ring-amber-300' : ''
          }`}
        >
          <span className="text-[10.5px] font-black text-white tabular-nums leading-none">
            {speedLimitKmh}
          </span>
        </div>
      )}

      <div className="relative flex items-center justify-center">
        <svg viewBox="0 0 100 64" className="w-[68px] h-[40px]" aria-hidden="true">
          <path d="M 14 54 A 38 38 0 1 1 86 54" fill="none" stroke="#1E293B" strokeWidth="7" strokeLinecap="round" />
          <path d="M 14 54 A 38 38 0 0 1 60 13.5" fill="none" stroke="#10B981" strokeWidth="5.5" strokeLinecap="round" opacity="0.9" />
          <path d="M 61 13.8 A 38 38 0 0 1 83 34" fill="none" stroke="#F59E0B" strokeWidth="5.5" strokeLinecap="round" opacity="0.9" />
          <path d="M 84 36 A 38 38 0 0 1 86 54" fill="none" stroke="#F43F5E" strokeWidth="5.5" strokeLinecap="round" opacity="0.95" />
          <g transform={`rotate(${needleAngle} 50 50)`}>
            <line
              x1="50"
              y1="50"
              x2="50"
              y2="17"
              stroke={overLimit ? '#FB7185' : isSport ? '#FBBF24' : '#34D399'}
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            <circle cx="50" cy="50" r="4.5" fill="#F8FAFC" stroke="#0F172A" strokeWidth="1.5" />
          </g>
          <text
            x="50"
            y="61"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="12.5"
            fontWeight="900"
            style={{ fontVariantNumeric: 'tabular-nums' }}
          >
            {isReverse && rounded > 0 ? `-${rounded}` : rounded} km/h
          </text>
        </svg>

        <span
          className={`absolute -top-0.5 -right-1 px-1.5 py-0.5 rounded-md text-[9.5px] font-black leading-none border tabular-nums ${
            !engineOn
              ? 'bg-slate-800 text-slate-400 border-slate-600'
              : handbrakeOn
              ? 'bg-rose-600 text-white border-rose-300'
              : gearMode === 'S'
              ? 'bg-amber-400 text-slate-950 border-amber-100'
              : gearMode === 'R'
              ? 'bg-rose-500 text-white border-rose-200'
              : gearMode === 'D'
              ? 'bg-emerald-500 text-slate-950 border-emerald-200'
              : 'bg-slate-700 text-slate-100 border-slate-500'
          }`}
        >
          {!engineOn ? 'OFF' : handbrakeOn ? 'H-P' : gearLabel}
        </span>
      </div>

      <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden mt-0.5">
        <div
          className={`h-full transition-all duration-75 ${
            rpmPct > 82 ? 'bg-rose-500' : rpmPct > 60 ? 'bg-amber-400' : 'bg-emerald-400'
          }`}
          style={{ width: `${rpmPct}%` }}
        />
      </div>
    </div>
  );
};

