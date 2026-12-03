import { Button } from 'glisse';
import { RATING_COLOR, RATINGS, type Rating } from '../domain/checkIn';
import { t } from '../i18n';

/** Good / Okay / Bad; tapping the chosen one again clears it (the rating is optional). */
export default function RatingPicker({ value, onChange }: { value: Rating | null; onChange: (r: Rating | null) => void }) {
  return (
    <div className="flex gap-2">
      {RATINGS.map((r) => {
        const on = r === value;
        return (
          <Button
            key={r}
            size="lg"
            variant={on ? 'filled' : 'glass'}
            tint={on ? RATING_COLOR[r] : undefined}
            // a coloured fill needs a dark label
            style={on ? { color: '#0a0a0a' } : undefined}
            aria-pressed={on}
            icon={<span className="h-2.5 w-2.5 rounded-full" style={{ background: on ? '#0a0a0a' : RATING_COLOR[r] }} />}
            onClick={() => onChange(on ? null : r)}
          >
            {t(`rating.${r}`)}
          </Button>
        );
      })}
    </div>
  );
}
