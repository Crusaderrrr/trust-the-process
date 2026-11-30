import { useRef, useState } from 'react';
import { useNavigationType } from 'react-router';
import { prepareSlideAway } from './slideAway';

/** A page that slides in from the right when opened and back out on Back. */
export function useSidePage() {
  const ref = useRef<HTMLDivElement>(null);
  // not when returning to it from a page further in
  const [opened] = useState(useNavigationType() === 'PUSH');
  const slideOut = () => {
    // the whole scroll area, so the copy covers the screen; below the tab bar, which stays put
    prepareSlideAway(ref.current!.closest('main')!, { right: true, zIndex: 10 })();
  };
  return { ref, className: opened ? 'slide-next' : '', slideOut };
}
