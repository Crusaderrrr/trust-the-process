import { useState } from 'react';
import { Button } from 'glisse';
import GripIcon from '../../components/GripIcon';
import Icon, { type IconName } from '../../components/Icon';
import Sheet from '../../components/Sheet';
import { introKeys } from '../../domain/guide';
import { markSeen } from '../../repositories/guide';
import { t } from '../../i18n';

const STEPS = [
  { id: 'log', icon: 'dumbbell' },
  { id: 'yours', icon: 'plan' },
  { id: 'import', icon: 'download' },
] as const satisfies readonly { id: string; icon: IconName }[];

/** Three short cards for a first visit. Any way of closing it counts as seen. */
export default function Welcome({ onClose }: { onClose?: () => void }) {
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
  const { id, icon } = STEPS[step]!;
  const last = step === STEPS.length - 1;

  return (
    <Sheet
      title={t('guide.welcome')}
      closed={done}
      onClose={() => {
        markSeen(introKeys());
        onClose?.();
      }}
    >
      <div className="flex flex-col items-center gap-3 pb-2 text-center">
        <span className="ui-row-accent flex h-14 w-14 items-center justify-center rounded-2xl">
          <Icon name={icon} className="h-7 w-7" />
        </span>
        <h2 className="text-xl font-bold">{t(`guide.welcome.${id}.title`)}</h2>
        {/* one height for all three, so the buttons stay under the thumb */}
        <p className="min-h-24 text-neutral-300">{t(`guide.welcome.${id}.body`)}</p>
        <div className="flex h-7 gap-4" aria-hidden>
          {id === 'yours' && (['wide', 'narrow', 'rope', 'v_bar'] as const).map((g) => <GripIcon key={g} grip={g} className="h-7 w-7" />)}
        </div>
        <Button size="lg" variant="filled" className="w-full" onClick={() => (last ? setDone(true) : setStep(step + 1))}>
          {last ? t('guide.start') : t('guide.next')}
        </Button>
        <button type="button" className={`text-sm text-neutral-400 ${last ? 'invisible' : ''}`} onClick={() => setDone(true)}>
          {t('guide.skip')}
        </button>
      </div>
    </Sheet>
  );
}
