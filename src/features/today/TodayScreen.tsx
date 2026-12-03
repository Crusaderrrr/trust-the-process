import { useEffect, useState, type CSSProperties } from 'react';
import { Button } from 'glisse';
import { Link, useNavigate } from 'react-router';
import Icon from '../../components/Icon';
import Sheet from '../../components/Sheet';
import { GlassCard, LinkButton, PageHeader, SectionTitle, Stat } from '../../components/ui';
import { addDays, isoWeekday, parseLocalDate, today } from '../../domain/dates';
import { formatWeight } from '../../domain/sets';
import { templateColor, TEMPLATES, type Template } from '../../domain/templates';
import { formatDuration } from '../../domain/workout';
import { useDbQuery } from '../../hooks/useDbQuery';
import { getTemplateColors } from '../../repositories/templates';
import { startRun } from '../../repositories/templateRun';
import { getActiveWorkout, listHistory, startWorkout } from '../../repositories/workouts';
import { useDays } from '../calendar/useDays';
import { formatDate } from '../history/HistoryScreen';
import { dateLocale, lang, t } from '../../i18n';

/** "Wed 25 Nov". English uses en-US: its short names are always three letters (en-GB says "Sept"). */
const headerDate = (date: string) => {
  const d = parseLocalDate(date);
  const loc = lang === 'en' ? 'en-US' : dateLocale();
  const short = (o: Intl.DateTimeFormatOptions) => d.toLocaleDateString(loc, o);
  return `${short({ weekday: 'short' })} ${d.getDate()} ${short({ month: 'short' })}`;
};

// The main call to action is a taller Glisse button than the 40px `lg`.
const HERO = { '--lg-control-size': '56px', '--lg-control-font': '17px', fontWeight: 700 } as CSSProperties;

// The entrance animation plays once per app launch, not on every return to the tab.
let entered = false;

