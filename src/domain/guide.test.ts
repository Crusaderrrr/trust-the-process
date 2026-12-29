import { describe, expect, it } from 'vitest';
import { GUIDE, hintKey, introKeys, pendingNews, WELCOME } from './guide';

describe('guide', () => {
  it('has each feature once, under a key the server accepts', () => {
    const ids = GUIDE.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const key of [...introKeys(), ...ids.map(hintKey)]) expect(key).toMatch(/^[a-z]+(:[a-z]+)?$/);
  });

  it('tells a new account nothing is new once it has been welcomed', () => {
    expect(introKeys()).toContain(WELCOME);
    expect(pendingNews(new Set(introKeys()))).toEqual([]);
  });

  it('announces only the features added since', () => {
    const seen = new Set(introKeys().filter((k) => k !== 'new:ai'));
    expect(pendingNews(seen).map((e) => e.id)).toEqual(['ai']);
  });

  it('announces nothing before the welcome', () => {
    expect(pendingNews(new Set())).toEqual([]);
  });

  it('marks in migration 022 every feature that existed when the guide arrived', async () => {
    const { readFileSync } = await import('node:fs');
    const sql = readFileSync('server/migrations/022_guide.sql', 'utf8');
    for (const [, key] of sql.matchAll(/'(new:[a-z]+)'/g)) expect(introKeys()).toContain(key);
    expect(sql).toContain(`'${WELCOME}'`);
  });
});
