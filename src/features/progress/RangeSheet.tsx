import { useState } from 'react';
import { Button } from 'glisse';
import Icon from '../../components/Icon';
import Sheet from '../../components/Sheet';
import { Chip } from '../../components/ui';
import { monthGrid } from '../../domain/calendar';
import { addMonths, monthOf, monthRange, parseLocalDate, today, type Period } from '../../domain/dates';
import { dateLocale, t } from '../../i18n';

/** Picks concrete dates: tap the first day, then the last one. */
export default function RangeSheet({
  initial,
  onApply,
  onClose,
}: {
  initial: Period;
  onApply: (p: Period) => void;
  onClose: () => void;
}) {
  const now = today();
  const [month, setMonth] = useState(monthOf(initial.to));
  const [from, setFrom] = useState(initial.from);
  const [to, setTo] = useState<string | null>(initial.from ? initial.to : null);
  const [closed, setClosed] = useState(false);

  const pick = (date: string) => {
    if (from && !to && date >= from) return setTo(date);
    setFrom(date);
    setTo(null);
  };
  const apply = (p: Period) => {
    onApply(p);
    setClosed(true);
  };
  const [year, m] = month.split('-').map(Number);
  const lastMonth = addMonths(monthOf(now), -1);

  return (
    <Sheet title={t('range.title')} onClose={onClose} closed={closed}>
      <div className="flex flex-col gap-3 pb-2">
        <div className="flex gap-2">
          <Chip on={false} onClick={() => apply({ from: `${monthOf(now)}-01`, to: now })}>
            {t('range.thisMonth')}
          </Chip>
          <Chip on={false} onClick={() => apply(monthRange(lastMonth))}>
            {t('range.lastMonth')}
          </Chip>
        </div>
        <div className="flex items-center justify-between">
          <Button icon={<Icon name="back" />} onClick={() => setMonth(addMonths(month, -1))} aria-label={t('calendar.prevMonth')} />
          <span className="font-semibold">
            {parseLocalDate(`${month}-01`).toLocaleDateString(dateLocale(), { month: 'long', year: 'numeric' })}
          </span>
          <Button
            icon={<Icon name="chevronRight" />}
            disabled={month >= monthOf(now)}
            onClick={() => setMonth(addMonths(month, 1))}
            aria-label={t('calendar.nextMonth')}
          />
        </div>
        <div className="grid grid-cols-7 gap-1.5 text-center">
          {t('calendar.weekdays').split(' ').map((d, i) => (
            <span key={i} className="pb-1 text-[11px] font-semibold text-neutral-500">
              {d}
            </span>
          ))}
          {monthGrid(year!, m! - 1).map((date, i) => {
            if (!date) return <span key={`pad${i}`} />;
            const end = date === from || date === to;
            const between = !!to && date > from && date < to;
            return (
              <button
                key={date}
                disabled={date > now}
                aria-pressed={end || between}
                className={`aspect-square rounded-xl text-sm font-medium disabled:opacity-30 ${
                  end ? 'ui-day-done' : between ? 'bg-green-500/25 text-green-300' : 'ui-day-idle'
                }`}
                onClick={() => pick(date)}
              >
                {Number(date.slice(8))}
              </button>
            );
          })}
        </div>
        <Button size="lg" variant="filled" disabled={!from} onClick={() => apply({ from, to: to ?? from })}>
          {t('range.apply')}
        </Button>
      </div>
    </Sheet>
  );
}
