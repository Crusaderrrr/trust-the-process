import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Sheet as GlisseSheet } from 'glisse';
import { t } from '../i18n';

const CLOSE_MS = 400; // Glisse's slide-out; the parent unmounts us after it

/**
 * Glass bottom sheet (Glisse): drag down, Escape or a tap outside close it. `closed`: the owner
 * closes it, e.g. after a pick; it slides out first and `onClose` follows, as for the others.
 */
export default function Sheet({
  title,
  onClose,
  children,
  full = false,
  closed = false,
  leading,
  solid = false,
}: {
  title?: string;
  onClose: () => void;
  children: ReactNode;
  full?: boolean;
  closed?: boolean;
  /** A button at the top's near corner, mirroring the close button. */
  leading?: ReactNode;
  /** Nearly opaque, for a form that must not compete with what is behind it. */
  solid?: boolean;
}) {
  // Glisse animates out when `open` flips; only then is the parent told, so it can unmount us.
  const [open, setOpen] = useState(true);
  const timer = useRef<number>(undefined);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  // Opening focuses the first button inside, which then wears a focus ring as if picked.
  // Focus the sheet itself instead: still inside it, for keyboards and screen readers.
  useEffect(() => {
    const frame = requestAnimationFrame(() => dialog.current?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(frame);
  }, []);

  const shown = open && !closed;
  const ask = (next: boolean) => {
    if (next || !shown) return;
    setOpen(false);
    timer.current = window.setTimeout(onClose, CLOSE_MS);
  };
  // Closed by the owner: the same slide out, then onClose (this render's, which knows why).
  useEffect(() => {
    if (closed && open) timer.current = window.setTimeout(onClose, CLOSE_MS);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the owner closes it
  }, [closed]);
  return (
    <GlisseSheet
      ref={dialog}
      tabIndex={-1}
      style={{ outline: 'none' }}
      open={shown}
      onOpenChange={ask}
      title={title}
      closeButton
      action={leading}
      className={[leading && 'sheet-leading', solid && 'ui-sheet-solid'].filter(Boolean).join(' ') || undefined}
      // 85%, not more: the sheet also rises above the home indicator, and taller puts its grabber under the camera
      snapPoints={full ? [0.85] : undefined}
      aria-label={title ?? t('common.close')}
    >
      {/* A tall sheet's content fills it exactly, so it can keep a footer in view under its own scroller. */}
      <div className={`flex min-h-0 flex-col ${full ? 'h-full' : ''}`}>{children}</div>
    </GlisseSheet>
  );
}
