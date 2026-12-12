/**
 * Google Maps-Style Visited Places Timeline Store (`ടൈംലൈൻ`)
 *
 * Persists timestamped visits across Localities, Wards, Grama Panchayats / Municipalities,
 * Districts, and States inside `localStorage`, deduplicating back-to-back duplicates so both
 * the top `(i)` Info Panel and the In-Game Phone Map Timeline can inspect recent journeys.
 */

export interface VisitedPlaceTimelineEntry {
  id: string;
  localityMl: string;
  roadNameMl: string;
  wardMl: string;
  localBodyMl: string;
  districtMl: string;
  stateMl: string;
  vehicleMl: string;
  clockText: string;
  dayLabel: string;
  visitedAtMs: number;
  x: number;
  z: number;
}

const STORAGE_KEY = 'skssf_visited_places_timeline_v1';
const MAX_TIMELINE_ENTRIES = 80;

export function loadVisitedPlacesTimeline(): VisitedPlaceTimelineEntry[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is VisitedPlaceTimelineEntry =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.localityMl === 'string' &&
        typeof item.wardMl === 'string'
    );
  } catch {
    return [];
  }
}

export function recordVisitedPlaceTimeline(
  entry: Omit<VisitedPlaceTimelineEntry, 'id' | 'visitedAtMs'>
): VisitedPlaceTimelineEntry[] {
  const existing = loadVisitedPlacesTimeline();
  const latest = existing[0];
  const now = Date.now();

  // Deduplicate identical consecutive locality+ward visits
  if (
    latest &&
    latest.localityMl === entry.localityMl &&
    latest.wardMl === entry.wardMl &&
    latest.localBodyMl === entry.localBodyMl
  ) {
    return existing;
  }

  const nextEntry: VisitedPlaceTimelineEntry = {
    ...entry,
    id: `visit_${now}_${Math.floor(Math.random() * 10000)}`,
    visitedAtMs: now,
  };

  const updated = [nextEntry, ...existing].slice(0, MAX_TIMELINE_ENTRIES);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore quota errors gracefully
  }
  return updated;
}

export function clearVisitedPlacesTimeline(): VisitedPlaceTimelineEntry[] {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors gracefully
  }
  return [];
}
