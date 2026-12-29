import { Button } from 'glisse';
import { GlassCard, LinkButton } from '../../components/ui';
import { introKeys, pendingNews } from '../../domain/guide';
import { markSeen, useGuideSeen } from '../../repositories/guide';
import { t } from '../../i18n';

/** On Today after an update brought features this account hasn't been told about. */
export default function WhatsNew() {
  const seen = useGuideSeen();
  const news = seen ? pendingNews(seen) : [];
  if (!news.length) return null;
  return (
    <GlassCard>
      <section className="flex flex-col gap-2 p-4">
        <h2 className="font-semibold">{t('guide.whatsNew')}</h2>
        <p className="text-sm text-neutral-400">{news.map((e) => t(`guide.${e.id}.title`)).join(' · ')}</p>
        <div className="flex gap-2">
          <LinkButton size="sm" to="/guide">
            {t('guide.open')}
          </LinkButton>
          <Button size="sm" onClick={() => markSeen(introKeys())}>
            {t('guide.gotIt')}
          </Button>
        </div>
      </section>
    </GlassCard>
  );
}
