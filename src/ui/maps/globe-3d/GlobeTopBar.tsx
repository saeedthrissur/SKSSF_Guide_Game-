import React from 'react';
import { Globe2, Map as MapIcon, Moon, Pause, Play, Sun, X, ZoomIn, ZoomOut } from 'lucide-react';

export interface GlobeTopBarProps {
  cameraReadout: { lat: number; lon: number };
  solarHour: number;
  autoSpin: boolean;
  onToggleAutoSpin: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onOpenFullMap?: () => void;
  onClose: () => void;
}

export const GlobeTopBar: React.FC<GlobeTopBarProps> = ({
  cameraReadout,
  solarHour,
  autoSpin,
  onToggleAutoSpin,
  onZoomIn,
  onZoomOut,
  onOpenFullMap,
  onClose,
}) => {
  const isNightHemisphere = solarHour < 6 || solarHour > 18.5;

  return (
    <div className="relative z-20 flex items-center justify-between gap-2 px-3 py-2 bg-slate-950 border-b border-sky-400/35">
      <div className="flex items-center gap-2 min-w-0">
        <div className="w-8 h-8 rounded-xl bg-sky-500/20 border border-sky-400/50 flex items-center justify-center shrink-0">
          <Globe2 className="w-4 h-4 text-sky-300" />
        </div>
        <div className="min-w-0">
          <div className="text-xs sm:text-sm font-black truncate">
            ഉരുണ്ട ഭൂമി · 3D ഗ്ലോബ് (7 ഭൂഖണ്ഡങ്ങൾ · കൈരളി സംസ്ഥാനം)
          </div>
          <div className="text-[10px] text-sky-200/80 flex items-center gap-2 truncate">
            <span>{cameraReadout.lat}°N · {cameraReadout.lon}°E (360° തടസ്സരഹിത ഭ്രമണം)</span>
            <span className="inline-flex items-center gap-1 text-amber-300 font-bold">
              {isNightHemisphere ? <Moon className="w-3 h-3" /> : <Sun className="w-3 h-3" />}
              {Math.floor(solarHour).toString().padStart(2, '0')}:
              {Math.round((solarHour % 1) * 60).toString().padStart(2, '0')} UTC
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {onOpenFullMap && (
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenFullMap();
            }}
            title="2D മാപ്പിലേക്ക് തിരികെ പോകൂ"
            className="min-h-[34px] px-2.5 rounded-xl bg-sky-500/25 hover:bg-sky-400/35 border border-sky-400/55 text-[11px] font-black text-sky-100 inline-flex items-center gap-1 cursor-pointer"
          >
            <MapIcon className="w-3.5 h-3.5 shrink-0" />
            <span>2D മാപ്പ്</span>
          </button>
        )}
        <button
          type="button"
          onClick={onToggleAutoSpin}
          className="min-h-[34px] px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/15 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
        >
          {autoSpin ? <Pause className="w-3.5 h-3.5 text-amber-300" /> : <Play className="w-3.5 h-3.5 text-emerald-300" />}
          <span className="hidden sm:inline">{autoSpin ? 'നിർത്തുക' : 'ഭ്രമണം'}</span>
        </button>
        <button
          type="button"
          aria-label="Zoom In"
          onClick={onZoomIn}
          className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/15 flex items-center justify-center cursor-pointer"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          type="button"
          aria-label="Zoom Out"
          onClick={onZoomOut}
          className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/15 flex items-center justify-center cursor-pointer"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <button
          type="button"
          aria-label="അടയ്ക്കുക"
          onClick={onClose}
          className="w-8 h-8 rounded-xl bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/50 text-rose-200 flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
