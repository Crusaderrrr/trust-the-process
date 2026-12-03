import { useCallback, useEffect, useState, type ReactNode } from "react";
import ExerciseThumb from "../../components/ExerciseThumb";
import Icon from "../../components/Icon";
import { SearchField } from "glisse";
import { Chip, GlassCard, SectionTitle } from "../../components/ui";
import { useDbQuery } from "../../hooks/useDbQuery";
import {
  cachedLibrary,
  listExercises,
  MUSCLE_GROUPS,
  setFavorite,
  type Exercise,
  type MuscleGroup,
} from "../../repositories/exercises";
import { t } from "../../i18n";
import { exerciseName } from "../../repositories/exerciseNames";

// The Exercises tab's chosen group, kept while an exercise is open (until the app is reloaded).
let rememberedMuscle: MuscleGroup | null = null;

/**
 * Search + muscle-group filter over the exercise library, with a Favourites section on top.
 * Used by the Exercises tab and the workout picker.
 */
export default function ExerciseList({
  archived = false,
  selected,
  chevron = false,
  only,
  libraryOnly = false,
  remember = false,
  flat = false,
  onPick,
}: {
  archived?: boolean;
  selected?: Set<number>;
  chevron?: boolean;
  /** Fixed muscle group (template slots): hides the group chips. */
  only?: MuscleGroup;
  /** Hide own exercises and ones without a catalog entry. */
  libraryOnly?: boolean;
  /** Come back to the same muscle group next time. */
  remember?: boolean;
  /** For a sheet: plain cards (glass on glass renders badly), and only the exercises scroll. */
  flat?: boolean;
  onPick: (e: Exercise) => void;
}) {
  const Card = flat ? FlatCard : GlassCard;
  // The device copy shows at once; the server's list replaces it when it arrives.
  const all = useDbQuery(() => listExercises(archived), [archived], {
    key: "exercises",
    initial: () => {
      const copy = cachedLibrary(archived);
      return copy.length ? copy : undefined; // nothing kept yet: wait, don't claim the library is empty
    },
  });
  // The library is hundreds of rows. Building them all (twice: the device copy, then the server's)
  // while a sheet slides up stalls the slide mid-way, so the first screenful comes first.
  const [cap, setCap] = useState(FIRST_ROWS);
  useEffect(() => {
    const timer = setTimeout(() => setCap(Infinity), 500);
    return () => clearTimeout(timer);
  }, []);
  const [search, setSearch] = useState("");
  const [popped, setPopped] = useState<number | null>(null); // star that was just toggled
  const [muscle, setMuscleState] = useState<MuscleGroup | null>(only ?? (remember ? rememberedMuscle : null));
  const setMuscle = (m: MuscleGroup | null) => {
    if (remember) rememberedMuscle = m;
    setMuscleState(m);
  };
  // The chip row scrolls sideways: bring a remembered group into view.
  const showChosen = useCallback((row: HTMLDivElement | null) => {
    const chip = row?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (row && chip) row.scrollLeft = chip.offsetLeft - row.offsetLeft - (row.clientWidth - chip.offsetWidth) / 2;
  }, []);

  const q = search.trim().toLowerCase();
  const shown = (all ?? []).filter(
    (e) =>
      (!libraryOnly || (!e.isCustom && !!e.catalogId)) &&
      (!muscle || e.muscleGroup === muscle) &&
      (!q || e.name.toLowerCase().includes(q) || exerciseName(e.name).toLowerCase().includes(q)),
  );
  // The server sorts by the stored (English) name.
  shown.sort((a, b) => exerciseName(a.name).localeCompare(exerciseName(b.name)));
  const favorites = shown.filter((e) => e.favorite);

  const row = (e: Exercise) => {
    const picked = selected?.has(e.id);
    return (
    <li key={e.id} className={`flex items-center gap-1 pr-2 ${picked ? "bg-green-500/15" : ""}`}>
      <button
        className="flex min-w-0 flex-1 items-center gap-3 py-2.5 pl-3 text-left"
        aria-pressed={selected ? picked : undefined}
        onClick={() => onPick(e)}
      >
        {/* Picked: a tick badge on the picture's top-right corner, as on iOS photo pickers. */}
        <span className="relative shrink-0">
          <ExerciseThumb image={e.image} muscleGroup={e.muscleGroup} size={48} />
          {picked && (
            <span className="pop absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-green-500 text-neutral-950">
              <Icon name="check" className="h-3 w-3" />
            </span>
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{exerciseName(e.name)}</span>
          <span className="text-sm text-neutral-400">
            {t(`muscle.${e.muscleGroup}`)} · {t(`equipment.${e.equipment}`)}
            {e.isCustom ? ` · ${t('exercise.custom')}` : ""}
          </span>
        </span>
      </button>
      <button
        className={`p-2 ${e.favorite ? "text-amber-400" : picked ? "text-neutral-400" : "text-neutral-600"}`}
        onClick={() => {
          setPopped(e.id);
          void setFavorite(e.id, !e.favorite);
        }}
        aria-label={e.favorite ? t('exercise.unfavourite') : t('exercise.favourite')}
      >
        <Icon
          name={e.favorite ? "star" : "starOutline"}
          className={`h-6 w-6 ${popped === e.id && e.favorite ? "pop" : ""}`}
        />
      </button>
      {chevron && (
        <Icon name="chevronRight" className="h-5 w-5 text-neutral-600" />
      )}
    </li>
    );
  };

  const lists = (
    <>
      {favorites.length > 0 && (
        <>
          <SectionTitle>{t('exercise.favourites')}</SectionTitle>
          <Card>
            <ul className="divide-y divide-white/[0.06]">
              {favorites.map(row)}
            </ul>
          </Card>
          <SectionTitle>{t('exercise.all')}</SectionTitle>
        </>
      )}
      <Card>
        <ul className="divide-y divide-white/[0.06]">
          {shown.slice(0, cap).map(row)}
          {all && shown.length === 0 && (
            <li className="py-8 text-center text-neutral-500">
              {t('exercise.none')}
            </li>
          )}
        </ul>
      </Card>
    </>
  );

  return (
    <div className={`flex flex-col gap-3 ${flat ? "min-h-0 flex-1" : ""}`}>
      <SearchField size="lg" placeholder={t('exercise.search')} value={search} onValueChange={setSearch} />
      {!only && (
        // A sideways scroller clips above and below too: the room (cancelled by the negative margin)
        // is for a chip that swells while pressed.
        <div
          ref={showChosen}
          className="-mx-4 -my-3 flex shrink-0 gap-2 overflow-x-auto px-4 py-3"
        >
          <Chip on={muscle === null} onClick={() => setMuscle(null)}>
            {t('chart.all')}
          </Chip>
          {MUSCLE_GROUPS.map((m) => (
            <Chip key={m} on={muscle === m} onClick={() => setMuscle(muscle === m ? null : m)}>
              {t(`muscle.${m}`)}
            </Chip>
          ))}
        </div>
      )}
      {flat ? (
        // In a sheet only the exercises scroll, under the search and chips; clipped to the cards' corners.
        // shrink-0: the cards clip (overflow-hidden), so in this flex column they'd squash to nothing.
        <div className="scroll-area flex min-h-0 flex-1 flex-col gap-3 rounded-3xl *:shrink-0">{lists}</div>
      ) : (
        lists
      )}
    </div>
  );
}

const FIRST_ROWS = 20;

function FlatCard({ children }: { children: ReactNode }) {
  // pure grey: the neutral-* scale is remapped to green-tinted greys (index.css)
  // clipped, so a highlighted (picked) first or last row keeps the rounded corners
  return <div className="overflow-hidden rounded-3xl bg-[rgb(44_44_44/0.85)]">{children}</div>;
}
