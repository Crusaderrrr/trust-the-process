import { Button } from 'glisse';
import Icon from '../../components/Icon';
import { GlassCard } from '../../components/ui';
import { hintKey, type HintId } from '../../domain/guide';
import { markSeen, useGuideSeen } from '../../repositories/guide';
import { t } from '../../i18n';

/** A one-time note where a feature of ours is; gone for good once dismissed. */
export default function Hint({ id, className }: { id: HintId; className?: string }) {
  const seen = useGuideSeen();
  if (!seen || seen.has(hintKey(id))) return null;
  return (
    <GlassCard className={`shrink-0 ${className ?? ''}`}>
      <div className="flex flex-col items-start gap-2 p-3 text-sm">
        <p>{t(`guide.hint.${id}`)}</p>
        <Button size="sm" icon={<Icon name="check" className="h-4 w-4 text-green-500" />} onClick={() => markSeen([hintKey(id)])}>
          {t('guide.gotIt')}
        </Button>
      </div>
    </GlassCard>
  );
}
