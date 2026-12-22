import webpush from 'web-push';
import type { Sql } from './db.js';

// Notifications that arrive while the app is closed or the phone is locked. The app can't run a
// timer in the background (iOS suspends it), so the server sends a Web Push at `rest_ends_at`, and
// one on the 1st of a month when last month's report is ready.

type Vapid = { publicKey: string; privateKey: string };
type Target = { endpoint: string; p256dh: string; auth: string };
type Subscription = Target & { lang: string };
type ReportTarget = Subscription & { user_id: string; tz: string; last_report: string | null };
/** Delivers one payload; a rejection with statusCode 404/410 means the subscription is gone. */
export type Send = (to: Target, payload: string, vapid: Vapid, ttlSeconds: number) => Promise<unknown>;

// Same texts as the app's `push.title` / `push.body` (src/i18n), in each UI language.
const PAYLOADS = {
  en: JSON.stringify({ title: "Time's up!", body: 'Rest is over — back to it.' }),
  ru: JSON.stringify({ title: 'Время вышло!', body: 'Отдых окончен — за дело.' }),
};
export const PUSH_LANGS = ['en', 'ru'] as const;
type PushLang = (typeof PUSH_LANGS)[number];
/** A notification that arrives late is worse than none (phone was off); the push service drops it after this. */
const TTL_SECONDS = 120;
/** The report is still news hours later; the phone only has to come online the same day. */
const REPORT_TTL_SECONDS = 12 * 60 * 60;
/** Local hours of the 1st in which the report is announced: not at night. */
const REPORT_HOURS = { from: 9, to: 21 };
/** setTimeout holds a timer per active rest; nothing legitimate is scheduled further out than this. */
const MAX_DELAY_MS = 2 * 60 * 60_000;

const sendWebPush: Send = (to, payload, vapid, ttlSeconds) =>
  webpush.sendNotification({ endpoint: to.endpoint, keys: { p256dh: to.p256dh, auth: to.auth } }, payload, {
    // Apple's push service wants a real-looking contact; set VAPID_SUBJECT to your own (mailto: or https:).
    vapidDetails: { subject: process.env.VAPID_SUBJECT ?? 'mailto:ttp@example.com', ...vapid },
    TTL: ttlSeconds,
    urgency: 'high',
  });

/**
 * Only real browser push services. The endpoint comes from the client and the server POSTs to it,
 * so anything else would let an account make the server call arbitrary URLs.
 */
const PUSH_HOST = /(^|\.)(push\.apple\.com|googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/;
export function isPushEndpoint(endpoint: string): boolean {
  try {
    const u = new URL(endpoint);
    return u.protocol === 'https:' && PUSH_HOST.test(u.hostname);
  } catch {
    return false;
  }
}

export function isTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** The device's date and hour right now. */
function localTime(now: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    hourCycle: 'h23',
  }).formatToParts(now);
  const get = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((p) => p.type === type)!.value);
  return { year: get('year'), month: get('month'), day: get('day'), hour: get('hour') };
}

function reportPayload(month: string, lang: PushLang): string {
  const name = new Intl.DateTimeFormat(lang, { month: 'long', timeZone: 'UTC' }).format(new Date(`${month}-01T00:00:00Z`));
  return JSON.stringify({
    ...(lang === 'ru'
      ? { title: 'Отчёт за месяц', body: `Отчёт за ${name} готов — посмотрите свой прогресс.` }
      : { title: 'Monthly report', body: `Your ${name} report is ready. See how you did.` }),
    tag: 'ttp-monthly-report', // its own, so it never replaces a rest alert
    path: `/progress/reports/${month}`,
  });
}

export type Push = ReturnType<typeof createPush>;

