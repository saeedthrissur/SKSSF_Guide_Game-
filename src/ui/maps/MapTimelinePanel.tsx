import React, { useMemo } from 'react';
import { Clock, Eye, EyeOff, MapPin, Trash2, X } from 'lucide-react';
import type { VisitedPlaceTimelineEntry } from '../../storage/visitedPlacesTimelineStore';

interface MapTimelinePanelProps {
  entries: VisitedPlaceTimelineEntry[];
  showPathOnMap: boolean;
  onTogglePathOnMap: () => void;
  onFocusEntry: (entry: VisitedPlaceTimelineEntry) => void;
  onClearTimeline: () => void;
  onClose: () => void;
}

/**
 * Google Maps-Style Visited Places Timeline (`ടൈംലൈൻ`) Drawer inside the Full Map Modal.
 * Lists timestamped visits across Localities, Wards, Grama Panchayats / Municipalities,
 * Districts, and States, with one-tap Map Focus & Journey Breadcrumb Path overlay.
 */
export const MapTimelinePanel: React.FC<MapTimelinePanelProps> = ({
  entries,
  showPathOnMap,
  onTogglePathOnMap,
  onFocusEntry,
  onClearTimeline,
  onClose,
}) => {
  const stats = useMemo(() => {
    const wards = new Set<string>();
    const localBodies = new Set<string>();
    const localities = new Set<string>();
    for (const e of entries) {
      if (e.wardMl) wards.add(e.wardMl);
      if (e.localBodyMl) localBodies.add(e.localBodyMl);
      if (e.localityMl) localities.add(e.localityMl);
    }
    return {
      wardsCount: wards.size,
      localBodiesCount: localBodies.size,
      localitiesCount: localities.size,
    };
  }, [entries]);

  return (
    <div
      className="px-3.5 py-2.5 bg-slate-950 border-t border-amber-500/45 text-white space-y-2 max-h-56 flex flex-col"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Timeline Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <Clock className="w-4 h-4 text-amber-400 shrink-0" />
          <span className="text-xs font-black text-amber-200 truncate">
            യാത്രാ ടൈംലൈൻ ({entries.length})
          </span>
          <span className="hidden sm:inline-flex items-center gap-1.5 text-[9px] font-bold text-slate-400">
            · {stats.localitiesCount} പ്രദേശങ്ങൾ · {stats.wardsCount} വാർഡുകൾ · {stats.localBodiesCount} തദ്ദേശം
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {entries.length >= 2 && (
            <button
              type="button"
              onClick={onTogglePathOnMap}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[9.5px] font-black border cursor-pointer transition-colors ${
                showPathOnMap
                  ? 'bg-amber-400 text-slate-950 border-amber-200'
                  : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
              }`}
            >
              {showPathOnMap ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
              <span>യാത്രാ പാത</span>
            </button>
          )}
          {entries.length > 0 && (
            <button
              type="button"
              onClick={onClearTimeline}
              title="ടൈംലൈൻ മായ്ക്കാം"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-900 hover:bg-rose-950/70 text-rose-300 border border-slate-700 text-[9.5px] font-black cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              <span>മായ്ക്കാം</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="ടൈംലൈൻ അടയ്ക്കാം"
            className="w-6 h-6 inline-flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Scrollable Timestamped Visit List */}
      <div className="overflow-y-auto space-y-1.5 pr-0.5 flex-1 min-h-0">
        {entries.length === 0 ? (
          <div className="rounded-xl bg-slate-900/90 border border-slate-800 px-3 py-2.5 text-center">
            <p className="text-[10.5px] font-bold text-slate-300">
              ഇതുവരെ യാത്രാ രേഖകളില്ല — മലബാറിലെ വിവിധ പ്രദേശങ്ങളിലും വാർഡുകളിലും സഞ്ചരിക്കുമ്പോൾ സമയസഹിതം ഇവിടെ രേഖപ്പെടും.
            </p>
          </div>
        ) : (
          entries.map((entry, idx) => (
            <button
              key={entry.id}
              type="button"
              onClick={() => onFocusEntry(entry)}
              className="w-full text-left rounded-xl bg-slate-900/90 hover:bg-slate-800/95 border border-slate-800 hover:border-amber-400/55 px-2.5 py-1.5 flex items-center justify-between gap-2 cursor-pointer transition-colors"
            >
              <div className="flex items-start gap-2 min-w-0">
                <div className="flex flex-col items-center shrink-0 mt-0.5">
                  <span
                    className={`w-2.5 h-2.5 rounded-full border ${
                      idx === 0
                        ? 'bg-emerald-400 border-emerald-200'
                        : 'bg-amber-400/90 border-amber-200/80'
                    }`}
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-[10.5px] font-black text-white truncate">
                    {entry.localityMl}{' '}
                    <span className="text-amber-300 font-bold">· {entry.wardMl}</span>
                  </p>
                  <p className="text-[9px] font-semibold text-slate-300 truncate">
                    {entry.localBodyMl} · {entry.districtMl} · {entry.stateMl}
                  </p>
                  <p className="text-[8.5px] font-semibold text-slate-400 truncate">
                    {entry.roadNameMl} · {entry.vehicleMl}
                  </p>
                </div>
              </div>

              <div className="flex flex-col items-end shrink-0 gap-0.5">
                <span className="text-[9px] font-black text-sky-300 tabular-nums">
                  {entry.clockText}
                </span>
                <span className="inline-flex items-center gap-0.5 text-[8.5px] font-black text-emerald-300">
                  <MapPin className="w-2.5 h-2.5" />
                  <span>കാണൂ</span>
                </span>
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
};