export default function TodayScreen() {
  const navigate = useNavigate();
  const day = today();
  const weekStart = addDays(day, 1 - isoWeekday(day));
  const days = useDays(weekStart, addDays(weekStart, 6));
  const active = useDbQuery(getActiveWorkout, []);
  const last = useDbQuery(async () => (await listHistory())[0] ?? null, [], { key: 'last-workout' });

  const todayInfo = days?.find((d) => d.date === day);
  const week = days ?? [];
  const weekDone = week.filter((d) => d.status === 'done').length;

  const [picking, setPicking] = useState(false);
  const colors = useDbQuery(getTemplateColors, [], { key: 'template-colors' });

  // Rise in only once the data is here: started at mount, the cards animated while the cold app was
  // still busy (the frames were dropped, so they just appeared) and the late "Last workout" card was
  // the only one seen rising. Held hidden until then; the timer is the fallback if a query fails.
  const [rise] = useState(() => !entered);
  const loaded = days !== undefined && active !== undefined && last !== undefined;
  const [timedOut, setTimedOut] = useState(false);
  useEffect(() => {
    entered = true;
    const timer = setTimeout(() => setTimedOut(true), 1500);
    return () => clearTimeout(timer);
  }, []);
  const entrance = !rise ? '' : loaded || timedOut ? 'rise-in' : 'rise-wait';

  // Creating the workout refetches `active` at once, which swapped Start for Continue in view just
  // before the workout opened. Keep Start until this screen goes; Continue shows on the next visit.
  const [starting, setStarting] = useState(false);
  const start = async (template?: Template) => {
    setStarting(true);
    try {
      const id = await startWorkout(template);
      if (template) startRun(id, template.id);
      navigate('/workout');
    } catch (e) {
      setStarting(false);
      throw e;
    }
  };

  return (
    <div className={`flex flex-col gap-5 ${entrance}`}>
      <PageHeader
        title={t('tab.today')}
        subtitle={headerDate(day)}
      />

      <GlassCard>
        <section className="ui-hero flex flex-col gap-4 p-4">
          {todayInfo && (
            <div className="flex items-center gap-3">
              <span className={`flex h-11 w-11 items-center justify-center rounded-full ${
                  todayInfo.workouts.length ? 'ui-mark-done' : 'ui-mark-idle'
                }`}>
                <Icon name={todayInfo.workouts.length ? 'check' : 'dumbbell'} />
              </span>
              <div className="min-w-0">
                <p className="text-lg font-semibold">{t(`status.${todayInfo.status}`)}</p>
                <p className="text-sm text-neutral-400">
                  {todayInfo.workouts.length ? todayInfo.workouts.map((w) => w.title).join(', ') : t('today.motto')}
                </p>
              </div>
            </div>
          )}
          {active === undefined ? null : active && !starting ? (
            <LinkButton to="/workout" variant="filled" className="ui-glow" style={HERO} icon={<Icon name="play" className="h-6 w-6" />}>
              {t('today.continue')}
            </LinkButton>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <Button variant="filled" className="ui-glow" style={HERO} icon={<Icon name="play" className="h-6 w-6" />} onClick={() => start()}>
                {t('today.start')}
              </Button>
              <Button style={HERO} onClick={() => setPicking(true)}>
                {t('today.fromTemplate')}
              </Button>
            </div>
          )}
        </section>
      </GlassCard>

      <section className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between">
          <SectionTitle>{t('today.thisWeek')}</SectionTitle>
          {weekDone > 0 && <span className="text-xs text-neutral-500">{t('today.done', { n: weekDone })}</span>}
        </div>
        <GlassCard>
          <Link to="/calendar" className="grid grid-cols-7 gap-1 p-3">
            {week.map((d) => (
              <div key={d.date} className="flex flex-col items-center gap-1.5">
                <span className="text-[11px] font-medium text-neutral-500">
                  {parseLocalDate(d.date).toLocaleDateString(dateLocale(), { weekday: 'narrow' })}
                </span>
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold ${d.status === 'done' ? 'ui-mark-done' : 'ui-mark-idle'} ${
                    d.date === day ? 'outline-2 outline-offset-2 outline-white' : ''
                  }`}
                >
                  {Number(d.date.slice(8))}
                </span>
              </div>
            ))}
          </Link>
        </GlassCard>
      </section>

      {last && (
        <section className="flex flex-col gap-2">
          <SectionTitle>{t('today.lastWorkout')}</SectionTitle>
          <GlassCard interactive>
            <Link to={`/history/${last.id}`} className="flex flex-col gap-3 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-semibold">{last.title}</span>
                <span className="shrink-0 text-sm text-neutral-400">{formatDate(last.date)}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <Stat icon="clock" label={t('stat.duration')} value={formatDuration((Date.parse(last.finishedAt!) - Date.parse(last.startedAt)) / 1000)} />
                <Stat icon="weight" label={t('stat.volume')} value={t('unit.kgValue', { v: formatWeight(last.volume) })} />
                <Stat icon="dumbbell" label={t('stat.exercises')} value={String(last.exercises.length)} />
              </div>
            </Link>
          </GlassCard>
        </section>
      )}

      {picking && (
        <Sheet title={t('today.templates')} onClose={() => setPicking(false)}>
          <GlassCard>
            <ul className="divide-y divide-white/[0.06]">
              {TEMPLATES.map((tpl) => (
                <li key={tpl.id}>
                  <button className="flex w-full flex-col items-start gap-0.5 px-4 py-3 text-left" onClick={() => start(tpl)}>
                    <span className="flex items-center gap-2 font-medium">
                      <span className="h-3 w-3 rounded-full" style={{ background: templateColor(tpl.id, colors) }} />
                      {tpl.name}
                    </span>
                    <span className="text-sm text-neutral-400">{tpl.slots.map((s) => s.name).join(' · ')}</span>
                  </button>
                </li>
              ))}
            </ul>
          </GlassCard>
          {/* Does nothing yet: template editing comes later. */}
          <Button size="lg" className="mt-3" icon={<Icon name="add" className="h-5 w-5" />}>
            {t('today.createTemplate')}
          </Button>
        </Sheet>
      )}
    </div>
  );
}