// ponytail: timers live in this process, so one server instance only; rehydrate() restores them after a restart.
export function createPush(sql: Sql, send: Send = sendWebPush) {
  let vapid: Promise<Vapid> | undefined;
  const timers = new Map<string, NodeJS.Timeout>();

  async function loadVapid(): Promise<Vapid> {
    const read = async () => {
      const [row] = await sql<{ public_key: string; private_key: string }[]>`
        SELECT public_key, private_key FROM push_key WHERE id = 1`;
      return row && { publicKey: row.public_key, privateKey: row.private_key };
    };
    const existing = await read();
    if (existing) return existing;
    const k = webpush.generateVAPIDKeys();
    // Two servers starting at once: the first insert wins, both then read the same pair.
    await sql`INSERT INTO push_key (id, public_key, private_key) VALUES (1, ${k.publicKey}, ${k.privateKey})
              ON CONFLICT (id) DO NOTHING`;
    return (await read())!;
  }
  const keys = () => (vapid ??= loadVapid().catch((e) => ((vapid = undefined), Promise.reject(e))));

  /** Delivers one push; a subscription the push service reports gone is removed. */
  async function deliver(to: Target, payload: string, k: Vapid, ttlSeconds: number): Promise<boolean> {
    try {
      await send(to, payload, k, ttlSeconds);
      return true;
    } catch (e) {
      const status = (e as { statusCode?: number }).statusCode;
      if (status === 404 || status === 410) await sql`DELETE FROM push_subscription WHERE endpoint = ${to.endpoint}`;
      else console.error('push failed', status ?? e);
      return false;
    }
  }

  /**
   * Tells every device whose user trained last month that the report is ready, once, during the day
   * of the 1st where the device is. Safe to call as often as you like.
   */
  async function sendReports(now = new Date()) {
    const targets = await sql<ReportTarget[]>`
      SELECT p.endpoint, p.p256dh, p.auth, p.lang, p.tz, p.last_report, p.user_id
      FROM push_subscription p LEFT JOIN user_settings s ON s.user_id = p.user_id
      WHERE p.tz IS NOT NULL AND COALESCE(s.monthly_report, true)`;
    for (const t of targets) {
      const local = localTime(now, t.tz);
      if (local.day !== 1 || local.hour < REPORT_HOURS.from || local.hour > REPORT_HOURS.to) continue;
      const [y, m] = local.month === 1 ? [local.year - 1, 12] : [local.year, local.month - 1];
      const month = `${y}-${String(m).padStart(2, '0')}`;
      if (t.last_report === month) continue;
      const [trained] = await sql`
        SELECT 1 FROM workout
        WHERE user_id = ${t.user_id} AND finished_at IS NOT NULL AND date LIKE ${`${month}-%`} LIMIT 1`;
      if (!trained) continue;
      const k = await keys();
      // Claimed before sending, so a restart or an overlapping run can't send it twice.
      const claimed = await sql`
        UPDATE push_subscription SET last_report = ${month}
        WHERE endpoint = ${t.endpoint} AND last_report IS DISTINCT FROM ${month} RETURNING 1`;
      if (claimed.length === 0) continue;
      if (!(await deliver(t, reportPayload(month, t.lang as PushLang), k, REPORT_TTL_SECONDS))) {
        // given back, for the next run to try again
        await sql`UPDATE push_subscription SET last_report = ${t.last_report} WHERE endpoint = ${t.endpoint}`;
      }
    }
  }

  async function fire(workoutId: string) {
    timers.delete(workoutId);
    try {
      // The workout may have been finished or the rest cleared since this was scheduled.
      const [w] = await sql<{ user_id: string }[]>`
        SELECT user_id FROM workout WHERE id = ${workoutId} AND finished_at IS NULL AND rest_ends_at IS NOT NULL`;
      if (!w) return;
      const targets = await sql<Subscription[]>`
        SELECT endpoint, p256dh, auth, lang FROM push_subscription WHERE user_id = ${w.user_id}`;
      const k = await keys();
      await Promise.all(targets.map((t) => deliver(t, PAYLOADS[t.lang as PushLang] ?? PAYLOADS.en, k, TTL_SECONDS)));
    } catch (e) {
      console.error('push failed', e);
    }
  }

  /** (Re)schedules the "time's up" push for a workout's rest; null (or a time already past) cancels it. */
  function schedule(workoutId: string, endsAt: Date | null) {
    clearTimeout(timers.get(workoutId));
    timers.delete(workoutId);
    const delay = endsAt ? endsAt.getTime() - Date.now() : 0;
    if (delay <= 0 || delay > MAX_DELAY_MS) return;
    timers.set(workoutId, setTimeout(() => void fire(workoutId), delay).unref());
  }

  return {
    publicKey: async () => (await keys()).publicKey,
    schedule,
    sendReports,

    /** After a restart: picks up rests that are still running. */
    async rehydrate() {
      const rows = await sql<{ id: string; rest_ends_at: Date }[]>`
        SELECT id, rest_ends_at FROM workout WHERE finished_at IS NULL AND rest_ends_at > now()`;
      for (const r of rows) schedule(r.id, r.rest_ends_at);
    },
  };
}
