import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Button, Glass, SegmentedControl, type ButtonProps, type GlassProps, type SegmentedControlProps } from 'glisse';
import { useLocation, useNavigate } from 'react-router';
import Icon, { type IconName } from './Icon';
import { t } from '../i18n';

// Shared shapes only. Colours, shadows and press effects come from the active theme (src/themes).

/** A card of Glisse glass (refracts what is behind it), with 24px corners. */
export function GlassCard({ style, ...props }: GlassProps) {
  return <Glass style={{ borderRadius: 24, ...style }} {...props} />;
}

/** A Glisse button that navigates (Glisse buttons are `<button>`s, so there is no `<Link>` form). */
export function LinkButton({ to, ...props }: ButtonProps & { to: string }) {
  const navigate = useNavigate();
  return <Button size="lg" {...props} onClick={() => navigate(to)} />;
}

/** Filter / option pill: dark glass, green label when on (as the navbar's selected tab). */
export function Chip({ on, className, ...props }: ButtonProps & { on: boolean }) {
  return (
    <Button
      size="sm"
      tint={on ? 'var(--color-green-400)' : undefined}
      aria-pressed={on}
      className={`shrink-0 ${className ?? ''}`}
      {...props}
    />
  );
}

/**
 * Glisse's segmented control at the full width of its container. Glisse sizes each segment by
 * `--lg-tab-width` (84px) and moves the thumb by it, so it needs a pixel value: measured here.
 */
export function Segmented(props: SegmentedControlProps) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = box.current!;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const style = { ...props.style, '--lg-tab-width': `${width / props.items.length}px` } as CSSProperties;
  return <div ref={box}>{width > 0 && <SegmentedControl {...props} style={style} />}</div>;
}

/** Height + fade transition for a block that comes and goes; content stays mounted so it can animate out. */
export function Collapse({
  open,
  closedClassName = '',
  bodyClassName = '',
  children,
}: {
  open: boolean;
  closedClassName?: string;
  bodyClassName?: string;
  children: ReactNode;
}) {
  return (
    <div
      inert={!open}
      className={`grid transition-[grid-template-rows,opacity,margin] duration-300 ease-out motion-reduce:transition-none ${
        open ? 'grid-rows-[1fr] opacity-100' : `grid-rows-[0fr] opacity-0 ${closedClassName}`
      }`}
    >
      <div className={`min-h-0 overflow-hidden ${bodyClassName}`}>{children}</div>
    </div>
  );
}

export const input =
  'ui-input w-full rounded-xl px-3.5 py-3 text-base text-neutral-100 outline-none placeholder:text-neutral-500 focus:ring-2 focus:ring-green-500';

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <header className="flex items-end justify-between gap-3 pb-1">
      <div className="min-w-0">
        {subtitle && <p className="text-sm font-medium text-green-500">{subtitle}</p>}
        <h1 className="truncate text-[28px] leading-tight font-bold tracking-tight">{title}</h1>
      </div>
      {action}
    </header>
  );
}

export function BackButton({
  label = t('common.back'),
  onBack,
  fallback = '/',
}: {
  label?: string;
  onBack?: () => void;
  /** Where to go when this is the first page, as when a notification opened the app on it. */
  fallback?: string;
}) {
  const navigate = useNavigate();
  const first = useLocation().key === 'default';
  const back = () => (first ? navigate(fallback, { replace: true }) : navigate(-1));
  return (
    <Button className="self-start" icon={<Icon name="back" className="h-5 w-5" />} onClick={() => (onBack?.(), back())}>
      {label}
    </Button>
  );
}

/** A sub-page's header: Back, with the title centred. */
export function PageBar({ title, onBack, fallback }: { title: string; onBack?: () => void; fallback?: string }) {
  return (
    <header className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
      <div className="flex">
        <BackButton onBack={onBack} fallback={fallback} />
      </div>
      <h1 className="text-[20.4px] font-semibold">{title}</h1>
    </header>
  );
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="px-1 text-xs font-semibold tracking-wider text-neutral-500 uppercase">{children}</h2>;
}

export function Stat({ icon, label, value }: { icon?: IconName; label: string; value: string }) {
  return (
    <div className="min-w-0">
      <div className="flex items-center justify-center gap-1 text-xs text-neutral-400">
        {icon && <Icon name={icon} className="h-3.5 w-3.5" />}
        {label}
      </div>
      <div className="truncate font-semibold tabular-nums">{value}</div>
    </div>
  );
}

/** iOS-style grouped list row. */
export function Row({
  icon,
  iconBg = 'bg-neutral-700 text-neutral-100',
  title,
  detail,
  onClick,
  chevron = false,
  children,
}: {
  icon: IconName;
  iconBg?: string;
  title: string;
  detail?: ReactNode;
  onClick?: () => void;
  chevron?: boolean;
  children?: ReactNode;
}) {
  const body = (
    <>
      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${iconBg}`}>
        <Icon name={icon} className="h-[18px] w-[18px]" />
      </span>
      <span className="min-w-0 flex-1 text-left">{title}</span>
      {detail && <span className="truncate text-sm text-neutral-400">{detail}</span>}
      {children}
      {chevron && <Icon name="chevronRight" className="h-5 w-5 text-neutral-600" />}
    </>
  );
  const cls = 'flex w-full items-center gap-3 px-4 py-3';
  return onClick ? (
    <button className={`${cls} active:bg-neutral-800`} onClick={onClick}>
      {body}
    </button>
  ) : (
    <div className={cls}>{body}</div>
  );
}
