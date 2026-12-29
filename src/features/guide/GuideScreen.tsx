import { useEffect, useState } from 'react';
import { Button } from 'glisse';
import Icon, { type IconName } from '../../components/Icon';
import { Collapse, GlassCard, LinkButton, PageBar, SectionTitle } from '../../components/ui';
import { useSidePage } from '../../components/useSidePage';
import { GUIDE, GUIDE_GROUPS, introKeys, pendingNews, type GuideId } from '../../domain/guide';
import { markSeen, useGuideSeen } from '../../repositories/guide';
import { t } from '../../i18n';
import GuidePreview from './GuidePreview';
import Welcome from './Welcome';

const ICONS: Record<GuideId, IconName> = {
  log: 'dumbbell',
  rest: 'timer',
  history: 'history',
  data: 'download',
  templates: 'sets',
  programs: 'plan',
  grips: 'grip',
  own: 'swap',
  themes: 'star',
  records: 'trophy',
  reports: 'calendar',
  muscles: 'weight',
  ai: 'trending',
};

/** Every feature, to come back to. Opened from Profile and from "What's new". */
export default function GuideScreen() {
  const { ref, className, slideOut } = useSidePage();
  const [replay, setReplay] = useState(false);
  const seen = useGuideSeen();
  // one at a time, so the page stays a short list
  const [open, setOpen] = useState<GuideId | null>(null);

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
                <li key={e.id}>
                  <button
                    type="button"
                    className="flex w-full items-center gap-3 px-4 py-3 text-left"
                    aria-expanded={open === e.id}
                    onClick={() => setOpen(open === e.id ? null : e.id)}
                  >
                    <span className="ui-row-accent flex h-8 w-8 shrink-0 items-center justify-center rounded-lg">
                      <Icon name={ICONS[e.id]} className="h-[18px] w-[18px]" />
                    </span>
                    <span className="min-w-0 flex-1 font-medium">{t(`guide.${e.id}.title`)}</span>
                    <Icon name={open === e.id ? 'chevronUp' : 'chevronDown'} className="h-5 w-5 text-neutral-600" />
                  </button>
                  <Collapse open={open === e.id}>
                    <div className="flex flex-col items-start gap-3 px-4 pb-4">
                      <GuidePreview id={e.id} />
                      <p className="text-sm text-neutral-400">{t(`guide.${e.id}.body`)}</p>
                      {e.to && (
                        <LinkButton size="sm" to={e.to}>
                          {t('guide.open')}
                        </LinkButton>
                      )}
                    </div>
                  </Collapse>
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
