import { useCallback, useEffect, useRef } from 'react';

// After an action that finishes asynchronously (payment -> Kafka -> Lambdas), check a few
// more times and then stop. No endless polling.
const DEFAULT_DELAYS_MS = [3000, 8000, 15000];

export default function useFollowUps(load, delays = DEFAULT_DELAYS_MS) {
  const timers = useRef([]);

  const cancel = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);

  const schedule = useCallback(() => {
    cancel();
    timers.current = delays.map((delay) => setTimeout(load, delay));
  }, [cancel, delays, load]);

  useEffect(() => cancel, [cancel]);

  return schedule;
}
