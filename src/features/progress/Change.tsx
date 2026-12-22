/** How much more or less than the period before. */
export default function Change({ by, format }: { by: number; format: (v: number) => string }) {
  return <div className="text-xs text-neutral-500">{by === 0 ? '—' : `${by > 0 ? '↑' : '↓'} ${format(Math.abs(by))}`}</div>;
}
