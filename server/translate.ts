// Translates the exercise library once, with the DeepL API Free (500,000 characters a month). Saved entry
// by entry, so a run that stops (limit, network) continues where it left off. The server never calls DeepL.
import { createHash } from 'node:crypto';
import type { CatalogData } from './catalog.js';
import type { Sql } from './db.js';
import { SKIPPED_CATALOG_IDS } from './seed.js';

export type CatalogText = Pick<CatalogData, 'name' | 'description' | 'instructions' | 'tips'>;
export type Translate = (texts: string[]) => Promise<string[]>;

export function deepl(key: string): Translate {
  return async (texts) => {
    for (let attempt = 1; ; attempt++) {
      const res = await fetch('https://api-free.deepl.com/v2/translate', {
        method: 'POST',
        headers: { authorization: `DeepL-Auth-Key ${key}`, 'content-type': 'application/json' },
        // `context` steers the wording ("fly", "row", "press") and is not counted against the limit.
        body: JSON.stringify({
          text: texts,
          source_lang: 'EN',
          target_lang: 'RU',
          context: 'Strength training in a gym: the name, description and instructions of a weightlifting exercise.',
        }),
      });
      if (res.ok) return ((await res.json()) as { translations: { text: string }[] }).translations.map((t) => t.text);
      if (res.status === 456) throw new Error('DeepL monthly limit reached. Run the command again after it resets.');
      if ((res.status !== 429 && res.status < 500) || attempt === 5) throw new Error(`DeepL error ${res.status}`);
      await new Promise((r) => setTimeout(r, attempt * 2000));
    }
  };
}

/** Translates every entry that has no translation yet or whose English text changed. */
export async function translateCatalog(
  sql: Sql,
  translate: Translate,
  lang = 'ru',
  onProgress: (done: number, total: number) => void = () => {},
): Promise<number> {
  const entries = await sql<{ id: string; data: CatalogData; source_hash: string | null }[]>`
    SELECT c.id, c.data, t.source_hash FROM catalog_exercise c
    LEFT JOIN catalog_translation t ON t.catalog_id = c.id AND t.lang = ${lang}
    ORDER BY c.id`;
  const todo = entries
    .filter((e) => !SKIPPED_CATALOG_IDS.has(e.id))
    .map((e) => {
      const { name, description, instructions, tips } = e.data;
      const texts = [name, description, ...instructions, ...tips];
      return { ...e, texts, hash: createHash('sha256').update(JSON.stringify(texts)).digest('hex') };
    })
    .filter((e) => e.hash !== e.source_hash);

  for (const [i, e] of todo.entries()) {
    const [name, description, ...rest] = await translate(e.texts);
    const steps = e.data.instructions.length;
    const data: CatalogText = {
      name: name!,
      description: description!,
      instructions: rest.slice(0, steps),
      tips: rest.slice(steps),
    };
    await sql`
      INSERT INTO catalog_translation (catalog_id, lang, source_hash, data)
      VALUES (${e.id}, ${lang}, ${e.hash}, ${sql.json(data)})
      ON CONFLICT (catalog_id, lang) DO UPDATE SET source_hash = excluded.source_hash, data = excluded.data`;
    onProgress(i + 1, todo.length);
  }
  return todo.length;
}
