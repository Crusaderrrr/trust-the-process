import { useEffect, useRef, useState } from 'react';
import { Button, Dialog } from 'glisse';
import { t } from '../i18n';

type Ask = { message: string; resolve: (ok: boolean) => void };
let show: ((ask: Ask | null) => void) | null = null;

/** Glass replacement for `window.confirm`: resolves true on OK. Needs <ConfirmHost /> mounted. */
export function confirmAsync(message: string): Promise<boolean> {
  return new Promise((resolve) => {
    if (show) show({ message, resolve });
    else resolve(window.confirm(message)); // host not mounted yet
  });
}

export function ConfirmHost() {
  const [ask, setAsk] = useState<Ask | null>(null);
  useEffect(() => {
    show = setAsk;
    return () => void (show = null);
  }, []);
  // Opening focuses Cancel, which then wears Glisse's focus ring as if picked (as in Sheet).
  const dialog = useRef<HTMLDialogElement>(null);
  const open = ask !== null;
  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => dialog.current?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(frame);
  }, [open]);
  const answer = (ok: boolean) => {
    ask?.resolve(ok);
    setAsk(null);
  };
  return (
    <Dialog
      ref={dialog}
      tabIndex={-1}
      style={{ outline: 'none' }}
      open={open}
      onOpenChange={(o) => o || answer(false)}
      title={ask?.message}
      actions={
        <>
          <Button onClick={() => answer(false)}>{t('common.cancel')}</Button>
          <Button variant="filled" onClick={() => answer(true)}>
            {t('common.ok')}
          </Button>
        </>
      }
    />
  );
}
