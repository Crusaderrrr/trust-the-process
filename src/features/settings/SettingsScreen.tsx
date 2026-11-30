import { useRef, useState } from 'react';
import Icon from '../../components/Icon';
import { useSidePage } from '../../components/useSidePage';
import Sheet from '../../components/Sheet';
import { BackButton, btn, card, PageHeader, Row, SectionTitle } from '../../components/ui';
import { today } from '../../domain/dates';
import { formatRest, REST_OPTIONS } from '../../domain/workout';
import { useDbQuery } from '../../hooks/useDbQuery';
import { getDefaultRest, setDefaultRest } from '../../repositories/exercises';
import { exportData, importFile } from '../../repositories/dataTransfer';
import { applyTheme, getTheme, THEMES } from '../../themes';
import { useAuth } from '../auth/AuthGate';
import InviteSheet from './InviteSheet';
import { dateLocale, lang, LANGUAGES, setLang, t, tn } from '../../i18n';

export default function SettingsScreen() {
  const [message, setMessage] = useState('');
  const [theme, setTheme] = useState(getTheme);
  const defaultRest = useDbQuery(getDefaultRest, []);
  const [restSheet, setRestSheet] = useState(false);
  const { user, logout } = useAuth();
  const [inviteSheet, setInviteSheet] = useState(false);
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
      <BackButton onBack={slideOut} />
      <PageHeader title={t('tab.settings')} />

      <section className="flex flex-col gap-2">
        <SectionTitle>{t('settings.account')}</SectionTitle>
        <div className={`${card} overflow-hidden`}>
          <Row icon="check" iconBg="ui-row-accent" title={t('settings.signedInAs')} detail={user.username} />
        </div>
        {user.isAdmin && (
          <button className={btn.secondary} onClick={() => setInviteSheet(true)}>
            {t('settings.invite')}
          </button>
        )}
        <button
          className={btn.danger}
          onClick={() =>
            confirm(t('settings.logoutConfirm')) &&
            void logout().catch((e: unknown) => setMessage(t('settings.logoutFailed', { error: String(e) })))
          }
        >
          {t('settings.logout')}
        </button>
        {message && <p className="px-1 text-sm text-neutral-300">{message}</p>}
      </section>

      <section className="flex flex-col gap-2">
        <SectionTitle>{t('settings.workout')}</SectionTitle>
        <div className={`${card} overflow-hidden`}>
          <Row
            icon="timer"
            iconBg="ui-row-accent"
            title={t('settings.defaultRest')}
            detail={defaultRest === undefined ? '' : formatRest(defaultRest)}
            onClick={() => setRestSheet(true)}
            chevron
          />
        </div>
        <p className="px-1 text-xs text-neutral-500">
          {t('settings.defaultRestHint')}
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <SectionTitle>{t('settings.theme')}</SectionTitle>
        <div className="flex gap-2">
          {THEMES.map((th) => (
            <button
              key={th.id}
              className={`${btn.chip(th.id === theme)} flex-1 py-3!`}
              aria-pressed={th.id === theme}
              onClick={() => {
                applyTheme(th.id);
                setTheme(th.id);
              }}
            >
              {t(`theme.${th.id}`)}
            </button>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-2">
        <SectionTitle>{t('settings.language')}</SectionTitle>
        <div className="flex gap-2">
          {LANGUAGES.map((l) => (
            <button
              key={l.id}
              className={`${btn.chip(l.id === lang)} flex-1 py-3!`}
              aria-pressed={l.id === lang}
              onClick={() => l.id !== lang && setLang(l.id)}
            >
              {l.name}
            </button>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-2">
        <SectionTitle>{t('settings.data')}</SectionTitle>
        <button className={btn.secondary} disabled={importing} onClick={() => void runExport()}>
          <Icon name="upload" className="h-5 w-5 text-green-500" />
          <span className="flex flex-col text-left">
            {t('data.export')}
            <span className="text-sm text-neutral-500">(JSON)</span>
          </span>
        </button>
        <button className={btn.secondary} disabled={importing} onClick={() => fileInput.current?.click()}>
          <Icon name="download" className="h-5 w-5 text-green-500" />
          <span className="flex flex-col text-left">
            {t('data.import')}
            <span className="text-sm text-neutral-500">{t('data.importFormats')}</span>
          </span>
        </button>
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
        <div className={`${card} overflow-hidden`}>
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
        <p className="px-1 text-xs text-neutral-500">
          Trust The Process ·{' '}
          <a className="underline" href="https://repdb.co" target="_blank" rel="noreferrer">
            {t('settings.repdb')}
          </a>{' '}
          · {t('settings.icons')}
        </p>
      </section>

      {inviteSheet && <InviteSheet onClose={() => setInviteSheet(false)} />}

      {restSheet && (
        <Sheet title={t('settings.defaultRest')} onClose={() => setRestSheet(false)}>
          <div className="grid grid-cols-3 gap-2 pb-2">
            {REST_OPTIONS.map((s) => (
              <button
                key={s}
                className={`${btn.chip(s === defaultRest)} py-3 text-base`}
                onClick={async () => {
                  await setDefaultRest(s);
                  setRestSheet(false);
                }}
              >
                {formatRest(s)}
              </button>
            ))}
          </div>
        </Sheet>
      )}
    </div>
  );
}
