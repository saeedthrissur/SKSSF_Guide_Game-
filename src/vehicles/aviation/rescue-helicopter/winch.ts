/**
 * Rescue Helicopter Winch & Relief-Crate Drop State Machine.
 * Handles 4-crate loading at the helipad and precision winch lowering onto city flood terraces.
 */

export const HELI_MAX_CRATES = 4;

export interface HelicopterWinchState {
  cratesLoaded: number;
  dropping: boolean;
  ropeProgress: number; // 0 (retracted) -> 1 (released at rooftop)
  targetDropId: string | null;
}

export function createInitialWinchState(cratesLoaded = HELI_MAX_CRATES): HelicopterWinchState {
  return {
    cratesLoaded: Math.max(0, Math.min(HELI_MAX_CRATES, cratesLoaded)),
    dropping: false,
    ropeProgress: 0,
    targetDropId: null,
  };
}

export function startWinchDrop(
  state: HelicopterWinchState,
  targetDropId: string
): HelicopterWinchState {
  if (state.dropping || state.cratesLoaded <= 0) return state;
  return {
    ...state,
    dropping: true,
    ropeProgress: 0.02,
    targetDropId,
  };
}

export function stepWinchAnimation(
  state: HelicopterWinchState,
  dt: number
): { nextState: HelicopterWinchState; crateReleased: boolean; completedDropId: string | null } {
  if (!state.dropping) {
    return { nextState: state, crateReleased: false, completedDropId: null };
  }
  const nextProgress = state.ropeProgress + Math.min(0.06, dt) * 0.45;
  if (nextProgress >= 1) {
    const completedDropId = state.targetDropId;
    return {
      nextState: {
        cratesLoaded: Math.max(0, state.cratesLoaded - 1),
        dropping: false,
        ropeProgress: 0,
        targetDropId: null,
      },
      crateReleased: true,
      completedDropId,
    };
  }
  return {
    nextState: { ...state, ropeProgress: nextProgress },
    crateReleased: false,
    completedDropId: null,
  };
}

export function reloadHelipadCrates(state: HelicopterWinchState): HelicopterWinchState {
  return {
    ...state,
    cratesLoaded: HELI_MAX_CRATES,
  };
}
