/**
 * Exit animation for something React is about to remove: a copy of it slides off the screen while
 * the real element goes at once, revealing what is underneath. Reverses `sheet-up` (`right`:
 * reverses `slide-next`).
 *
 * Call while `el` is still in the page; the returned function starts the animation. `backdrop`:
 * `el` is a sheet's dimmed layer, which fades while only its panel slides. `zIndex`: the default
 * covers the tab bar.
 */
export function prepareSlideAway(el: HTMLElement, { backdrop = false, right = false, zIndex = 30 } = {}): () => void {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  const rect = el.getBoundingClientRect();
  const ghost = el.cloneNode(true) as HTMLElement;
  // a clone would replay the entrance animations
  for (const node of [ghost, ...ghost.querySelectorAll('.sheet-up, .fade-in, .slide-next')]) {
    node.classList.remove('sheet-up', 'fade-in', 'slide-next');
  }
  // a clone starts scrolled to the top
  const scrollers = (root: HTMLElement) => [root, ...root.querySelectorAll<HTMLElement>('.scroll-area')];
  const scrolled = scrollers(el).map((s) => s.scrollTop);
  ghost.inert = true;
  ghost.style.pointerEvents = 'none';
  ghost.style.willChange = 'transform';
  if (!backdrop) {
    Object.assign(ghost.style, {
      position: 'fixed',
      top: `${rect.top}px`,
      left: `${rect.left}px`,
      width: `${rect.width}px`,
      height: `${rect.height}px`,
      zIndex: String(zIndex),
      background: 'var(--color-neutral-950)', // opaque over the page it reveals
    });
  }

  return () => {
    document.body.append(ghost);
    scrollers(ghost).forEach((s, i) => (s.scrollTop = scrolled[i] ?? 0));
    // Down (the workout screen): eases in and out, as long as its rise, not a sudden drop.
    const timing: KeyframeAnimationOptions = right
      ? { duration: 200, easing: 'cubic-bezier(0.7, 0, 0.8, 0.1)', fill: 'forwards' }
      : { duration: 340, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'forwards' };
    const panel = (backdrop && ghost.firstElementChild) || ghost;
    const slide = panel.animate({ transform: right ? 'translateX(100%)' : 'translateY(100%)' }, timing);
    if (backdrop) ghost.animate({ opacity: 0 }, timing);
    void slide.finished.finally(() => ghost.remove());
  };
}
