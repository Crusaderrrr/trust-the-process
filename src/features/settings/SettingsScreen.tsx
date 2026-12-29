import { useRef, useState } from 'react';
import { Button, Switch } from 'glisse';
import { confirmAsync } from '../../components/confirm';
import Icon from '../../components/Icon';
import { useSidePage } from '../../components/useSidePage';
import Sheet from '../../components/Sheet';
import { Chip, GlassCard, PageBar, Row, SectionTitle, Segmented } from '../../components/ui';
import { today } from '../../domain/dates';
import { formatLimit, formatRest, MAX_WORKOUT_OPTIONS, REST_OPTIONS } from '../../domain/workout';
import { TEMPLATE_STARTS } from '../../domain/templates';
import { useDbQuery } from '../../hooks/useDbQuery';
import { getDefaultRest, setDefaultRest } from '../../repositories/exercises';
import { cachedMaxWorkout, getMaxWorkout, setMaxWorkout } from '../../repositories/longWorkout';
import { cachedTemplateStart, getTemplateStart, setTemplateStart } from '../../repositories/templateStart';
import { exportData, importFile } from '../../repositories/dataTransfer';
import { getMonthlyReport, setMonthlyReport } from '../../repositories/monthlyReport';
import { requestNotificationPermission } from '../workout/notify';
import { applyTheme, getTheme, THEMES } from '../../themes';
import { useAuth } from '../auth/AuthGate';
import AiSummarySheet from './AiSummarySheet';
import InviteSheet from './InviteSheet';
import { dateLocale, lang, LANGUAGES, setLang, t, tn, type Lang } from '../../i18n';

