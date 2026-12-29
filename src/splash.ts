// The launch splash is plain HTML in index.html, so it shows before this bundle has loaded. The first
// screen that is ready takes it down.

/** From page load: long enough for the logo's fade-in (0.4s) to finish on a fast start. */
const SHOWN_MS = 500;
const FADE_MS = 250;

let hidden: Promise<void> | undefined;

/** Fades the splash out. Resolves as the fade starts, so an entrance can play underneath it. */
export function hideSplash(): Promise<void> {
  hidden ??= new Promise((resolve) => {
    setTimeout(
      () => {
        const splash = document.getElementById('splash');
        splash?.classList.add('out');
        setTimeout(() => splash?.remove(), FADE_MS);
        resolve();
      },
      Math.max(0, SHOWN_MS - performance.now()),
    );
  });
  return hidden;
}
