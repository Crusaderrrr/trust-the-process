import { z } from 'zod';
import type { Sql } from '../db.js';
import { parseBody, privateRouter, TEMPLATE_STARTS, userId } from './util.js';

export function settingsRoutes(sql: Sql) {
  const app = privateRouter(sql);

  app.get('/', async (c) => {
    const rows = await sql<{ default_rest_seconds: number; max_workout_minutes: number; template_start: string; monthly_report: boolean }[]>`
      SELECT default_rest_seconds, max_workout_minutes, template_start, monthly_report FROM user_settings WHERE user_id = ${userId(c)}`;
    return c.json({
      defaultRestSeconds: rows[0]?.default_rest_seconds ?? 120,
      maxWorkoutMinutes: rows[0]?.max_workout_minutes ?? 240,
      templateStart: rows[0]?.template_start ?? 'sections',
      monthlyReport: rows[0]?.monthly_report ?? true,
    });
  });

  /** How long a workout is expected to last at most (the live workout asks once it is past). */
  app.put('/max-workout', async (c) => {
    const { data, error } = await parseBody(c, z.object({ minutes: z.number().int().min(15).max(24 * 60) }));
    if (error) return error;
    await sql`
      INSERT INTO user_settings (user_id, max_workout_minutes) VALUES (${userId(c)}, ${data.minutes})
      ON CONFLICT (user_id) DO UPDATE SET max_workout_minutes = excluded.max_workout_minutes`;
    return c.json({ ok: true });
  });

  /** What a workout started from a template begins with. */
  app.put('/template-start', async (c) => {
    const { data, error } = await parseBody(c, z.object({ mode: z.enum(TEMPLATE_STARTS) }));
    if (error) return error;
    await sql`
      INSERT INTO user_settings (user_id, template_start) VALUES (${userId(c)}, ${data.mode})
      ON CONFLICT (user_id) DO UPDATE SET template_start = excluded.template_start`;
    return c.json({ ok: true });
  });

  /** Whether this account is told on the 1st that last month's report is ready. */
  app.put('/monthly-report', async (c) => {
    const { data, error } = await parseBody(c, z.object({ enabled: z.boolean() }));
    if (error) return error;
    await sql`
      INSERT INTO user_settings (user_id, monthly_report) VALUES (${userId(c)}, ${data.enabled})
      ON CONFLICT (user_id) DO UPDATE SET monthly_report = excluded.monthly_report`;
    return c.json({ ok: true });
  });

  /** Saves the default and applies it to every exercise whose rest wasn't set in a workout. */
  app.put('/', async (c) => {
    const { data, error } = await parseBody(c, z.object({ defaultRestSeconds: z.number().int().min(0).max(3600) }));
    if (error) return error;
    const uid = userId(c);
    await sql.begin(async (tx) => {
      await tx`
        INSERT INTO user_settings (user_id, default_rest_seconds) VALUES (${uid}, ${data.defaultRestSeconds})
        ON CONFLICT (user_id) DO UPDATE SET default_rest_seconds = excluded.default_rest_seconds`;
      await tx`UPDATE exercise SET rest_seconds = ${data.defaultRestSeconds} WHERE user_id = ${uid} AND NOT rest_custom`;
    });
    return c.json({ ok: true });
  });

  /** Colour per template id (only the ones the user changed; the client has defaults). */
  app.get('/template-colors', async (c) => {
    const rows = await sql<{ template_colors: Record<string, string> }[]>`
      SELECT template_colors FROM user_settings WHERE user_id = ${userId(c)}`;
    return c.json(rows[0]?.template_colors ?? {});
  });

  app.put('/template-colors/:id', async (c) => {
    const id = z.string().min(1).max(50).safeParse(c.req.param('id'));
    const { data, error } = await parseBody(c, z.object({ color: z.string().regex(/^#[0-9a-f]{6}$/) }));
    if (error) return error;
    if (!id.success) return c.json({ error: 'invalid_input', message: 'Invalid template.' }, 400);
    await sql`
      INSERT INTO user_settings (user_id, template_colors) VALUES (${userId(c)}, ${sql.json({ [id.data]: data.color })})
      ON CONFLICT (user_id) DO UPDATE SET template_colors = user_settings.template_colors || excluded.template_colors`;
    return c.json({ ok: true });
  });

  /** What the account has seen of the guide: welcome, hints, announced features. */
  app.get('/guide', async (c) => {
    const rows = await sql<{ guide_seen: string[] }[]>`SELECT guide_seen FROM user_settings WHERE user_id = ${userId(c)}`;
    return c.json({ seen: rows[0]?.guide_seen ?? [] });
  });

  app.put('/guide', async (c) => {
    const key = z.string().max(40).regex(/^[a-z]+(:[a-z]+)?$/);
    const { data, error } = await parseBody(c, z.object({ add: z.array(key).max(100) }));
    if (error) return error;
    // the slice bounds what made-up keys could grow the row to
    await sql`
      INSERT INTO user_settings (user_id, guide_seen) VALUES (${userId(c)}, ${data.add})
      ON CONFLICT (user_id) DO UPDATE
      SET guide_seen = (ARRAY(SELECT DISTINCT unnest(user_settings.guide_seen || excluded.guide_seen)))[1:200]`;
    return c.json({ ok: true });
  });

  app.get('/avatar', async (c) => {
    const rows = await sql<{ avatar: string | null }[]>`SELECT avatar FROM user_settings WHERE user_id = ${userId(c)}`;
    return c.json({ avatar: rows[0]?.avatar ?? null });
  });

  app.put('/avatar', async (c) => {
    // the client sends a ~40 KB JPEG; the cap leaves plenty of room
    const { data, error } = await parseBody(c, z.object({ avatar: z.string().startsWith('data:image/jpeg;base64,').max(300_000) }));
    if (error) return error;
    await sql`
      INSERT INTO user_settings (user_id, avatar) VALUES (${userId(c)}, ${data.avatar})
      ON CONFLICT (user_id) DO UPDATE SET avatar = excluded.avatar`;
    return c.json({ ok: true });
  });

  return app;
}
