import type { ReactNode } from 'react';
import GripIcon from '../../components/GripIcon';
import Icon from '../../components/Icon';
import type { GuideId } from '../../domain/guide';
import { formatRest } from '../../domain/workout';
import { t } from '../../i18n';
import { THEMES } from '../../themes';

// Small pictures of each feature, drawn from the app's own pieces rather than screenshots: they follow
// the theme and the language, and can't go out of date as a whole screen does.

const Pill = ({ children, on = false }: { children: ReactNode; on?: boolean }) => (
  <span
    className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium ${on ? 'bg-green-500 text-on-accent' : 'bg-ink/[0.08] text-neutral-200'}`}
  >
    {children}
  </span>
);
const Arrow = () => <Icon name="chevronRight" className="h-4 w-4 text-neutral-500" />;

const PREVIEW: Record<GuideId, () => ReactNode> = {
  log: () => (
    <div className="flex w-full items-center justify-between rounded-xl bg-ink/[0.06] px-3 py-2 text-sm tabular-nums">
      <span className="font-bold text-neutral-400">1</span>
      <span className="text-neutral-500">60 × 8</span>
      <span>62.5</span>
      <span>8</span>
      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-green-500 text-on-accent">
        <Icon name="check" className="h-4 w-4" />
      </span>
    </div>
  ),
  rest: () => (
    <Pill>
      <Icon name="timer" className="h-4 w-4 text-green-500" />
      {formatRest(120)}
    </Pill>
  ),
  history: () => (
    <div className="flex gap-1.5">
      {[0, 1, 2, 3, 4, 5, 6].map((d) => (
        <span key={d} className={`h-7 w-7 rounded-full ${d % 2 === 0 && d < 6 ? 'bg-green-500' : 'bg-ink/[0.08]'}`} />
      ))}
    </div>
  ),
  data: () => (
    <>
      <Pill>Hevy</Pill>
      <Arrow />
      <Pill on>TTP</Pill>
      <Arrow />
      <Pill>
        <Icon name="upload" className="h-4 w-4" />
        JSON
      </Pill>
    </>
  ),
  templates: () => (
    <>
      <Pill>{t('muscle.chest')}</Pill>
      <Pill>{t('muscle.back')}</Pill>
      <Pill>{t('muscle.shoulders')}</Pill>
    </>
  ),
  programs: () => (
    <>
      <Pill on>{t('template.push')}</Pill>
      <Pill>{t('template.pull')}</Pill>
      <Pill>{t('template.legs')}</Pill>
    </>
  ),
  grips: () => (
    <>
      {(['wide', 'narrow', 'rope', 'v_bar'] as const).map((g) => (
        <span key={g} className="flex w-16 flex-col items-center gap-1 text-center text-[11px] text-neutral-400">
          <GripIcon grip={g} className="h-8 w-8 text-neutral-200" />
          {t(`grip.${g}`)}
        </span>
      ))}
    </>
  ),
  own: () => (
    <>
      <Pill>
        <Icon name="edit" className="h-4 w-4" />
        {t('guide.preview.mine')}
      </Pill>
      <Icon name="swap" className="h-5 w-5 text-green-500" />
      <Pill>
        <Icon name="image" className="h-4 w-4" />
        {t('guide.preview.library')}
      </Pill>
    </>
  ),
  themes: () => (
    <>
      {THEMES.map(({ id, pill }) => (
        <span
          key={id}
          title={t(`theme.${id}`)}
          className="h-7 w-7 rounded-full border-4"
          style={{ background: pill.accent, borderColor: pill.surface }}
        />
      ))}
    </>
  ),
  records: () => (
    <>
      <Pill>
        <Icon name="trophy" className="h-4 w-4 text-amber-400" />
        {t('unit.kgReps', { v: '80', reps: 5 })}
      </Pill>
      <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold text-neutral-950">PR</span>
    </>
  ),
  reports: () => <Bars heights={[35, 55, 45, 70, 65, 90]} />,
  muscles: () => <Bars heights={[80, 60, 40, 55, 70, 90]} />,
  ai: () => (
    <>
      <Pill>
        <Icon name="trending" className="h-4 w-4" />
        TTP
      </Pill>
      <Arrow />
      <Pill on>AI</Pill>
    </>
  ),
};

function Bars({ heights }: { heights: number[] }) {
  return (
    <div className="flex h-14 items-end gap-2">
      {heights.map((h, i) => (
        <span key={i} className="w-5 rounded-t bg-green-500" style={{ height: `${h}%` }} />
      ))}
    </div>
  );
}

export default function GuidePreview({ id }: { id: GuideId }) {
  return (
    <div className="flex w-full flex-wrap items-center justify-center gap-2 rounded-2xl bg-ink/[0.04] p-3" aria-hidden>
      {PREVIEW[id]()}
    </div>
  );
}
