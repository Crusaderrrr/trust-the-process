import { notifyChange } from './events';
import { lang, t, tMaybe } from '../i18n';

/** Thrown for any non-2xx answer; `message` is user-facing: the UI-language text for the server's error code if there is one, else the server's own text. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/** True when the request never reached the server (offline, laptop down), as opposed to an HTTP error. */
export const isNetworkError = (e: unknown): boolean => !(e instanceof ApiError);

// JSON content type on every request, including body-less POSTs: the server rejects anything else
// for state-changing calls (CSRF guard).
export async function api<T>(method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE', path: string, body?: unknown): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method,
    headers: { 'content-type': 'application/json' },
    body: method === 'GET' ? undefined : JSON.stringify(body ?? {}),
  });
  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const body = data as { error?: string; message?: string } | null;
    // Validation details only exist in English; other languages get a generic line.
    const generic = body?.error === 'invalid_input' && lang !== 'en' ? t('error.invalidInput') : undefined;
    const message =
      generic ?? (body?.error && tMaybe(`error.${body.error}`)) ?? body?.message ?? t('error.status', { status: res.status });
    throw new ApiError(res.status, message);
  }
  // Saving a workout document changes nothing on screen (the local copy is the truth; every edit already
  // notified), so it must not make every mounted query hit the server again.
  if (method !== 'GET' && !(method === 'PUT' && path.startsWith('/workouts/'))) notifyChange();
  return data as T;
}
