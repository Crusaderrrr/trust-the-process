import type { MouseEvent } from 'react';
import { Button } from 'glisse';
import { Link, useNavigate } from 'react-router';
import Icon from '../../components/Icon';
import { GlassCard, Stat } from '../../components/ui';
import { formatDuration } from '../../domain/workout';
import { useDbQuery } from '../../hooks/useDbQuery';
import { t } from '../../i18n';
import { listHistory } from '../../repositories/workouts';
import { useAuth } from '../auth/AuthGate';
import { formatDate } from '../history/HistoryScreen';
import ProfileHeader from './ProfileHeader';

/** The Profile tab: own data first; settings behind the gear, the exercise library and workout programs below. */
export default function ProfileScreen() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const history = useDbQuery(listHistory, [], { key: 'profile-history' });
  const seconds = history?.reduce((sum, w) => sum + (Date.parse(w.finishedAt!) - Date.parse(w.startedAt)) / 1000, 0) ?? 0;
  const first = history?.at(-1); // newest first

  // Settings opens at once, so a copy of the gear stays behind to turn and fade.
  const spinGear = (e: MouseEvent<HTMLElement>) => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // Glisse's press spring moves the button (inline `scale` / `translate` toward the finger): measure
    // it at rest, and leave the spring off the copy, or the copy turns off to one side.
    const button = e.currentTarget;
    const { scale, translate } = button.style;
    Object.assign(button.style, { scale: '', translate: '' });
    const { top, left } = button.getBoundingClientRect();
    Object.assign(button.style, { scale, translate });
    const ghost = button.cloneNode(true) as HTMLElement;
    ghost.inert = true;
    Object.assign(ghost.style, {
      position: 'fixed', top: `${top}px`, left: `${left}px`, margin: '0', pointerEvents: 'none', scale: '', translate: '',
    });
    document.body.append(ghost);
    const turn = ghost.animate({ transform: 'rotate(180deg)', opacity: 0 }, { duration: 300, easing: 'ease-in', fill: 'forwards' });
    void turn.finished.finally(() => ghost.remove());
  };

  return (
    <div className="flex flex-col gap-4">
      {/* a row of its own, so everything else starts below it */}
      <Button
        className="-mb-6 self-end"
        icon={<Icon name="settings" />}
        aria-label={t('tab.settings')}
        onClick={(e) => (spinGear(e), navigate('/settings'))}
      />
      <ProfileHeader username={user.username} detail={first && t('profile.since', { date: formatDate(first.date) })} />
      {history && (
        <GlassCard className="grid grid-cols-2 gap-2 p-3 text-center">
          <Stat icon="dumbbell" label={t('profile.workouts')} value={String(history.length)} />
          <Stat icon="clock" label={t('stat.time')} value={formatDuration(seconds)} />
        </GlassCard>
      )}
      <GlassCard interactive>
        <Link to="/exercises" className="flex items-center gap-3 px-4 py-3">
          <span className="ui-row-accent flex h-8 w-8 shrink-0 items-center justify-center rounded-lg">
            <Icon name="dumbbell" className="h-[18px] w-[18px]" />
          </span>
          <span className="flex-1 font-medium">{t('tab.exercises')}</span>
          <Icon name="chevronRight" className="h-5 w-5 text-neutral-600" />
        </Link>
      </GlassCard>
      <GlassCard interactive>
        <Link to="/programs" className="flex items-center gap-3 px-4 py-3">
          <span className="ui-row-accent flex h-8 w-8 shrink-0 items-center justify-center rounded-lg">
            <Icon name="plan" className="h-[18px] w-[18px]" />
          </span>
          <span className="flex-1 font-medium">{t('programs.pageTitle')}</span>
          <Icon name="chevronRight" className="h-5 w-5 text-neutral-600" />
        </Link>
      </GlassCard>
      <GlassCard interactive>
        <Link to="/guide" className="flex items-center gap-3 px-4 py-3">
          <span className="ui-row-accent flex h-8 w-8 shrink-0 items-center justify-center rounded-lg">
            <Icon name="search" className="h-[18px] w-[18px]" />
          </span>
          <span className="flex-1 font-medium">{t('guide.title')}</span>
          <Icon name="chevronRight" className="h-5 w-5 text-neutral-600" />
        </Link>
      </GlassCard>
    </div>
  );
}
