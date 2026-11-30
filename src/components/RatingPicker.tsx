import { btn } from './ui';
import { RATING_COLOR, RATINGS, type Rating } from '../domain/checkIn';
import { t } from '../i18n';

/** Good / Okay / Bad; tapping the chosen one again clears it (the rating is optional). */
export default function RatingPicker({ value, onChange }: { value: Rating | null; onChange: (r: Rating | null) => void }) {
  return (
    <div className="flex gap-2">
      {RATINGS.map((r) => (
        <button
          key={r}
          className={`${btn.chip(false)} flex items-center gap-2 ${r === value ? '!text-neutral-950' : ''}`}
          style={r === value ? { background: RATING_COLOR[r] } : undefined}
          onClick={() => onChange(r === value ? null : r)}
        >
          <span
            className="h-2.5 w-2.5 rounded-full"
            style={{ background: r === value ? '#0a0a0a' : RATING_COLOR[r] }}
          />
          {t(`rating.${r}`)}
        </button>
      ))}
    </div>
  );
}
