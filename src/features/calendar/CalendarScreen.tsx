import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import Icon from '../../components/Icon';
import Sheet from '../../components/Sheet';
import { btn, card, PageHeader, SectionTitle } from '../../components/ui';
import { monthGrid, type DayStatus } from '../../domain/calendar';
import { RATING_COLOR } from '../../domain/checkIn';
import { today, toLocalDate } from '../../domain/dates';
import { logPastWorkout } from '../../repositories/workouts';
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
  const touchX = useRef<number | null>(null);
  const navigate = useNavigate();

  const cells = monthGrid(month.y, month.m);
  const first = toLocalDate(new Date(month.y, month.m, 1));
  const last = toLocalDate(new Date(month.y, month.m + 1, 0));
  const days = useDays(first, last);
  const byDate = new Map(days?.map((d) => [d.date, d]));
  const day = today();

  const shift = (n: number) =>
    view === 'year'
      ? setMonth(({ y, m }) => ({ y: y + n, m }))
      : setMonth(({ y, m }) => ({
          y: m + n < 0 ? y - 1 : m + n > 11 ? y + 1 : y,
          m: (m + n + 12) % 12,
        }));

  const done = days?.filter((d) => d.status === 'done').length ?? 0;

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

      <div className="flex gap-2">
        {(['month', 'year'] as const).map((v) => (
          <button key={v} className={`${btn.chip(view === v)} flex-1`} onClick={() => setView(v)}>
            {t(`calendar.${v}`)}
          </button>
        ))}
      </div>

      {view === 'year' && (
        <>
          <div className="flex items-center justify-between">
            <button className={btn.icon} onClick={() => shift(-1)} aria-label={t('calendar.prevYear')}>
              <Icon name="back" />
            </button>
            <span className="font-semibold">{month.y}</span>
            <button className={btn.icon} onClick={() => shift(1)} aria-label={t('calendar.nextYear')}>
              <Icon name="chevronRight" />
            </button>
          </div>
          <YearView
            year={month.y}
            onPickMonth={(m) => {
              setMonth({ y: month.y, m });
              setView('month');
            }}
          />
        </>
      )}

      {view === 'month' && (
        <>
          <section className={`${card} p-3`}>
            <div className="mb-3 flex items-center justify-between">
              <button className={btn.icon} onClick={() => shift(-1)} aria-label={t('calendar.prevMonth')}>
                <Icon name="back" />
              </button>
              <span className="font-semibold">
                {new Date(month.y, month.m).toLocaleDateString(dateLocale(), {
                  month: 'long',
                  year: 'numeric',
                })}
              </span>
              <button className={btn.icon} onClick={() => shift(1)} aria-label={t('calendar.nextMonth')}>
                <Icon name="chevronRight" />
              </button>
            </div>
            <div className="grid grid-cols-7 gap-1.5 text-center">
              {t('calendar.weekdays').split(' ').map((d, i) => (
                <span key={i} className="pb-1 text-[11px] font-semibold text-neutral-500">
                  {d}
                </span>
              ))}
              {cells.map((date, i) => {
                const d = date ? byDate.get(date) : undefined;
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
                    {d?.status === 'done' && (
                      <span className="ui-day-tick absolute bottom-1 right-1 flex h-3.5 w-3.5 rounded-full">
                        <Icon name="check" className="h-full w-full p-px" />
                      </span>
                    )}
                  </button>
                ) : (
                  <span key={`pad${i}`} />
                );
              })}
            </div>
          </section>

          <section className="flex flex-col gap-2">
            <SectionTitle>{t('calendar.thisMonth')}</SectionTitle>
            <div className={`${card} p-4 text-center`}>
              <div className="text-2xl font-bold text-green-500">{done}</div>
              <div className="text-xs text-neutral-400">{t('status.done')}</div>
            </div>
          </section>
        </>
      )}

      {open && byDate.get(open) && <DaySheet day={byDate.get(open)!} onClose={() => setOpen(null)} />}
    </div>
  );
}

export function DaySheet({ day, onClose }: { day: DayInfo; onClose: () => void }) {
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
            <Link to={`/history/${w.id}`} className={`${btn.secondary} justify-start`}>
              <Icon name="dumbbell" className="h-5 w-5 text-green-500" />
              <span className="flex-1 text-left">{w.title}</span>
              <Icon name="chevronRight" className="h-5 w-5 text-neutral-500" />
            </Link>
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
          <button className={`${btn.secondary} justify-start`} onClick={logPast}>
            <Icon name="add" className="h-5 w-5 text-green-500" />
            {t('calendar.logPast')}
          </button>
        )}
        {day.date === now && (
          <Link to="/" className={`${btn.secondary} justify-start`}>
            <Icon name="play" className="h-5 w-5 text-green-500" />
            {t('calendar.goToday')}
          </Link>
        )}
      </div>
    </Sheet>
  );
}
