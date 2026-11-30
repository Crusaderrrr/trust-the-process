import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { migrate, type Sql } from './db.js';
import { tempSchema } from './test-db.js';
import { translateCatalog, type Translate } from './translate.js';

let sql: Sql;
let drop: () => Promise<void>;
const fake: Translate = async (texts) => texts.map((t) => `ru:${t}`);
const data = { name: 'Row', description: 'About.', instructions: ['Pull.', 'Return.'], tips: ['Brace.'] };

beforeAll(async () => {
  ({ sql, drop } = await tempSchema());
  await migrate(sql);
  await sql`INSERT INTO catalog_exercise (id, data) VALUES ('row', ${sql.json(data)})`;
});
afterAll(() => drop());

describe('translateCatalog', () => {
  it('stores each field, and translates again only when the English changes', async () => {
    expect(await translateCatalog(sql, fake)).toBe(1);
    const [row] = await sql`SELECT data FROM catalog_translation WHERE catalog_id = 'row' AND lang = 'ru'`;
    expect(row!.data).toEqual({
      name: 'ru:Row',
      description: 'ru:About.',
      instructions: ['ru:Pull.', 'ru:Return.'],
      tips: ['ru:Brace.'],
    });
    expect(await translateCatalog(sql, fake)).toBe(0);
    await sql`UPDATE catalog_exercise SET data = ${sql.json({ ...data, description: 'New.' })}`;
    expect(await translateCatalog(sql, fake)).toBe(1);
  });
});
