import { NavLink } from 'react-router';
import Icon, { type IconName } from './Icon';
import { t } from '../i18n';

const tabs: { to: string; label: string; icon: IconName }[] = [
  { to: '/', label: t('tab.today'), icon: 'today' },
  { to: '/history', label: t('tab.history'), icon: 'history' },
  { to: '/calendar', label: t('tab.calendar'), icon: 'calendar' },
  { to: '/exercises', label: t('tab.exercises'), icon: 'dumbbell' },
  { to: '/settings', label: t('tab.settings'), icon: 'settings' },
];

/** Floating pill; its look and the active tab's come from the theme. */
export default function TabBar() {
  return (
    <nav className="ui-tabbar pointer-events-auto relative mx-auto flex w-full max-w-md gap-1 rounded-full p-1.5">
      {tabs.map((t) => (
        <NavLink
          key={t.to}
          to={t.to}
          end={t.to === '/'}
          className={({ isActive }) =>
            `relative flex flex-1 flex-col items-center gap-0.5 rounded-full py-1.5 text-[11px] font-medium transition duration-200 active:scale-90 ${
              isActive ? 'ui-tab-on' : 'ui-tab'
            }`
          }
        >
          {({ isActive }) => (
            <>
              <Icon
                name={t.icon}
                className={`h-6 w-6 transition-transform duration-200 ${isActive ? '-translate-y-px scale-110' : ''}`}
              />
              {t.label}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}
