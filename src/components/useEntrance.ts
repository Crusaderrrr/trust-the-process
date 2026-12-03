import { useEffect, useState, type RefObject } from 'react';

/**
 * Entrance for a page whose content arrives in steps (data, then pictures): its sections are
 * mounted hidden, and rise in one after another only once everything is there and laid out.
 * Animated straight at mount, the frames went to building the page and to late content popping
 * in, which read as a stall. Returns the class for the sections' container (`stagger-*`, index.css).
 *
 * `ready`: the data is loaded. Pictures in the container are then given a moment to decode
 * (lazy ones are left out: they wait to be scrolled to). If `ready` never comes, say a failed
 * query, the page shows anyway.
 */
export function useEntrance(ready: boolean, container: RefObject<HTMLElement | null>): string {
  const [phase, setPhase] = useState<'wait' | 'in' | 'done'>('wait');

  useEffect(() => {
    if (phase !== 'wait') return;
    let cancelled = false;
    let frame = 0;
    // Two frames: the first lays out what just mounted (Glisse fits its glass), the second starts clean.
    const start = () => {
      if (cancelled) return;
      frame = requestAnimationFrame(() => (frame = requestAnimationFrame(() => setPhase('in'))));
    };
    if (!ready) {
      const fallback = setTimeout(start, 1500);
      return () => {
        cancelled = true;
        clearTimeout(fallback);
      };
    }
    const images = [...(container.current?.querySelectorAll('img') ?? [])].filter((i) => i.loading !== 'lazy');
    const decoded = Promise.all(images.map((i) => i.decode().catch(() => {})));
    void Promise.race([decoded, new Promise((r) => setTimeout(r, 700))]).then(start);
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [ready, phase, container]);

  // Off once it has played, so sections that mount later (a tab switch) just appear.
  useEffect(() => {
    if (phase !== 'in') return;
    const timer = setTimeout(() => setPhase('done'), 900);
    return () => clearTimeout(timer);
  }, [phase]);

  return phase === 'wait' ? 'stagger-wait' : phase === 'in' ? 'stagger-in' : '';
}
