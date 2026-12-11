import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bell,
  Gift,
  Heart,
  MessageCircle,
  Sparkles,
  Trophy,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  GAME_FULLSCREEN_CHANGED_EVENT,
  isGameFullscreenActive,
} from '../../utils/lessonFlowContext';
import {
  subscribeLiveBanner,
  type LiveBannerPayload,
  type LiveNotificationCategory,
  type LiveNotificationRoute,
} from '../../utils/liveNotificationBus';
import { ProfileAvatarBadge } from '../../utils/profileAvatar';
import { sound } from '../../audio/ui-sfx/sound';
import { Z_CLASS } from '../../utils/zIndexScale';

export interface PhoneNotificationBannerProps {
  onNavigate: (route: LiveNotificationRoute) => void;
}

const AUTO_HIDE_MS = 3000;
const DISMISS_THRESHOLD_X = 56;
const DISMISS_THRESHOLD_UP = 34;

function getCategoryMeta(category: LiveNotificationCategory, isBatch: boolean): {
  labelMl: string;
  accentBg: string;
  icon: React.ReactNode;
} {
  if (isBatch) {
    return {
      labelMl: 'അറിയിപ്പുകൾ',
      accentBg: 'bg-emerald-700 text-amber-300',
      icon: <Bell className="w-4 h-4" />,
    };
  }
  switch (category) {
    case 'chat_message':
      return {
        labelMl: 'ചാറ്റ് മെസ്സേജ്',
        accentBg: 'bg-sky-600 text-white',
        icon: <MessageCircle className="w-4 h-4" />,
      };
    case 'clan_chat':
      return {
        labelMl: 'കൂട്ടായ്മ ചാറ്റ്',
        accentBg: 'bg-teal-600 text-white',
        icon: <MessageCircle className="w-4 h-4" />,
      };
    case 'gift':
      return {
        labelMl: 'പുതിയ സമ്മാനം',
        accentBg: 'bg-amber-500 text-slate-950',
        icon: <Gift className="w-4 h-4" />,
      };
    case 'friend_request':
    case 'friend_accepted':
      return {
        labelMl: 'സൗഹൃദം',
        accentBg: 'bg-emerald-600 text-white',
        icon: <UserPlus className="w-4 h-4" />,
      };
    case 'clan_invite':
      return {
        labelMl: 'കൂട്ടായ്മ ക്ഷണം',
        accentBg: 'bg-indigo-600 text-white',
        icon: <Users className="w-4 h-4" />,
      };
    case 'post_like':
      return {
        labelMl: 'പോസ്റ്റ് ലൈക്ക്',
        accentBg: 'bg-rose-500 text-white',
        icon: <Heart className="w-4 h-4" />,
      };
    case 'post_comment':
      return {
        labelMl: 'പോസ്റ്റ് കമന്റ്',
        accentBg: 'bg-amber-600 text-white',
        icon: <Sparkles className="w-4 h-4" />,
      };
    case 'duel_invite':
      return {
        labelMl: 'മത്സര ക്ഷണം',
        accentBg: 'bg-amber-700 text-white',
        icon: <Trophy className="w-4 h-4" />,
      };
    default:
      return {
        labelMl: 'അറിയിപ്പ്',
        accentBg: 'bg-emerald-700 text-white',
        icon: <Bell className="w-4 h-4" />,
      };
  }
}

