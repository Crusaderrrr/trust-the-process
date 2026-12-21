import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { COOKIE, newInviteCode } from '../auth.js';
import { migrate, type Sql } from '../db.js';
import { tempSchema } from '../test-db.js';

let sql: Sql;
let drop: () => Promise<void>;
let app: ReturnType<typeof createApp>;
let ann: string; // cookies of two separate accounts
let bob: string;

beforeAll(async () => {
  ({ sql, drop } = await tempSchema());
  await migrate(sql);
  app = createApp(sql, '.');
  ann = await signup('ann');
  bob = await signup('bobby');
});
afterAll(() => drop());

async function signup(username: string): Promise<string> {
  const code = newInviteCode();
  await sql`INSERT INTO invite (code) VALUES (${code})`;
  const res = await app.request('/api/auth/signup', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': `10.2.2.${username.length}` },
    body: JSON.stringify({ username, password: 'a-long-enough-password', invite: code }),
  });
  expect(res.status).toBe(201);
  return `${COOKIE}=${res.headers.get('set-cookie')?.match(new RegExp(`${COOKIE}=([^;]*)`))?.[1]}`;
}

async function call(method: string, path: string, cookie: string, body?: unknown) {
  const res = await app.request(`/api/programs${path}`, {
    method,
    headers: { 'content-type': 'application/json', cookie },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, json: (await res.json().catch(() => null)) as unknown };
}

const slots = [{ key: 'chest1', muscles: ['chest', 'triceps'], name: 'Incline', exerciseId: 12 }];
const template = { programId: 'p1', name: 'Push day', slots };
const empty = { programs: [], templates: [], activeProgram: null };

describe('programs', () => {
  it('saves a program with a template and the active choice, per account', async () => {
    expect((await call('PUT', '/p1', ann, { name: 'Mine' })).status).toBe(200);
    expect((await call('PUT', '/templates/t1', ann, template)).status).toBe(200);
    expect((await call('PUT', '/active', ann, { programId: 'p1' })).status).toBe(200);

    expect((await call('GET', '', ann)).json).toEqual({
      programs: [{ id: 'p1', name: 'Mine' }],
      templates: [{ id: 't1', ...template }],
      activeProgram: 'p1',
    });
    expect((await call('GET', '', bob)).json).toEqual(empty);
  });

  it("cannot change or delete another account's rows", async () => {
    await call('PUT', '/templates/t1', bob, { ...template, name: 'Bob' });
    await call('DELETE', '/templates/t1', bob);
    await call('DELETE', '/p1', bob);
    expect((await call('GET', '', ann)).json).toMatchObject({ programs: [{ name: 'Mine' }], templates: [{ name: 'Push day' }] });
  });

  it('rejects bad input', async () => {
    for (const body of [{ ...template, slots: [] }, { ...template, slots: [slots[0], slots[0]] }, { ...template, slots: [{ key: 'a', muscles: ['neck'] }] }, { ...template, slots: [{ key: 'a', muscles: [] }] }, { ...template, slots: [{ ...slots[0], exerciseId: -1 }] }])
      expect((await call('PUT', '/templates/t2', ann, body)).status).toBe(400);
    expect((await call('PUT', '/p2', ann, { name: '  ' })).status).toBe(400);
  });

  it('deleting a built-in id keeps its overrides; deleting a program takes its templates and the choice', async () => {
    await call('PUT', '/templates/upper', ann, { programId: 'ul', name: '', slots });
    await call('DELETE', '/ul', ann);
    expect((await call('GET', '', ann)).json).toMatchObject({ templates: [{ id: 't1' }, { id: 'upper' }] });

    await call('DELETE', '/p1', ann);
    await call('DELETE', '/templates/upper', ann);
    expect((await call('GET', '', ann)).json).toEqual(empty);
  });
});
