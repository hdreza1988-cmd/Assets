import React, { useCallback, useRef, useState } from 'react';

interface SwipeOptions {
  onSwipeLeft: () => void;
  onSwipeRight: () => void;
  threshold?: number;
  maxVisualDrag?: number;
}

interface SwipeSession {
  pointerId: number;
  startX: number;
  startY: number;
  lockedAxis: 'x' | 'y' | null;
  captured: boolean;
}

/**
 * Unified horizontal swipe/drag gesture for mobile touch & desktop pointer.
 * Keeps vertical page scrolling smooth (pair with `touch-pan-y`) and preserves
 * normal clicks/taps on inner buttons when movement is under the drag threshold.
 */
export function useSwipeGesture({
  onSwipeLeft,
  onSwipeRight,
  threshold = 34,
  maxVisualDrag = 64,
}: SwipeOptions) {
  const sessionRef = useRef<SwipeSession | null>(null);
  const suppressClickUntilRef = useRef(0);
  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const reset = useCallback(() => {
    sessionRef.current = null;
    setDragX(0);
    setIsDragging(false);
  }, []);

  const onPointerDown = useCallback((e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('[data-no-swipe="true"]')) return;
    sessionRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lockedAxis: null,
      captured: false,
    };
  }, []);

  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      const s = sessionRef.current;
      if (!s || s.pointerId !== e.pointerId) return;

      const dx = e.clientX - s.startX;
      const dy = e.clientY - s.startY;

      if (!s.lockedAxis) {
        if (Math.abs(dx) < 12 && Math.abs(dy) < 12) return;
        s.lockedAxis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
      }

      if (s.lockedAxis !== 'x') return;

      if (!s.captured) {
        s.captured = true;
        setIsDragging(true);
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // ignore if target cannot capture pointer
        }
      }

      const clamped = Math.max(-maxVisualDrag, Math.min(maxVisualDrag, dx * 0.48));
      setDragX(clamped);
    },
    [maxVisualDrag]
  );

  const finishPointer = useCallback(
    (e: React.PointerEvent<HTMLElement>, cancelled = false) => {
      const s = sessionRef.current;
      if (!s || s.pointerId !== e.pointerId) return;

      const dx = e.clientX - s.startX;
      const wasHorizontalDrag = s.lockedAxis === 'x' && Math.abs(dx) > 10;

      if (s.captured) {
        try {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
        } catch {
          // ignore release errors
        }
      }

      if (wasHorizontalDrag) {
        suppressClickUntilRef.current = Date.now() + 240;
      }

      if (!cancelled && s.lockedAxis === 'x') {
        if (dx <= -threshold) {
          onSwipeLeft();
        } else if (dx >= threshold) {
          onSwipeRight();
        }
      }

      reset();
    },
    [onSwipeLeft, onSwipeRight, reset, threshold]
  );

  const onPointerUp = useCallback(
    (e: React.PointerEvent<HTMLElement>) => finishPointer(e, false),
    [finishPointer]
  );

  const onPointerCancel = useCallback(
    (e: React.PointerEvent<HTMLElement>) => finishPointer(e, true),
    [finishPointer]
  );

  const isClickSuppressed = useCallback(() => Date.now() < suppressClickUntilRef.current, []);

  return {
    dragX,
    isDragging,
    isClickSuppressed,
    swipeHandlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel,
    },
  };
}
