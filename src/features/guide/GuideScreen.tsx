import { useEffect, useState } from 'react';
import { Button } from 'glisse';
import { GlassCard, LinkButton, PageBar, SectionTitle } from '../../components/ui';
import { useSidePage } from '../../components/useSidePage';
import { GUIDE, GUIDE_GROUPS, introKeys, pendingNews } from '../../domain/guide';
import { markSeen, useGuideSeen } from '../../repositories/guide';
import { t } from '../../i18n';
import Welcome from './Welcome';

/** Every feature, to come back to. Opened from Profile and from "What's new". */
export default function GuideScreen() {
  const { ref, className, slideOut } = useSidePage();
  const [replay, setReplay] = useState(false);
  const seen = useGuideSeen();

  // Being here is seeing what's new.
  useEffect(() => {
    if (seen && pendingNews(seen).length) markSeen(introKeys());
  }, [seen]);

  return (
    <div ref={ref} className={`flex flex-col gap-5 ${className}`}>
      <PageBar title={t('guide.title')} onBack={slideOut} />
      {GUIDE_GROUPS.map((group) => (
        <section key={group} className="flex flex-col gap-2">
          <SectionTitle>{t(`guide.group.${group}`)}</SectionTitle>
          <GlassCard>
            <ul className="divide-y divide-ink/[0.06]">
              {GUIDE.filter((e) => e.group === group).map((e) => (
                <li key={e.id} className="flex flex-col items-start gap-2 p-4">
                  <h3 className="font-semibold">{t(`guide.${e.id}.title`)}</h3>
                  <p className="text-sm text-neutral-400">{t(`guide.${e.id}.body`)}</p>
                  {e.to && (
                    <LinkButton size="sm" to={e.to}>
                      {t('guide.open')}
                    </LinkButton>
                  )}
                </li>
              ))}
            </ul>
          </GlassCard>
        </section>
      ))}
      <Button size="lg" onClick={() => setReplay(true)}>
        {t('guide.replay')}
      </Button>
      {replay && <Welcome onClose={() => setReplay(false)} />}
    </div>
  );
}
