import { useLocation, useNavigate } from 'react-router';
import Icon from '../../components/Icon';
import { btn, card, PageHeader, Stat } from '../../components/ui';
import { formatWeight } from '../../domain/sets';
import { formatDuration } from '../../domain/workout';
import { useDbQuery } from '../../hooks/useDbQuery';
import { t } from '../../i18n';
import { listHistory } from '../../repositories/workouts';
import { useAuth } from '../auth/AuthGate';
import ExercisesScreen from '../exercises/ExercisesScreen';
import { formatDate } from '../history/HistoryScreen';
import SettingsScreen from '../settings/SettingsScreen';

const SECTIONS = [
  { path: '/profile', label: t('tab.profile') },
  { path: '/exercises', label: t('tab.exercises') },
  { path: '/settings', label: t('tab.settings') },
];

/**
 * The Profile tab: own data, the exercise library and settings behind one switch. Each keeps its own
 * route, so "back" from an exercise returns to the library.
 */
export default function ProfileScreen() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2" role="tablist">
        {SECTIONS.map((s) => (
          <button
            key={s.path}
            role="tab"
            aria-selected={s.path === pathname}
            className={`${btn.chip(s.path === pathname)} flex-1`}
            // replace: switching sections shouldn't pile up in the back history
            onClick={() => navigate(s.path, { replace: true })}
          >
            {s.label}
          </button>
        ))}
      </div>
      {pathname === '/exercises' ? <ExercisesScreen /> : pathname === '/settings' ? <SettingsScreen /> : <Overview />}
    </div>
  );
}

function Overview() {
  const { user } = useAuth();
  const history = useDbQuery(listHistory, [], { key: 'profile-history' });
  const volume = history?.reduce((sum, w) => sum + w.volume, 0) ?? 0;
  const seconds = history?.reduce((sum, w) => sum + (Date.parse(w.finishedAt!) - Date.parse(w.startedAt)) / 1000, 0) ?? 0;
  const first = history?.at(-1); // newest first

  return (
    <>
      <PageHeader title={user.username} />
      {history && (
        <div className={`${card} grid grid-cols-3 gap-2 p-3 text-center`}>
          <Stat icon="dumbbell" label={t('profile.workouts')} value={String(history.length)} />
          <Stat icon="weight" label={t('stat.volume')} value={t('unit.kgValue', { v: formatWeight(volume) })} />
          <Stat icon="clock" label={t('stat.time')} value={formatDuration(seconds)} />
        </div>
      )}
      {first && (
        <p className="flex items-center gap-2 px-1 text-sm text-neutral-400">
          <Icon name="calendar" className="h-4 w-4" />
          {t('profile.since', { date: formatDate(first.date) })}
        </p>
      )}
    </>
  );
}
