import { useEffect, useState } from 'react';
import { Button } from 'glisse';
import Sheet from '../../components/Sheet';
import { Chip } from '../../components/ui';
import { SUMMARY_WEEKS, type SummaryWeeks } from '../../domain/aiSummary';
import { exportAiSummary } from '../../repositories/dataTransfer';
import { lang, t } from '../../i18n';

/** `text`: null = nothing was logged in the period. */
type Result = { weeks: SummaryWeeks; text: string | null; error?: string };

export default function AiSummarySheet({ onClose }: { onClose: () => void }) {
  const [weeks, setWeeks] = useState<SummaryWeeks>(4);
  const [result, setResult] = useState<Result>();
  const [copied, setCopied] = useState<string>();

  // Built before Copy / Share are pressed: both only work straight from a tap, not after a fetch.
  useEffect(() => {
    let cancelled = false;
    exportAiSummary(weeks, lang === 'ru' ? 'Russian' : undefined).then(
      (text) => !cancelled && setResult({ weeks, text }),
      (e: unknown) => !cancelled && setResult({ weeks, text: null, error: e instanceof Error ? e.message : String(e) }),
    );
    return () => {
      cancelled = true;
    };
  }, [weeks]);

  const current = result?.weeks === weeks ? result : undefined;
  const text = current?.text;

  return (
    <Sheet title={t('ai.title')} onClose={onClose}>
      <div className="flex flex-col gap-3 pb-2">
        <p className="text-sm text-neutral-400">{t('ai.hint')}</p>
        <div className="grid grid-cols-2 gap-2">
          {SUMMARY_WEEKS.map((w) => (
            <Chip key={w} size="lg" on={w === weeks} onClick={() => setWeeks(w)}>
              {t(`ai.weeks${w}`)}
            </Chip>
          ))}
        </div>
        {text ? (
          // selectable, so it can still be copied by hand if the clipboard is blocked
          <pre className="max-h-48 overflow-auto rounded-xl bg-ink/[0.06] p-3 text-xs whitespace-pre-wrap text-neutral-300 select-text">
            {text}
          </pre>
        ) : (
          <p className="text-sm text-neutral-300">
            {!current ? t('ai.loading') : current.error ? t('data.exportFailed', { error: current.error }) : t('ai.empty')}
          </p>
        )}
        {text && (
          <Button
            size="lg"
            variant="filled"
            onClick={() => void navigator.clipboard.writeText(text).then(() => setCopied(text), console.error)}
          >
            {copied === text ? t('ai.copied') : t('ai.copy')}
          </Button>
        )}
        {text && typeof navigator.share === 'function' && (
          // rejects when the user just closes the share sheet
          <Button size="lg" onClick={() => void navigator.share({ text }).catch(() => {})}>
            {t('ai.share')}
          </Button>
        )}
      </div>
    </Sheet>
  );
}