export default function SettingsScreen() {
  const [message, setMessage] = useState('');
  const [theme, setTheme] = useState(getTheme);
  const defaultRest = useDbQuery(getDefaultRest, []);
  const [restSheet, setRestSheet] = useState(false);
  const maxWorkout = useDbQuery(getMaxWorkout, [], { key: 'max-workout', initial: cachedMaxWorkout });
  const [maxSheet, setMaxSheet] = useState(false);
  const templateStart = useDbQuery(getTemplateStart, [], { key: 'template-start', initial: cachedTemplateStart });
  const [startSheet, setStartSheet] = useState(false);
  const monthlyReport = useDbQuery(getMonthlyReport, [], { key: 'monthly-report' });
  const { user, logout } = useAuth();
  const [inviteSheet, setInviteSheet] = useState(false);
  const [aiSheet, setAiSheet] = useState(false);
  const [importMsg, setImportMsg] = useState('');
  const [importing, setImporting] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const { ref: pageRef, className: slideIn, slideOut } = useSidePage();

  async function runImport(file: File) {
    setImporting(true);
    try {
      const r = await importFile({ name: file.name, text: await file.text() }, (done, total) =>
        setImportMsg(t('data.importing', { done, total })),
      );
      setImportMsg(
        [
          tn(r.workouts, 'data.imported'),
          r.newExercises.length && tn(r.newExercises.length, 'data.created'),
          r.removed && tn(r.removed, 'data.removed'),
        ]
          .filter(Boolean)
          .join(' '),
      );
    } catch (e) {
      setImportMsg(t('data.importFailed', { error: e instanceof Error ? e.message : String(e) }));
    } finally {
      setImporting(false);
    }
  }
  async function runExport() {
    setImporting(true);
    setImportMsg(t('data.exporting'));
    try {
      const url = URL.createObjectURL(new Blob([await exportData()], { type: 'application/json' }));
      const a = Object.assign(document.createElement('a'), {
        href: url,
        download: `ttp-export-${today()}.json`,
      });
      a.click();
      URL.revokeObjectURL(url);
      setImportMsg(t('data.exported'));
    } catch (e) {
      setImportMsg(t('data.exportFailed', { error: e instanceof Error ? e.message : String(e) }));
    } finally {
      setImporting(false);
    }
  }
  return (
    <div ref={pageRef} className={`flex flex-col gap-5 ${slideIn}`}>
      <PageBar title={t('tab.settings')} onBack={slideOut} />

      <section className="flex flex-col gap-2">
        <SectionTitle>{t('settings.account')}</SectionTitle>
        <GlassCard>
          <div className="overflow-hidden">
            <Row icon="check" iconBg="ui-row-accent" title={t('settings.signedInAs')} detail={user.username} />
          </div>
        </GlassCard>
        {user.isAdmin && (
          <Button size="lg" onClick={() => setInviteSheet(true)}>
            {t('settings.invite')}
          </Button>
        )}
        <Button
          size="lg"
          destructive
          onClick={() =>
            void confirmAsync(t('settings.logoutConfirm')).then((ok) => {
              if (ok) void logout().catch((e: unknown) => setMessage(t('settings.logoutFailed', { error: String(e) })));
            })
          }
        >
          {t('settings.logout')}
        </Button>
        {message && <p className="px-1 text-sm text-neutral-300">{message}</p>}
      </section>

      <section className="flex flex-col gap-2">
        <SectionTitle>{t('settings.workout')}</SectionTitle>
        <GlassCard>
          <div className="divide-y divide-ink/[0.06] overflow-hidden">
            <Row
              icon="timer"
              iconBg="ui-row-accent"
              title={t('settings.defaultRest')}
              detail={defaultRest === undefined ? '' : formatRest(defaultRest)}
              onClick={() => setRestSheet(true)}
              chevron
            />
            <Row
              icon="clock"
              iconBg="ui-row-accent"
              title={t('settings.maxWorkout')}
              detail={maxWorkout === undefined ? '' : formatLimit(maxWorkout)}
              onClick={() => setMaxSheet(true)}
              chevron
            />
            <Row
              icon="plan"
              iconBg="ui-row-accent"
              title={t('settings.templateStart')}
              detail={templateStart === undefined ? '' : t(`templateStart.${templateStart}`)}
              onClick={() => setStartSheet(true)}
              chevron
            />
          </div>
        </GlassCard>
        <p className="px-1 text-xs text-neutral-500">
          {t('settings.defaultRestHint')} {t('settings.maxWorkoutHint')}
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <SectionTitle>{t('settings.notifications')}</SectionTitle>
        <GlassCard>
          <div className="overflow-hidden">
            <Row icon="trending" iconBg="ui-row-accent" title={t('settings.monthlyReport')}>
              <Switch
                aria-label={t('settings.monthlyReport')}
                checked={monthlyReport ?? false}
                disabled={monthlyReport === undefined}
                onCheckedChange={(on) => {
                  if (on) requestNotificationPermission(); // needs this tap
                  void setMonthlyReport(on).catch(console.error);
                }}
              />
            </Row>
          </div>
        </GlassCard>
        <p className="px-1 text-xs text-neutral-500">{t('settings.monthlyReportHint')}</p>
      </section>

      <section className="flex flex-col gap-2">
        <SectionTitle>{t('settings.theme')}</SectionTitle>
        <div className="flex flex-wrap justify-center gap-3 py-1">
          {THEMES.map(({ id, pill }) => {
            const on = id === theme;
            return (
              <Button
                key={id}
                size="lg"
                variant="filled"
                tint={on ? pill.accent : pill.surface}
                style={{ color: on ? pill.onAccent : pill.text }}
                className={on ? 'theme-pill ui-glow' : 'theme-pill'}
                aria-pressed={on}
                onClick={() => {
                  applyTheme(id);
                  setTheme(id);
                }}
              >
                {t(`theme.${id}`)}
              </Button>
            );
          })}
        </div>
      </section>

      <section className="flex flex-col gap-2">
        <SectionTitle>{t('settings.language')}</SectionTitle>
        <Segmented
          size="lg"
          items={LANGUAGES.map((l) => ({ value: l.id, label: l.name }))}
          value={lang}
          onValueChange={(id) => id !== lang && setLang(id as Lang)}
        />
      </section>

      <section className="flex flex-col gap-2">
        <SectionTitle>{t('settings.data')}</SectionTitle>
        <Button size="lg" disabled={importing} icon={<Icon name="upload" className="h-5 w-5 text-green-500" />} onClick={() => void runExport()}>
          {t('data.export')} <span className="text-neutral-500">(JSON)</span>
        </Button>
        <Button size="lg" icon={<Icon name="trending" className="h-5 w-5 text-green-500" />} onClick={() => setAiSheet(true)}>
          {t('ai.title')}
        </Button>
        <Button size="lg" disabled={importing} icon={<Icon name="download" className="h-5 w-5 text-green-500" />} onClick={() => fileInput.current?.click()}>
          {t('data.import')} <span className="text-neutral-500">{t('data.importFormats')}</span>
        </Button>
        <input
          ref={fileInput}
          type="file"
          accept=".json,.csv,application/json,text/csv"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) void runImport(f);
          }}
        />
        {importMsg && <p className="px-1 text-sm text-neutral-300">{importMsg}</p>}
        <p className="px-1 text-xs text-neutral-500">
          {t('data.importHint')}
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <SectionTitle>{t('settings.about')}</SectionTitle>
        <GlassCard>
          <div className="overflow-hidden">
            <Row
              icon="settings"
              iconBg="ui-row-muted"
              title={t('settings.version')}
              detail={
                <>
                  <span className="text-neutral-200">{__APP_VERSION__}</span>
                  <span className="ml-2 text-neutral-500">{new Date(__BUILD_TIME__).toLocaleDateString(dateLocale())}</span>
                </>
              }
            />
          </div>
        </GlassCard>
        <p className="px-1 text-xs text-neutral-500">
          Trust The Process ·{' '}
          <a className="underline" href="https://repdb.co" target="_blank" rel="noreferrer">
            {t('settings.repdb')}
          </a>{' '}
          · {t('settings.icons')}
        </p>
      </section>

      {inviteSheet && <InviteSheet onClose={() => setInviteSheet(false)} />}
      {aiSheet && <AiSummarySheet onClose={() => setAiSheet(false)} />}

      {maxSheet && (
        <Sheet title={t('settings.maxWorkout')} onClose={() => setMaxSheet(false)}>
          <div className="grid grid-cols-4 gap-2 pb-2">
            {MAX_WORKOUT_OPTIONS.map((m) => (
              <Chip
                key={m}
                on={m === maxWorkout}
                size="lg"
                onClick={async () => {
                  await setMaxWorkout(m);
                  setMaxSheet(false);
                }}
              >
                {formatLimit(m)}
              </Chip>
            ))}
          </div>
        </Sheet>
      )}

      {startSheet && (
        <Sheet title={t('settings.templateStartTitle')} onClose={() => setStartSheet(false)}>
          <ul className="divide-y divide-ink/[0.06] pb-2">
            {TEMPLATE_STARTS.map((mode) => (
              <li key={mode}>
                <button
                  className="flex w-full items-center gap-3 px-2 py-3 text-left"
                  aria-pressed={mode === templateStart}
                  onClick={async () => {
                    await setTemplateStart(mode);
                    setStartSheet(false);
                  }}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{t(`templateStart.${mode}`)}</span>
                    <span className="block text-sm text-neutral-400">{t(`templateStart.${mode}Hint`)}</span>
                  </span>
                  {mode === templateStart && <Icon name="check" className="h-5 w-5 shrink-0 text-green-500" />}
                </button>
              </li>
            ))}
          </ul>
        </Sheet>
      )}

      {restSheet && (
        <Sheet title={t('settings.defaultRest')} onClose={() => setRestSheet(false)}>
          <div className="grid grid-cols-3 gap-2 pb-2">
            {REST_OPTIONS.map((s) => (
              <Chip
                key={s}
                on={s === defaultRest}
                size="lg"
                onClick={async () => {
                  await setDefaultRest(s);
                  setRestSheet(false);
                }}
              >
                {formatRest(s)}
              </Chip>
            ))}
          </div>
        </Sheet>
      )}
    </div>
  );
}
