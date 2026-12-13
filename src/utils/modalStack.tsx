import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ModalId } from '../types/appContracts';

/**
 * Reference-counted body scroll lock hook preventing background scroll-bleed on
 * iOS Safari & Android Chrome when stacked modals/drawers are open.
 */
let activeScrollLocks = 0;
let savedOverflow = '';
let savedPaddingRight = '';

export function useBodyScrollLock(locked: boolean): void {
  useEffect(() => {
    if (!locked || typeof document === 'undefined') return;
    if (activeScrollLocks === 0) {
      savedOverflow = document.body.style.overflow;
      savedPaddingRight = document.body.style.paddingRight;
      const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
      document.body.style.overflow = 'hidden';
      if (scrollbarWidth > 0) {
        document.body.style.paddingRight = `${scrollbarWidth}px`;
      }
    }
    activeScrollLocks += 1;

    return () => {
      activeScrollLocks = Math.max(0, activeScrollLocks - 1);
      if (activeScrollLocks === 0) {
        document.body.style.overflow = savedOverflow;
        document.body.style.paddingRight = savedPaddingRight;
      }
    };
  }, [locked]);
}

interface StackEntry {
  id: ModalId;
  onClose: () => void;
}

interface ModalHistoryStackContextValue {
  stack: ModalId[];
  topModalId: ModalId | null;
  hasOpenModal: boolean;
  pushModal: (id: ModalId, onClose: () => void) => void;
  popModal: (id?: ModalId) => void;
  closeTopModal: () => void;
}

const ModalHistoryStackContext = createContext<ModalHistoryStackContextValue | null>(null);

const HISTORY_MARKER_KEY = '__skssfModalId';

/**
 * Centralized Modal History Stack Provider:
 * - Syncs stacked drawers/modals cleanly with `window.history.pushState` / `popstate`
 *   so pressing the Android hardware Back button closes the top-most modal layer-by-layer
 *   instead of exiting the PWA.
 * - Closes the top-most modal on keyboard `Escape`.
 * - Automatically locks background body scrolling while any modal is open.
 */
export const ModalHistoryStackProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const entriesRef = useRef<StackEntry[]>([]);
  const [stack, setStack] = useState<ModalId[]>([]);
  const ignoreNextPopCountRef = useRef(0);

  useBodyScrollLock(stack.length > 0);

  const syncStateFromRef = useCallback(() => {
    setStack(entriesRef.current.map((e) => e.id));
  }, []);

  const pushModal = useCallback(
    (id: ModalId, onClose: () => void) => {
      const existingIdx = entriesRef.current.findIndex((e) => e.id === id);
      if (existingIdx !== -1) {
        entriesRef.current[existingIdx] = { id, onClose };
        return;
      }
      entriesRef.current = [...entriesRef.current, { id, onClose }];
      syncStateFromRef();

      if (typeof window !== 'undefined' && window.history?.pushState) {
        try {
          const currentState =
            window.history.state && typeof window.history.state === 'object'
              ? window.history.state
              : {};
          window.history.pushState({ ...currentState, [HISTORY_MARKER_KEY]: id }, '');
        } catch {
          // Ignore sandboxed iframe history restrictions
        }
      }
    },
    [syncStateFromRef]
  );

  const popModal = useCallback(
    (id?: ModalId) => {
      if (entriesRef.current.length === 0) return;
      const targetIdx =
        id !== undefined
          ? entriesRef.current.findIndex((e) => e.id === id)
          : entriesRef.current.length - 1;
      if (targetIdx === -1) return;

      const isTop = targetIdx === entriesRef.current.length - 1;
      const [removed] = entriesRef.current.splice(targetIdx, 1);
      syncStateFromRef();

      if (
        isTop &&
        removed &&
        typeof window !== 'undefined' &&
        window.history?.state &&
        typeof window.history.state === 'object' &&
        (window.history.state as Record<string, unknown>)[HISTORY_MARKER_KEY] === removed.id
      ) {
        try {
          ignoreNextPopCountRef.current += 1;
          (window as unknown as { __SKSSF_MODAL_POP_GUARD__?: boolean }).__SKSSF_MODAL_POP_GUARD__ = true;
          window.history.back();
          window.setTimeout(() => {
            (window as unknown as { __SKSSF_MODAL_POP_GUARD__?: boolean }).__SKSSF_MODAL_POP_GUARD__ = false;
          }, 80);
        } catch {
          ignoreNextPopCountRef.current = Math.max(0, ignoreNextPopCountRef.current - 1);
          (window as unknown as { __SKSSF_MODAL_POP_GUARD__?: boolean }).__SKSSF_MODAL_POP_GUARD__ = false;
        }
      }
    },
    [syncStateFromRef]
  );

  const closeTopModal = useCallback(() => {
    const top = entriesRef.current[entriesRef.current.length - 1];
    if (!top) return;
    popModal(top.id);
    top.onClose();
  }, [popModal]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handlePopState = () => {
      if (ignoreNextPopCountRef.current > 0) {
        ignoreNextPopCountRef.current -= 1;
        return;
      }
      const top = entriesRef.current[entriesRef.current.length - 1];
      if (!top) return;
      entriesRef.current = entriesRef.current.slice(0, -1);
      syncStateFromRef();
      top.onClose();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const top = entriesRef.current[entriesRef.current.length - 1];
      if (!top) return;
      e.preventDefault();
      closeTopModal();
    };

    window.addEventListener('popstate', handlePopState);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [closeTopModal, syncStateFromRef]);

  const value = useMemo<ModalHistoryStackContextValue>(
    () => ({
      stack,
      topModalId: stack.length > 0 ? stack[stack.length - 1] : null,
      hasOpenModal: stack.length > 0,
      pushModal,
      popModal,
      closeTopModal,
    }),
    [stack, pushModal, popModal, closeTopModal]
  );

  return (
    <ModalHistoryStackContext.Provider value={value}>
      {children}
    </ModalHistoryStackContext.Provider>
  );
};

export function useModalStack(): ModalHistoryStackContextValue {
  const ctx = useContext(ModalHistoryStackContext);
  if (!ctx) {
    // Graceful no-op fallback if called outside provider during unit tests or isolated renders
    return {
      stack: [],
      topModalId: null,
      hasOpenModal: false,
      pushModal: () => {},
      popModal: () => {},
      closeTopModal: () => {},
    };
  }
  return ctx;
}

/**
 * Convenience hook for any modal or drawer: automatically registers with
 * `ModalHistoryStackProvider` (handling hardware Back + Escape + body scroll lock)
 * whenever `isOpen` is true.
 */
export function useRegisterModal(id: ModalId, isOpen: boolean, onClose: () => void): void {
  const { pushModal, popModal } = useModalStack();
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;
    pushModal(id, () => onCloseRef.current());
    return () => {
      popModal(id);
    };
  }, [id, isOpen, pushModal, popModal]);
}
