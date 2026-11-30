import { Link, useLocation } from 'react-router';
import Icon, { type IconName } from './Icon';
import { t } from '../i18n';

// `also`: other routes that belong to the tab and keep it lit.
const tabs: { to: string; label: string; icon: IconName; also?: string[] }[] = [
  { to: '/', label: t('tab.today'), icon: 'today' },
  { to: '/history', label: t('tab.history'), icon: 'history' },
  { to: '/calendar', label: t('tab.calendar'), icon: 'calendar' },
  { to: '/profile', label: t('tab.profile'), icon: 'person', also: ['/exercises', '/settings'] },
];

/** Floating pill; its look and the active tab's come from the theme. */
export default function TabBar() {
  const { pathname } = useLocation();
  const under = (path: string) => pathname === path || pathname.startsWith(`${path}/`);
  return (
    <nav className="ui-tabbar pointer-events-auto relative mx-auto flex w-full max-w-md gap-1 rounded-full p-1.5">
      {tabs.map((tab) => {
        const isActive = [tab.to, ...(tab.also ?? [])].some(under);
        return (
          <Link
            key={tab.to}
            to={tab.to}
            aria-current={isActive ? 'page' : undefined}
            className={`relative flex flex-1 flex-col items-center gap-0.5 rounded-full py-1.5 text-[11px] font-medium transition duration-200 active:scale-90 ${
              isActive ? 'ui-tab-on' : 'ui-tab'
            }`}
          >
            <Icon
              name={tab.icon}
              className={`h-6 w-6 transition-transform duration-200 ${isActive ? '-translate-y-px scale-110' : ''}`}
            />
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
