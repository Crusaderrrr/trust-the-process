import { Menu } from 'glisse';
import GripIcon from '../../components/GripIcon';
import Icon from '../../components/Icon';
import type { Grip } from '../../domain/exercises';
import { t } from '../../i18n';

/**
 * The grip picker: a Glisse menu, as its `Select` is the system's own list and can't draw icons.
 * The menu's button is made for one icon, so the whole pill is passed as that icon (sized in index.css).
 */
export default function GripMenu({
  grips,
  value,
  onChange,
}: {
  grips: readonly Grip[];
  value: Grip;
  onChange: (grip: Grip) => void;
}) {
  return (
    <Menu
      className="grip-menu"
      aria-label={t('grip.named', { grip: t(`grip.${value}`) })}
      align="start"
      icon={
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <GripIcon grip={value} className="h-5 w-5" />
          {t('grip.named', { grip: t(`grip.${value}`) })}
          <Icon name="chevronDown" className="h-4 w-4 text-neutral-500" />
        </span>
      }
      items={grips.map((g) => ({
        icon: <GripIcon grip={g} />,
        label: (
          <span className={`flex flex-1 items-center justify-between gap-2 ${g === value ? 'text-green-500' : ''}`}>
            {t(`grip.${g}`)}
            {g === value && <Icon name="check" className="h-4 w-4" />}
          </span>
        ),
        onSelect: () => onChange(g),
      }))}
    />
  );
}
