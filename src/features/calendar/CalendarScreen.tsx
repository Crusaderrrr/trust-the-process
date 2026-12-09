import { useRef, useState } from 'react';
import { Button } from 'glisse';
import { useNavigate } from 'react-router';
import Icon from '../../components/Icon';
import Sheet from '../../components/Sheet';
import { GlassCard, LinkButton, PageHeader, SectionTitle, Segmented } from '../../components/ui';
import { monthGrid, templateStrip, usedTemplates, type DayStatus } from '../../domain/calendar';
import { RATING_COLOR } from '../../domain/checkIn';
import { today, toLocalDate } from '../../domain/dates';
import { findTemplate } from '../../domain/programs';
import { templateColor } from '../../domain/templates';
import { useDbQuery } from '../../hooks/useDbQuery';
import { getPrograms, programsOnDevice } from '../../repositories/programs';
import { logPastWorkout } from '../../repositories/workouts';
import { getTemplateColors } from '../../repositories/templates';
import { formatDate } from '../history/HistoryScreen';
import YearView from './YearView';
import { useDays, type DayInfo } from './useDays';
import { dateLocale, t } from '../../i18n';
import { exerciseName } from '../../repositories/exerciseNames';

/** Tick for a done day; a dot for days with nothing. */
function StatusMark({ status }: { status: DayStatus }) {
  if (status === 'done') {
    return (
      <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full ui-mark-done`}>
        <Icon name="check" className="h-full w-full p-px" />
      </span>
    );
  }
  return <span className="ui-mark-idle h-2.5 w-2.5 shrink-0 rounded-full" />;
}

export default function CalendarScreen() {
  const now = new Date();
  const [month, setMonth] = useState({
    y: now.getFullYear(),
    m: now.getMonth(),
  });
  const [view, setView] = useState<'month' | 'year'>('month');
  const [open, setOpen] = useState<string | null>(null);
  const colors = useDbQuery(getTemplateColors, [], { key: 'template-colors' }) ?? {};
  const library = useDbQuery(getPrograms, [], { key: 'programs', initial: programsOnDevice }) ?? programsOnDevice();
  const touchX = useRef<number | null>(null);
  const navigate = useNavigate();

  const cells = monthGrid(month.y, month.m);
  const first = toLocalDate(new Date(month.y, month.m, 1));
  const last = toLocalDate(new Date(month.y, month.m + 1, 0));
  const days = useDays(first, last);
  const byDate = new Map(days?.map((d) => [d.date, d]));
  const day = today();

  // Which side the new month / year slides in from; none until one is changed.
  const [slide, setSlide] = useState('');
  const shift = (n: number) => {
    setSlide(n > 0 ? 'slide-next' : 'slide-prev');
    setMonth(({ y, m }) =>
      view === 'year'
        ? { y: y + n, m }
        : { y: m + n < 0 ? y - 1 : m + n > 11 ? y + 1 : y, m: (m + n + 12) % 12 },
    );
  };

  const done = days?.filter((d) => d.status === 'done').length ?? 0;
  // Legend for the strips: this month's templates, named as they are now (else as first logged).
  const legend = usedTemplates(days ?? []).map(({ id, title }) => ({
    id,
    name: findTemplate(library.programs, id)?.name ?? title,
  }));

  return (
    <div
      className="flex flex-col gap-4"
      onTouchStart={(e) => (touchX.current = e.touches[0]!.clientX)}
      onTouchEnd={(e) => {
        const dx = e.changedTouches[0]!.clientX - (touchX.current ?? 0);
        if (Math.abs(dx) > 60) shift(dx < 0 ? 1 : -1);
        touchX.current = null;
      }}
    >
      <PageHeader title={t('tab.calendar')} />

      <Segmented
        size="lg"
        items={(['month', 'year'] as const).map((v) => ({ value: v, label: t(`calendar.${v}`) }))}
        value={view}
        onValueChange={(v) => (setSlide(''), setView(v as 'month' | 'year'))}
      />

      {/* One card for both views, with the arrows inside. */}
      <GlassCard>
        <section className="overflow-hidden p-3">
          <div className="mb-3 flex items-center justify-between">
            <Button
              icon={<Icon name="back" />}
              onClick={() => shift(-1)}
              aria-label={t(view === 'year' ? 'calendar.prevYear' : 'calendar.prevMonth')}
            />
            <span className="font-semibold">
              {view === 'year'
                ? month.y
                : new Date(month.y, month.m).toLocaleDateString(dateLocale(), { month: 'long', year: 'numeric' })}
            </span>
            <Button
              icon={<Icon name="chevronRight" />}
              onClick={() => shift(1)}
              aria-label={t(view === 'year' ? 'calendar.nextYear' : 'calendar.nextMonth')}
            />
          </div>
          {/* keyed: a new month / year is a new element, which replays the animation */}
          <div key={view === 'year' ? month.y : first} className={slide}>
            {view === 'year' ? (
              <YearView
                year={month.y}
                onPickMonth={(m) => {
                  setSlide('');
                  setMonth({ y: month.y, m });
                  setView('month');
                }}
              />
            ) : (
              <div className="grid grid-cols-7 gap-1.5 text-center">
                {t('calendar.weekdays').split(' ').map((d, i) => (
                  <span key={i} className="pb-1 text-[11px] font-semibold text-neutral-500">
                    {d}
                  </span>
                ))}
                {cells.map((date, i) => {
                  const d = date ? byDate.get(date) : undefined;
                  const strip = d ? templateStrip(d.workouts, colors) : [];
                  return date ? (
                    <button
                      key={date}
                      className={`relative aspect-square rounded-xl text-sm font-medium ${
                        d ? (d.status === 'done' ? 'ui-day-done' : 'ui-day-idle') : ''
                      } ${date === day ? 'font-bold outline-2 outline-offset-1 outline-white' : ''}`}
                      // One logged workout: open it directly. Several: the sheet lets you pick.
                      onClick={() =>
                        d?.workouts.length === 1 ? navigate(`/history/${d.workouts[0]!.id}`) : setOpen(date)
                      }
                    >
                      {d?.mood && (
                        <span
                          className="ui-mood absolute left-1/2 top-1 h-2 w-2 -translate-x-1/2 rounded-full"
                          style={{ background: RATING_COLOR[d.mood] }}
                        />
                      )}
                      {Number(date.slice(8))}
                      {/* Templates used: one segment per workout. The green cell already says "done". */}
                      {strip.length > 0 && (
                        <span className="absolute inset-x-1.5 bottom-1 flex h-1 gap-0.5">
                          {strip.map((c, n) => (
                            <span key={n} className="ui-day-strip flex-1 rounded-full" style={{ background: c }} />
                          ))}
                        </span>
                      )}
                    </button>
                  ) : (
                    <span key={`pad${i}`} />
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </GlassCard>

      {view === 'month' && (
        <section className="flex flex-col gap-2">
          <SectionTitle>{t('calendar.thisMonth')}</SectionTitle>
          <GlassCard>
            <div className="p-4 text-center">
              <div className="text-2xl font-bold text-green-500">{done}</div>
              <div className="text-xs text-neutral-400">{t('status.done')}</div>
            </div>
            {legend.length > 0 && (
              <ul className="flex flex-wrap justify-center gap-x-4 gap-y-2 border-t border-white/[0.06] px-4 py-3 text-sm text-neutral-300">
                {legend.map((tpl) => (
                  <li key={tpl.id} className="flex items-center gap-2">
                    <span className="ui-day-strip h-1 w-4 shrink-0 rounded-full" style={{ background: templateColor(tpl.id, colors) }} />
                    {tpl.name}
                  </li>
                ))}
              </ul>
            )}
          </GlassCard>
        </section>
      )}

      {open && byDate.get(open) && (
        <DaySheet day={byDate.get(open)!} colors={colors} onClose={() => setOpen(null)} />
      )}
    </div>
  );
}

export function DaySheet({ day, colors, onClose }: { day: DayInfo; colors: Record<string, string>; onClose: () => void }) {
  const navigate = useNavigate();
  const now = today();

  const logPast = async () => {
    const id = await logPastWorkout(day.date);
    navigate(`/history/${id}/edit`);
  };

  return (
    <Sheet title={formatDate(day.date)} onClose={onClose}>
      <div className="flex flex-col gap-2 pb-2">
        <p className="flex items-center gap-2 text-neutral-400">
          <StatusMark status={day.status} />
          {t(`status.${day.status}`)}
        </p>
        {day.workouts.map((w) => (
          <div key={w.id} className="flex flex-col gap-1.5">
            <LinkButton to={`/history/${w.id}`} className="w-full justify-start!" icon={<Icon name="dumbbell" className="h-5 w-5 text-green-500" />}>
              {w.templateId && (
                <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: templateColor(w.templateId, colors) }} />
              )}
              <span className="flex-1 text-left">{w.title}</span>
              <Icon name="chevronRight" className="h-5 w-5 text-neutral-500" />
            </LinkButton>
            {w.notes.length > 0 && (
              <ul className="flex flex-col gap-1 px-1 text-sm text-neutral-400">
                {w.notes.map((n, i) => (
                  <li key={i}>
                    <span className="font-medium text-neutral-200">{exerciseName(n.name)}:</span> {n.note}
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
        {day.date < now && (
          <Button size="lg" className="w-full justify-start!" icon={<Icon name="add" className="h-5 w-5 text-green-500" />} onClick={logPast}>
            {t('calendar.logPast')}
          </Button>
        )}
        {day.date === now && (
          <LinkButton to="/" className="w-full justify-start!" icon={<Icon name="play" className="h-5 w-5 text-green-500" />}>
            {t('calendar.goToday')}
          </LinkButton>
        )}
      </div>
    </Sheet>
  );
}
