import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useState, type FormEvent, type ReactNode } from 'react';
import * as authApi from '../../api/auth';
import { isNetworkError } from '../../api/client';
import { Button, Input } from 'glisse';
import { clearQueryCache } from '../../hooks/useDbQuery';
import { forgetGuide } from '../../repositories/guide';
import { forgetExercises } from '../../repositories/exerciseCache';
import { forgetLastNotes } from '../../repositories/lastNotes';
import { forgetLastSets } from '../../repositories/lastSets';
import { forgetLastTemplates } from '../../repositories/lastTemplates';
import { forgetPrograms } from '../../repositories/programs';
import { forgetTemplateStart } from '../../repositories/templateStart';
import { t } from '../../i18n';
import { getTheme, showTheme } from '../../themes';
import { hideSplash } from '../../splash';

const LAST_USER_KEY = 'ttp.lastUser';

type AuthState = { user: authApi.User; logout: () => Promise<void> };
const AuthContext = createContext<AuthState | null>(null);

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth outside AuthGate');
  return ctx;
}

// Remembered only so the installed PWA still opens at the gym with no signal; the server is the
// authority whenever it is reachable.
function rememberedUser(): authApi.User | null {
  try {
    return JSON.parse(localStorage.getItem(LAST_USER_KEY) ?? 'null') as authApi.User | null;
  } catch {
    return null;
  }
}
function remember(user: authApi.User | null) {
  try {
    if (user) localStorage.setItem(LAST_USER_KEY, JSON.stringify(user));
    else localStorage.removeItem(LAST_USER_KEY);
  } catch {
    // Private mode etc.: losing the offline shortcut is acceptable.
  }
}

type Gate = { status: 'loading' } | { status: 'anonymous' } | { status: 'user'; user: authApi.User };

/** Renders the app only for a logged-in user; otherwise the login / sign-up screen. */
export default function AuthGate({ children }: { children: ReactNode }) {
  const [gate, setGate] = useState<Gate>({ status: 'loading' });

  useEffect(() => {
    authApi.fetchMe().then(
      (user) => {
        remember(user);
        setGate({ status: 'user', user });
      },
      (e: unknown) => {
        const cached = isNetworkError(e) ? rememberedUser() : null;
        if (cached) setGate({ status: 'user', user: cached });
        else {
          if (!isNetworkError(e)) remember(null);
          setGate({ status: 'anonymous' });
        }
      },
    );
  }, []);

  const onAuthed = useCallback((user: authApi.User) => {
    clearQueryCache(); // a session that expired may be followed by a different account
    forgetGuide();
    remember(user);
    setGate({ status: 'user', user });
  }, []);
  const logout = useCallback(async () => {
    await authApi.logout();
    remember(null);
    forgetExercises();
    forgetLastSets();
    forgetLastNotes();
    forgetPrograms();
    forgetLastTemplates();
    forgetTemplateStart();
    forgetGuide();
    // Caches and route state all belong to the previous account.
    location.reload();
  }, []);

  if (gate.status === 'loading') return null;
  if (gate.status === 'anonymous') return <AuthScreen onAuthed={onAuthed} />;
  return <AuthContext value={{ user: gate.user, logout }}>{children}</AuthContext>;
}

// An invite link looks like `/#/signup?invite=ABCD-EFGH-2345`.
function inviteFromHash(): string | null {
  const [route, query = ''] = location.hash.slice(1).split('?');
  return route === '/signup' ? (new URLSearchParams(query).get('invite') ?? '') : null;
}

// glisse caps an Input at 360px; here the fields fill the form, as wide as the button.
const fullWidth = { maxWidth: 'none' };

function AuthScreen({ onAuthed }: { onAuthed: (user: authApi.User) => void }) {
  const [linkInvite] = useState(inviteFromHash);
  const [mode, setMode] = useState<'login' | 'signup'>(linkInvite === null ? 'login' : 'signup');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [invite, setInvite] = useState(linkInvite ?? '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => void hideSplash(), []);
  // Signed out, the page is Mono; the device's own theme comes back once in.
  useLayoutEffect(() => {
    showTheme('mono');
    return () => showTheme(getTheme());
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    // Same rule as the server's, checked here so the message is in the UI language.
    if (mode === 'signup' && !/^[A-Za-z0-9_.-]{3,32}$/.test(username.trim())) return setError(t('auth.usernameRules'));
    setBusy(true);
    setError('');
    try {
      onAuthed(
        mode === 'login' ? await authApi.login(username, password) : await authApi.signup(username, password, invite),
      );
    } catch (err) {
      setError(isNetworkError(err) ? t('auth.offline') : (err as Error).message);
      setBusy(false);
    }
  };

  const signup = mode === 'signup';
  return (
    <div className="scroll-area h-full px-6 pt-[max(env(safe-area-inset-top),2rem)] pb-8">
      <div className="mx-auto flex min-h-full max-w-sm flex-col justify-center gap-6">
        <header className="text-center">
          <img src="/icon-192.png" alt="" className="mx-auto mb-4 h-20 w-20 rounded-2xl" />
          <h1 className="text-[28px] leading-tight font-bold tracking-tight">Trust The Process</h1>
          <p className="mt-1 text-neutral-400">{signup ? t('auth.createAccount') : t('auth.loginToContinue')}</p>
        </header>

        <form onSubmit={submit} className="flex flex-col gap-3">
          <Input
            size="lg"
            style={fullWidth}
            placeholder={t('auth.username')}
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            value={username}
            onValueChange={setUsername}
            required
          />
          <Input
            size="lg"
            style={fullWidth}
            type="password"
            placeholder={signup ? t('auth.newPassword') : t('auth.password')}
            autoComplete={signup ? 'new-password' : 'current-password'}
            value={password}
            onValueChange={setPassword}
            required
            minLength={signup ? 10 : undefined}
            maxLength={128}
          />
          {signup && (
            <Input
              size="lg"
              style={fullWidth}
              placeholder={t('auth.inviteCode')}
              autoComplete="off"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              value={invite}
              onValueChange={setInvite}
              required
            />
          )}
          {error && (
            <p role="alert" className="px-1 text-sm text-red-400">
              {error}
            </p>
          )}
          <Button type="submit" size="lg" variant="filled" disabled={busy} loading={busy}>
            {signup ? t('auth.signup') : t('auth.login')}
          </Button>
        </form>

        <button
          type="button"
          className="text-sm text-green-500"
          onClick={() => {
            setMode(signup ? 'login' : 'signup');
            setError('');
          }}
        >
          {signup ? t('auth.toLogin') : t('auth.toSignup')}
        </button>
      </div>
    </div>
  );
}
