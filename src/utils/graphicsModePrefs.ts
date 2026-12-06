export type AppGraphicsMode = '3d' | '2d';

const GRAPHICS_MODE_KEY = 'skssf_graphics_mode_v1';
const GRAPHICS_CHOSEN_KEY = 'skssf_graphics_mode_chosen_v1';

type GraphicsListener = (mode: AppGraphicsMode) => void;
const listeners = new Set<GraphicsListener>();

function readStoredMode(): AppGraphicsMode {
  if (typeof window === 'undefined') return '3d';
  try {
    const raw = window.localStorage.getItem(GRAPHICS_MODE_KEY);
    return raw === '2d' ? '2d' : '3d';
  } catch {
    return '3d';
  }
}

export function getGraphicsMode(): AppGraphicsMode {
  return readStoredMode();
}

export function hasChosenGraphicsMode(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return window.localStorage.getItem(GRAPHICS_CHOSEN_KEY) === '1';
  } catch {
    return false;
  }
}

export function setGraphicsMode(mode: AppGraphicsMode, markChosen = true): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(GRAPHICS_MODE_KEY, mode);
      if (markChosen) {
        window.localStorage.setItem(GRAPHICS_CHOSEN_KEY, '1');
      }
    } catch {
      // Ignore storage quota errors
    }
  }
  listeners.forEach((cb) => {
    try {
      cb(mode);
    } catch {
      // Ignore listener errors
    }
  });
}

export function subscribeGraphicsMode(cb: GraphicsListener): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}
