import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Sheet as GlisseSheet } from 'glisse';
import { t } from '../i18n';

const CLOSE_MS = 400; // Glisse's slide-out; the parent unmounts us after it

/** Glass bottom sheet (Glisse): drag down, Escape or a tap outside close it. */
export default function Sheet({
  title,
  onClose,
  children,
  full = false,
}: {
  title?: string;
  onClose: () => void;
  children: ReactNode;
  full?: boolean;
}) {
  // Glisse animates out when `open` flips; only then is the parent told, so it can unmount us.
  const [open, setOpen] = useState(true);
  const timer = useRef<number>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const ask = (next: boolean) => {
    if (next || !open) return;
    setOpen(false);
    timer.current = window.setTimeout(onClose, CLOSE_MS);
  };
  return (
    <GlisseSheet
      open={open}
      onOpenChange={ask}
      title={title}
      closeButton
      snapPoints={full ? [0.92] : undefined}
      aria-label={title ?? t('common.close')}
    >
      <div className="flex min-h-0 flex-col">{children}</div>
    </GlisseSheet>
  );
}
