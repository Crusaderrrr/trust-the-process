import { useMemo, useRef, useState, type PointerEvent } from "react";
import {
  Bar,
  BarChart,
  Cell,
  CartesianGrid,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from "recharts";
import Icon from "../../components/Icon";
import { Chip, Collapse, GlassCard, LinkButton, Segmented } from "../../components/ui";
import { addDays, parseLocalDate, type Period } from "../../domain/dates";
import { tonnage, type TonnageBy } from "../../domain/progress";
import { formatWeight } from "../../domain/sets";
import { findTemplate } from "../../domain/programs";
import { PALETTE, templateColor } from "../../domain/templates";
import { useDbQuery } from "../../hooks/useDbQuery";
import { getPrograms, programsOnDevice } from "../../repositories/programs";
import {
  getTemplateColors,
  setTemplateColor,
} from "../../repositories/templates";
import { dateLocale, t } from "../../i18n";

const shortDate = (d: string) =>
  parseLocalDate(d).toLocaleDateString(dateLocale(), {
    day: "numeric",
    month: "short",
  });
/** Week bars are keyed by their Monday; the label spans Monday to Sunday ("26 Oct – 1 Nov"). */
const weekRange = (d: string) =>
  `${shortDate(d)} – ${shortDate(addDays(d, 6))}`;

const monthName = (d: string, style: "short" | "long") =>
  parseLocalDate(d).toLocaleDateString(dateLocale(), { month: style, year: style === "short" ? "2-digit" : "numeric" });
// Bar labels: a tick under the bar, and a longer one for the picked bar.
const TICK: Record<TonnageBy, (d: string) => string> = { workout: shortDate, week: weekRange, month: (d) => monthName(d, "short") };
const LABEL: Record<TonnageBy, (d: string) => string> = { ...TICK, month: (d) => monthName(d, "long") };

// The chart's collapsing blocks: closed, they also cancel the parent's gap; the side room is for chips.
const block = { closedClassName: "-mb-3", bodyClassName: "-mx-3 px-3" };

/** Total volume (completed working sets, kg × reps) per workout, week or month. */
export default function TonnageChart({
  workouts,
  period,
}: {
  period: Period;
  workouts: {
    id: string;
    title: string;
    date: string;
    volume: number;
    templateId?: string | null;
  }[];
}) {
  const [by, setBy] = useState<TonnageBy>("week");
  // Templates only matter per workout; a week adds up every kind of workout.
  const [templateId, setTemplateId] = useState<string | null>(null);
  const picked = useDbQuery(getTemplateColors, [], { key: "template-colors" });
  const selected = by === "workout" ? templateId : null;
  const library = useDbQuery(getPrograms, [], { key: "programs", initial: programsOnDevice }) ?? programsOnDevice();
  // Filter chips: the active program's templates, plus any other one that has workouts.
  const chips = library.programs
    .flatMap((p) => p.templates)
    .filter((tpl) => tpl.programId === library.active.id || workouts.some((w) => w.templateId === tpl.id));
  // Recharts restarts the bars' grow-in whenever `data` is a new array, from wherever they are and
  // slow again, which reads as a stall mid-way. The screen re-renders right then (the device copy,
  // then the server's list, then template colours), so keep one array while the bars are the same.
  const bars = JSON.stringify(tonnage(workouts, by, period, selected));
  const data = useMemo(() => JSON.parse(bars) as ReturnType<typeof tonnage>, [bars]);
  // The bar under the finger (tap or drag). Tied to the current view so a stale date can't reappear
  // after switching the grouping, the dates or the template.
  const view = `${by}|${period.from}|${period.to}|${selected}`;
  const [active, setActive] = useState<{ view: string; date: string } | null>(
    null,
  );
  const point =
    active?.view === view
      ? data.find((d) => d.date === active.date)
      : undefined;
  const pointTemplate = findTemplate(library.programs, point?.templateId);
  const chartRef = useRef<HTMLDivElement>(null);

  /** The bar under a pointer: the plot area (the grid) is split into one equal band per bar. */
  function pick(e: PointerEvent) {
    const plot = chartRef.current
      ?.querySelector(".recharts-cartesian-grid")
      ?.getBoundingClientRect();
    if (!plot || plot.width === 0 || data.length === 0) return;
    const i = Math.floor(((e.clientX - plot.left) / plot.width) * data.length);
    const d = data[Math.min(data.length - 1, Math.max(0, i))]!;
    setActive((a) =>
      a?.view === view && a.date === d.date ? a : { view, date: d.date },
    );
  }

  return (
    <GlassCard>
      <section className="flex flex-col gap-3 p-3">
        <h2 className="font-semibold">{t('chart.title')}</h2>
        {/* full width under the title: three Russian labels don't fit beside it */}
        <Segmented
          items={(["week", "workout", "month"] as const).map((v) => ({ value: v, label: t(`chart.${v}`) }))}
          value={by}
          onValueChange={(v) => setBy(v as TonnageBy)}
        />
        <Collapse {...block} open={by === "workout"}>
          <div className="-mx-3 -my-3 flex gap-2 overflow-x-auto px-3 py-3">
            <Chip on={templateId === null} onClick={() => setTemplateId(null)}>
              {t('chart.all')}
            </Chip>
            {chips.map((tpl) => (
              <Chip
                key={tpl.id}
                on={templateId === tpl.id}
                onClick={() => setTemplateId(templateId === tpl.id ? null : tpl.id)}
              >
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ background: templateColor(tpl.id, picked) }}
                />
                {tpl.name}
              </Chip>
            ))}
          </div>
        </Collapse>
        <Collapse {...block} open={!!selected}>
          {/* Reads templateId, not `selected`, so the row keeps its content while it fades out. */}
          <div className="flex items-center gap-2 py-1 text-xs text-neutral-400">
            {t('chart.colour')}
            {templateId &&
              PALETTE.map((c) => (
                <button
                  key={c}
                  aria-label={t('chart.useColour', { c })}
                  className={`h-6 w-6 rounded-full ${templateColor(templateId, picked) === c ? "ring-2 ring-ink ring-offset-2 ring-offset-neutral-900" : ""}`}
                  style={{ background: c }}
                  onClick={() => setTemplateColor(templateId, c)}
                />
              ))}
          </div>
        </Collapse>
        <div className="relative">
          {data.length === 0 ? (
            <div className="flex h-44 items-center justify-center text-sm text-neutral-500">
              {t('chart.empty')}
            </div>
          ) : (
            // pan-y: a horizontal drag scrubs across the bars, a vertical one still scrolls the page.
            <div
              ref={chartRef}
              className="touch-pan-y select-none"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                pick(e);
              }}
              onPointerMove={(e) =>
                e.currentTarget.hasPointerCapture(e.pointerId) && pick(e)
              }
            >
              <ResponsiveContainer width="100%" height={180}>
                <BarChart
                  data={data}
                  margin={{ top: 8, right: 8, bottom: 0, left: -10 }}
                >
                  <CartesianGrid stroke="var(--color-neutral-700)" vertical={false} />
                  <XAxis
                    dataKey="date"
                    tickFormatter={TICK[by]}
                    tick={{ fill: "var(--color-neutral-500)", fontSize: 11 }}
                    stroke="var(--color-neutral-700)"
                  />
                  <YAxis
                    tick={{ fill: "var(--color-neutral-500)", fontSize: 11 }}
                    stroke="var(--color-neutral-700)"
                  />
                  <Bar dataKey="volume" radius={[4, 4, 0, 0]}>
                    {data.map((d) => (
                      <Cell
                        key={d.date}
                        fill={templateColor(d.templateId, picked)}
                        fillOpacity={point && d.date !== point.date ? 0.35 : 1}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
          {point && (
            // Centered over the chart; a tap on it clears the selection.
            <button
              className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-0.5 rounded-xl bg-neutral-900/90 px-4 py-2 shadow-lg ring-1 ring-neutral-700"
              onClick={() => setActive(null)}
              aria-label={t('chart.clear')}
            >
              <span className="flex items-center gap-1.5 text-xs text-neutral-400">
                {pointTemplate && (
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{
                      background: templateColor(pointTemplate.id, picked),
                    }}
                  />
                )}
                {LABEL[by](point.date)}
                {pointTemplate && ` · ${pointTemplate.name}`}
              </span>
              <span className="text-neutral-100">
                <span className="text-2xl font-semibold tabular-nums">
                  {formatWeight(point.volume)}
                </span>{" "}
                <span className="text-sm text-neutral-400">{t('unit.kg')}</span>
              </span>
            </button>
          )}
        </div>
        {point && by === "workout" && (
          // Scrub to a bar, then open it. A day with two workouts gets one link each.
          <div className="flex flex-col gap-1.5">
            {workouts
              .filter((w) => w.date === point.date)
              .map((w) => (
                <LinkButton key={w.id} to={`/history/${w.id}`} className="w-full justify-between!">
                  <span className="min-w-0 truncate">{w.title}</span>
                  <span className="flex shrink-0 items-center gap-1 text-green-500">
                    {t('common.open')}
                    <Icon name="chevronRight" className="h-5 w-5" />
                  </span>
                </LinkButton>
              ))}
          </div>
        )}
      </section>
    </GlassCard>
  );
}