export const PhoneNotificationBanner: React.FC<PhoneNotificationBannerProps> = ({
  onNavigate,
}) => {
  const [active, setActive] = useState<LiveBannerPayload | null>(null);
  const [phase, setPhase] = useState<'entering' | 'visible' | 'exiting'>('entering');
  const [exitDir, setExitDir] = useState<'up' | 'left' | 'right'>('up');
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  const queueRef = useRef<LiveBannerPayload[]>([]);
  const activeRef = useRef<LiveBannerPayload | null>(null);
  const autoHideTimerRef = useRef<number | null>(null);
  const exitTimerRef = useRef<number | null>(null);
  const pointerStartRef = useRef<{ id: number; x: number; y: number; moved: boolean } | null>(null);

  const clearTimers = useCallback(() => {
    if (autoHideTimerRef.current !== null) {
      window.clearTimeout(autoHideTimerRef.current);
      autoHideTimerRef.current = null;
    }
    if (exitTimerRef.current !== null) {
      window.clearTimeout(exitTimerRef.current);
      exitTimerRef.current = null;
    }
  }, []);

  const showNextFromQueue = useCallback(() => {
    if (isGameFullscreenActive()) {
      queueRef.current = [];
      activeRef.current = null;
      setActive(null);
      return;
    }
    const next = queueRef.current.shift() || null;
    activeRef.current = next;
    setActive(next);
    setDragOffset({ x: 0, y: 0 });
    setIsDragging(false);
    setExitDir('up');

    if (next) {
      setPhase('entering');
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          setPhase('visible');
        });
      });
    }
  }, []);

  const dismissCurrent = useCallback(
    (dir: 'up' | 'left' | 'right' = 'up') => {
      clearTimers();
      setExitDir(dir);
      setIsDragging(false);
      setDragOffset({ x: 0, y: 0 });
      setPhase('exiting');
      exitTimerRef.current = window.setTimeout(() => {
        exitTimerRef.current = null;
        showNextFromQueue();
      }, 240);
    },
    [clearTimers, showNextFromQueue]
  );

  // Schedule 3-second auto-retract whenever banner becomes visible and is not being dragged
  useEffect(() => {
    if (!active || phase !== 'visible' || isDragging) return;
    if (autoHideTimerRef.current !== null) {
      window.clearTimeout(autoHideTimerRef.current);
    }
    autoHideTimerRef.current = window.setTimeout(() => {
      autoHideTimerRef.current = null;
      dismissCurrent('up');
    }, AUTO_HIDE_MS);
    return () => {
      if (autoHideTimerRef.current !== null) {
        window.clearTimeout(autoHideTimerRef.current);
        autoHideTimerRef.current = null;
      }
    };
  }, [active, phase, isDragging, dismissCurrent]);

  // Subscribe to live banner stream
  useEffect(() => {
    const unsub = subscribeLiveBanner((payload) => {
      if (isGameFullscreenActive()) return;
      if (!activeRef.current) {
        queueRef.current.push(payload);
        showNextFromQueue();
      } else {
        // Keep queue short (latest 3) so banners stay snappy and never pile up
        queueRef.current = [...queueRef.current.slice(-2), payload];
      }
    });
    return () => {
      unsub();
      clearTimers();
    };
  }, [clearTimers, showNextFromQueue]);

  // Immediately hide visual banner if user enters fullscreen game while a toast is up
  useEffect(() => {
    const onFullscreenChanged = (ev: Event) => {
      const custom = ev as CustomEvent<{ active?: boolean }>;
      if (custom.detail?.active) {
        clearTimers();
        queueRef.current = [];
        activeRef.current = null;
        setActive(null);
      }
    };
    window.addEventListener(GAME_FULLSCREEN_CHANGED_EVENT, onFullscreenChanged);
    return () => {
      window.removeEventListener(GAME_FULLSCREEN_CHANGED_EVENT, onFullscreenChanged);
    };
  }, [clearTimers]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!active || phase === 'exiting') return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors
    }
    pointerStartRef.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      moved: false,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = pointerStartRef.current;
    if (!start || start.id !== e.pointerId) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) {
      start.moved = true;
    }
    // Allow horizontal swipe freely, upward swipe freely, and subtle downward resistance
    const clampedY = dy < 0 ? dy : Math.min(18, dy * 0.25);
    setDragOffset({ x: dx, y: clampedY });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = pointerStartRef.current;
    if (!start || start.id !== e.pointerId) return;
    pointerStartRef.current = null;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }

    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;

    if (dy <= -DISMISS_THRESHOLD_UP) {
      dismissCurrent('up');
      return;
    }
    if (dx <= -DISMISS_THRESHOLD_X) {
      dismissCurrent('left');
      return;
    }
    if (dx >= DISMISS_THRESHOLD_X) {
      dismissCurrent('right');
      return;
    }

    setIsDragging(false);
    setDragOffset({ x: 0, y: 0 });

    // Treat minimal movement as a clean tap/click to open the linked destination
    if (!start.moved && active) {
      const targetRoute = active.route;
      sound.unlockAudio();
      sound.playClick();
      dismissCurrent('up');
      onNavigate(targetRoute);
    }
  };

  const handlePointerCancel = () => {
    pointerStartRef.current = null;
    setIsDragging(false);
    setDragOffset({ x: 0, y: 0 });
  };

  if (!active) return null;

  const meta = getCategoryMeta(active.category, active.isBatch);

  let transformStyle = 'translate3d(0, 0, 0)';
  let opacityStyle = 1;
  if (phase === 'entering') {
    transformStyle = 'translate3d(0, -125%, 0)';
    opacityStyle = 0;
  } else if (phase === 'exiting') {
    if (exitDir === 'left') {
      transformStyle = 'translate3d(-120%, 0, 0)';
    } else if (exitDir === 'right') {
      transformStyle = 'translate3d(120%, 0, 0)';
    } else {
      transformStyle = 'translate3d(0, -130%, 0)';
    }
    opacityStyle = 0;
  } else if (isDragging) {
    transformStyle = `translate3d(${dragOffset.x}px, ${dragOffset.y}px, 0)`;
    const dragDist = Math.max(Math.abs(dragOffset.x), Math.max(0, -dragOffset.y) * 1.6);
    opacityStyle = Math.max(0.35, 1 - dragDist / 220);
  }

  return (
    <div
      className={`fixed top-2 sm:top-3 left-1/2 -translate-x-1/2 w-[min(94vw,410px)] ${Z_CLASS.TOAST} pointer-events-none px-1`}
      role="status"
      aria-live="polite"
    >
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        style={{
          transform: transformStyle,
          opacity: opacityStyle,
          transition: isDragging
            ? 'none'
            : 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease',
          touchAction: 'none',
        }}
        className="pointer-events-auto select-none cursor-grab active:cursor-grabbing rounded-2xl border border-emerald-200/90 dark:border-emerald-700/80 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md shadow-[0_14px_38px_-10px_rgba(6,78,59,0.38)] overflow-hidden"
      >
        <div className="px-3.5 py-2.5 flex items-start gap-3">
          {/* Left Avatar or Category Icon Badge */}
          <div className="relative shrink-0 mt-0.5">
            {active.peer && !active.isBatch ? (
              <div className="relative">
                <ProfileAvatarBadge
                  avatarEmblemId={active.peer.avatarEmblemId}
                  displayName={active.peer.displayName}
                  rankTier={active.peer.rankTier}
                  size="sm"
                />
                <span
                  className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center ring-2 ring-white dark:ring-slate-900 ${meta.accentBg}`}
                >
                  {React.cloneElement(meta.icon as React.ReactElement<{ className?: string }>, {
                    className: 'w-2.5 h-2.5',
                  })}
                </span>
              </div>
            ) : (
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shadow-xs ${meta.accentBg}`}
              >
                {meta.icon}
                {active.isBatch && (
                  <span className="sr-only">{active.batchCount}</span>
                )}
              </div>
            )}
          </div>

          {/* Right Content */}
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-black tracking-wide text-emerald-700 dark:text-emerald-300 truncate">
                {meta.labelMl}
              </span>
              <span className="text-[10px] font-bold text-slate-400 shrink-0">
                {active.isBatch ? `${active.batchCount} എണ്ണം` : 'ഇപ്പോൾ'}
              </span>
            </div>
            <p className="text-xs sm:text-[13px] font-black text-slate-900 dark:text-white leading-snug line-clamp-1 mt-0.5">
              {active.titleMl}
            </p>
            <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 leading-snug line-clamp-2 mt-0.5">
              {active.bodyMl}
            </p>
          </div>
        </div>

        {/* Subtle Phone Swipe Handle Pill */}
        <div className="pb-1.5 flex justify-center">
          <span
            aria-hidden="true"
            className="w-10 h-1 rounded-full bg-slate-300/80 dark:bg-slate-600/80"
          />
        </div>
      </div>
    </div>
  );
};
