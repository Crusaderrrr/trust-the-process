import type { AnchorHTMLAttributes } from 'react';
import { TabBar as GlisseTabBar } from 'glisse';
import { Link, useLocation } from 'react-router';
import Icon, { type IconName } from './Icon';
import { t } from '../i18n';

// `also`: other routes that belong to the tab and keep it lit.
const tabs: { to: string; label: string; icon: IconName; also?: string[] }[] = [
  { to: '/', label: t('tab.today'), icon: 'today' },
  { to: '/progress', label: t('tab.progress'), icon: 'trending', also: ['/history'] },
  { to: '/calendar', label: t('tab.calendar'), icon: 'calendar' },
  { to: '/profile', label: t('tab.profile'), icon: 'person', also: ['/exercises', '/settings', '/programs'] },
];

const items = tabs.map((tab) => ({
  value: tab.to,
  href: tab.to,
  label: tab.label,
  icon: <Icon name={tab.icon} className="h-6 w-6" />,
}));

// Glisse hands its tabs an `href`; react-router wants `to`.
function RouterLink({ href = '/', ...rest }: AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <Link to={href} {...rest} />;
}

/** iOS-26 liquid-glass tab bar (Glisse). */
export default function TabBar() {
  const { pathname } = useLocation();
  const under = (path: string) => pathname === path || pathname.startsWith(`${path}/`);
  const active = tabs.find((tab) => [tab.to, ...(tab.also ?? [])].some(under));
  return (
    <div className="tab-rise pointer-events-auto mx-auto flex w-full max-w-md justify-center">
      <GlisseTabBar items={items} value={active?.to ?? null} link={RouterLink} aria-label="Main" />
    </div>
  );
}
