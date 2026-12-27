import { useState, useEffect, useRef, useCallback } from 'react';

interface UseIdleTimerOptions {
  timeoutMinutes?: number;
  warningSeconds?: number;
  enabled?: boolean;
  onTimeout: () => void;
}

export function useIdleTimer({
  timeoutMinutes = 15,
  warningSeconds = 60,
  enabled = true,
  onTimeout,
}: UseIdleTimerOptions) {
  const [isWarningOpen, setIsWarningOpen] = useState(false);
  const [secondsRemaining, setSecondsRemaining] = useState(warningSeconds);
  const lastActiveRef = useRef<number>(Date.now());
  const onTimeoutRef = useRef(onTimeout);

  useEffect(() => {
    onTimeoutRef.current = onTimeout;
  }, [onTimeout]);

  const resetTimer = useCallback(() => {
    lastActiveRef.current = Date.now();
    setIsWarningOpen(false);
    setSecondsRemaining(warningSeconds);
  }, [warningSeconds]);

  useEffect(() => {
    if (!enabled) {
      setIsWarningOpen(false);
      return;
    }

    // Initialize last active time when enabled
    lastActiveRef.current = Date.now();

    let lastThrottledUpdate = 0;
    const handleUserActivity = () => {
      const now = Date.now();
      // Throttle activity updates to once per second
      if (now - lastThrottledUpdate > 1000) {
        lastThrottledUpdate = now;
        lastActiveRef.current = now;
        setIsWarningOpen((prev) => {
          if (prev) {
            // Dismiss warning if user interacts during warning period
            return false;
          }
          return prev;
        });
      }
    };

    const activityEvents: (keyof WindowEventMap)[] = [
      'mousemove',
      'mousedown',
      'keydown',
      'touchstart',
      'scroll',
      'click',
    ];

    activityEvents.forEach((evt) => {
      window.addEventListener(evt, handleUserActivity, { passive: true });
    });

    const checkInterval = setInterval(() => {
      const now = Date.now();
      const elapsedMs = now - lastActiveRef.current;
      const totalTimeoutMs = timeoutMinutes * 60 * 1000;
      const warningStartMs = Math.max(0, totalTimeoutMs - warningSeconds * 1000);

      if (elapsedMs >= totalTimeoutMs) {
        setIsWarningOpen(false);
        onTimeoutRef.current();
      } else if (elapsedMs >= warningStartMs) {
        setIsWarningOpen(true);
        const remainingSec = Math.max(0, Math.ceil((totalTimeoutMs - elapsedMs) / 1000));
        setSecondsRemaining(remainingSec);
      } else {
        setIsWarningOpen(false);
      }
    }, 1000);

    return () => {
      activityEvents.forEach((evt) => {
        window.removeEventListener(evt, handleUserActivity);
      });
      clearInterval(checkInterval);
    };
  }, [timeoutMinutes, warningSeconds, enabled]);

  return {
    isWarningOpen,
    secondsRemaining,
    resetTimer,
  };
}
