/**
 * Persistent Player Energy & Health Vitality Store (mirrors Vehicle Fuel loop).
 * Strictly non-violent & halal: restored at Malabar Tea Shops (مَقْهَى الشَّايِ),
 * free vending machines, rest benches, or optional POV Exercise!
 */
export const VITALITY_STORAGE_KEY = 'skssf_player_vitality_v1';

export interface PlayerVitalityState {
  energyPct: number; // 0..100
  healthPct: number; // 0..100
  teaMealsHad: number;
  exerciseSessions: number;
}

const DEFAULT_VITALITY: PlayerVitalityState = {
  energyPct: 92,
  healthPct: 96,
  teaMealsHad: 0,
  exerciseSessions: 0,
};

type VitalityListener = (state: PlayerVitalityState) => void;
const listeners = new Set<VitalityListener>();
let memoryState: PlayerVitalityState | null = null;

function clampPct(v: number): number {
  return Math.max(0, Math.min(100, Math.round(v * 10) / 10));
}

function persist(next: PlayerVitalityState): void {
  memoryState = next;
  try {
    localStorage.setItem(VITALITY_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore quota/privacy failures
  }
  for (const cb of listeners) cb(next);
}

export function loadVitality(): PlayerVitalityState {
  if (memoryState) return memoryState;
  try {
    const raw = localStorage.getItem(VITALITY_STORAGE_KEY);
    if (!raw) {
      memoryState = { ...DEFAULT_VITALITY };
      return memoryState;
    }
    const p = JSON.parse(raw) as Partial<PlayerVitalityState>;
    memoryState = {
      energyPct: typeof p.energyPct === 'number' ? clampPct(p.energyPct) : DEFAULT_VITALITY.energyPct,
      healthPct: typeof p.healthPct === 'number' ? clampPct(p.healthPct) : DEFAULT_VITALITY.healthPct,
      teaMealsHad: typeof p.teaMealsHad === 'number' ? Math.max(0, Math.floor(p.teaMealsHad)) : 0,
      exerciseSessions:
        typeof p.exerciseSessions === 'number' ? Math.max(0, Math.floor(p.exerciseSessions)) : 0,
    };
    return memoryState;
  } catch {
    memoryState = { ...DEFAULT_VITALITY };
    return memoryState;
  }
}

export function consumeVitality(energyDelta: number, healthDelta = 0): PlayerVitalityState {
  const cur = loadVitality();
  const next: PlayerVitalityState = {
    ...cur,
    energyPct: clampPct(cur.energyPct - Math.max(0, energyDelta)),
    healthPct: clampPct(cur.healthPct - Math.max(0, healthDelta)),
  };
  persist(next);
  return next;
}

export function restoreVitalityFromMeal(
  energyBoost: number,
  healthBoost: number
): PlayerVitalityState {
  const cur = loadVitality();
  const next: PlayerVitalityState = {
    ...cur,
    energyPct: clampPct(cur.energyPct + energyBoost),
    healthPct: clampPct(cur.healthPct + healthBoost),
    teaMealsHad: cur.teaMealsHad + 1,
  };
  persist(next);
  return next;
}

export function completePovExercise(
  energyBoost = 12,
  healthBoost = 18
): PlayerVitalityState {
  const cur = loadVitality();
  const next: PlayerVitalityState = {
    ...cur,
    energyPct: clampPct(cur.energyPct + energyBoost),
    healthPct: clampPct(cur.healthPct + healthBoost),
    exerciseSessions: cur.exerciseSessions + 1,
  };
  persist(next);
  return next;
}

export function resetVitality(): PlayerVitalityState {
  const next = { ...DEFAULT_VITALITY };
  persist(next);
  return next;
}

export function subscribeVitality(cb: VitalityListener): () => void {
  listeners.add(cb);
  cb(loadVitality());
  return () => {
    listeners.delete(cb);
  };
}
