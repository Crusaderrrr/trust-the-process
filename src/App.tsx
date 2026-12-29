import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, Navigate, Route, Routes, useLocation, useNavigate, useNavigationType } from 'react-router';
import Icon from './components/Icon';
import TabBar from './components/TabBar';
import { ConfirmHost, confirmAsync } from './components/confirm';
import { formatClock } from './domain/workout';
import { useDbQuery, useNow } from './hooks/useDbQuery';
import SyncBadge from './components/SyncBadge';
import UpdateBanner from './components/UpdateBanner';
import { refreshLastNotes } from './repositories/lastNotes';
import { refreshLastSets } from './repositories/lastSets';
import { prepareTemplateStart } from './repositories/templateStart';
import { deleteWorkout, getActiveWorkout } from './repositories/workouts';
import { syncPushIfAllowed } from './features/workout/notify';
import TodayScreen from './features/today/TodayScreen';
import HistoryScreen from './features/history/HistoryScreen';
import ProgressScreen from './features/progress/ProgressScreen';
import ExerciseUsageScreen from './features/progress/ExerciseUsageScreen';
import ReportScreen from './features/progress/ReportScreen';
import ReportsScreen from './features/progress/ReportsScreen';
import { EditWorkoutScreen, WorkoutDetailScreen } from './features/history/WorkoutDetailScreen';
import CalendarScreen from './features/calendar/CalendarScreen';
import ProfileScreen from './features/profile/ProfileScreen';
import ExercisesScreen from './features/exercises/ExercisesScreen';
import SettingsScreen from './features/settings/SettingsScreen';
import GuideScreen from './features/guide/GuideScreen';
import ProgramsScreen from './features/templates/ProgramsScreen';
import ExerciseProgressScreen from './features/progress/ExerciseProgressScreen';
import ActiveWorkoutScreen from './features/workout/ActiveWorkoutScreen';
import { t } from './i18n';
import { hideSplash } from './splash';
import { loadExerciseNames } from './repositories/exerciseNames';

export default function App() {
  const { pathname } = useLocation();
  // The logging screens are full-screen, like Hevy.
  const fullScreen = pathname === '/workout' || pathname.endsWith('/edit');
  // A page opened from further down another starts at its top (the scroller is shared).
  const main = useRef<HTMLElement>(null);
  const navigation = useNavigationType();
  useLayoutEffect(() => {
    if (navigation === 'PUSH') main.current?.scrollTo(0, 0);
  }, [pathname, navigation]);
  // Today takes the splash down itself, once its data is in; any other first page does it at once.
  useEffect(() => {
    if (pathname !== '/') void hideSplash();
  }, [pathname]);
  // Keep the offline copies of "Previous" and of the latest notes fresh.
  useEffect(() => {
    void refreshLastSets();
    void refreshLastNotes();
    void prepareTemplateStart();
    syncPushIfAllowed();
  }, []);
  // A tap on a notification while the app is open: the service worker says where to go.
  const navigate = useNavigate();
  useEffect(() => {
    const open = (e: MessageEvent) => {
      const data = e.data as { type?: string; path?: string } | null;
      if (data?.type === 'ttp-open' && data.path) navigate(data.path);
    };
    navigator.serviceWorker?.addEventListener('message', open);
    return () => navigator.serviceWorker?.removeEventListener('message', open);
  }, [navigate]);
  // Translated exercise names: shown from the device copy, re-rendered once the server's arrive.
  const [, setNamesLoaded] = useState(false);
  useEffect(() => void loadExerciseNames().then(setNamesLoaded), []);

  return (
    <div className={`flex h-full flex-col ${fullScreen ? '' : 'pt-[env(safe-area-inset-top)]'}`}>
      {/* Logging screens manage their own scrolling (fixed header + scrolling body). */}
      <main ref={main} className={fullScreen ? 'min-h-0 flex-1' : 'scroll-area min-h-0 flex-1 overflow-x-hidden px-4 pt-3 pb-36'}>
        {/* Keyed by route so each screen fades in: Glisse fits a card's glass (rim, refraction) a
            moment after it mounts, and the fade covers that instead of showing the glass settle. */}
        <div key={pathname} className={fullScreen ? 'contents' : 'screen-in'}>
        <Routes>
          <Route path="/" element={<TodayScreen />} />
          <Route path="/workout" element={<ActiveWorkoutScreen />} />
          <Route path="/progress" element={<ProgressScreen />} />
          <Route path="/progress/exercises" element={<ExerciseUsageScreen />} />
          <Route path="/progress/reports" element={<ReportsScreen />} />
          <Route path="/progress/reports/:month" element={<ReportScreen />} />
          <Route path="/history" element={<HistoryScreen />} />
          <Route path="/history/:id" element={<WorkoutDetailScreen />} />
          <Route path="/history/:id/edit" element={<EditWorkoutScreen />} />
          <Route path="/calendar" element={<CalendarScreen />} />
          <Route path="/profile" element={<ProfileScreen />} />
          <Route path="/exercises" element={<ExercisesScreen />} />
          <Route path="/exercises/:id" element={<ExerciseProgressScreen />} />
          <Route path="/settings" element={<SettingsScreen />} />
          <Route path="/guide" element={<GuideScreen />} />
          <Route path="/programs" element={<ProgramsScreen />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </div>
      </main>
      {!fullScreen && (
        // Floats over the content (which has room to scroll past it); only the bars take touches.
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex flex-col gap-2 px-3 pb-[max(0.5rem,calc(env(safe-area-inset-bottom)-0.5rem))]">
          <UpdateBanner />
          <SyncBadge />
          <ActiveWorkoutBar />
          <TabBar />
        </div>
      )}
      <ConfirmHost />
    </div>
  );
}

/** Mini-bar above the tab pill while a workout is in progress. */
function ActiveWorkoutBar() {
  const active = useDbQuery(getActiveWorkout, []);
  const now = useNow();
  if (!active) return null;
  return (
    <div className="pointer-events-auto mx-auto flex w-full max-w-md items-center rounded-2xl bg-green-500 text-on-accent shadow-lg shadow-black/40">
      <Link to="/workout" className="flex min-w-0 flex-1 items-center gap-3 py-2.5 pl-4">
        <Icon name="dumbbell" className="h-5 w-5" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold">{active.title}</span>
          <span className="text-xs font-medium opacity-75">{t('workout.inProgress')}</span>
        </span>
        <span className="font-semibold tabular-nums">{formatClock((now - Date.parse(active.startedAt)) / 1000)}</span>
        <Icon name="chevronRight" className="h-5 w-5" />
      </Link>
      <button
        className="mx-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl active:bg-black/15"
        onClick={() => void confirmAsync(t('editor.discardConfirm')).then((ok) => void (ok && deleteWorkout(active.id)))}
        aria-label={t('editor.discard')}
      >
        <Icon name="delete" className="h-5 w-5" />
      </button>
    </div>
  );
}
