import { z } from 'zod';
import type { Sql } from '../db.js';
import { MUSCLE_GROUPS, parseBody, privateRouter, userId } from './util.js';

const ID = z.string().regex(/^[A-Za-z0-9._-]{1,50}$/);
const name = z.string().trim().max(60);
const slots = z
  .array(
    z.object({
      key: ID,
      muscles: z.array(z.enum(MUSCLE_GROUPS)).min(1).max(MUSCLE_GROUPS.length),
      name: z.string().trim().min(1).max(40).optional(),
      // Predefined exercise. Not checked: the client ignores an id that is not (or no longer) in the user's library.
      exerciseId: z.number().int().positive().optional(),
    }),
  )
  .min(1)
  .max(30)
  .refine((s) => new Set(s.map((x) => x.key)).size === s.length, 'Section keys must be unique.');

type Slot = z.infer<typeof slots>[number];

/** The user's own programs and templates; the built-in ones live in the client. */
export function programRoutes(sql: Sql) {
  const app = privateRouter(sql);

  app.get('/', async (c) => {
    const uid = userId(c);
    const [programs, templates, settings] = await Promise.all([
      sql<{ id: string; name: string }[]>`SELECT id, name FROM program WHERE user_id = ${uid} ORDER BY created_at, id`,
      sql<{ id: string; program_id: string; name: string; slots: Slot[] }[]>`
        SELECT id, program_id, name, slots FROM workout_template WHERE user_id = ${uid} ORDER BY created_at, id`,
      sql<{ active_program: string | null }[]>`SELECT active_program FROM user_settings WHERE user_id = ${uid}`,
    ]);
    return c.json({
      programs,
      templates: templates.map((t) => ({ id: t.id, programId: t.program_id, name: t.name, slots: t.slots })),
      activeProgram: settings[0]?.active_program ?? null,
    });
  });

  // Registered before `/:id`, which would otherwise take "active" as a program id.
  app.put('/active', async (c) => {
    const { data, error } = await parseBody(c, z.object({ programId: ID }));
    if (error) return error;
    await sql`
      INSERT INTO user_settings (user_id, active_program) VALUES (${userId(c)}, ${data.programId})
      ON CONFLICT (user_id) DO UPDATE SET active_program = excluded.active_program`;
    return c.json({ ok: true });
  });

  app.put('/templates/:id', async (c) => {
    const id = ID.safeParse(c.req.param('id'));
    const { data, error } = await parseBody(c, z.object({ programId: ID, name, slots }));
    if (error) return error;
    if (!id.success) return c.json({ error: 'invalid_input', message: 'Invalid template.' }, 400);
    await sql`
      INSERT INTO workout_template (user_id, id, program_id, name, slots)
      VALUES (${userId(c)}, ${id.data}, ${data.programId}, ${data.name}, ${sql.json(data.slots)})
      ON CONFLICT (user_id, id) DO UPDATE SET
        program_id = excluded.program_id, name = excluded.name, slots = excluded.slots`;
    return c.json({ ok: true });
  });

  /** Deletes a user template; for an override of a built-in this restores the default. */
  app.delete('/templates/:id', async (c) => {
    await sql`DELETE FROM workout_template WHERE user_id = ${userId(c)} AND id = ${c.req.param('id')}`;
    return c.json({ ok: true });
  });

  app.put('/:id', async (c) => {
    const id = ID.safeParse(c.req.param('id'));
    const { data, error } = await parseBody(c, z.object({ name: name.min(1) }));
    if (error) return error;
    if (!id.success) return c.json({ error: 'invalid_input', message: 'Invalid program.' }, 400);
    await sql`
      INSERT INTO program (user_id, id, name) VALUES (${userId(c)}, ${id.data}, ${data.name})
      ON CONFLICT (user_id, id) DO UPDATE SET name = excluded.name`;
    return c.json({ ok: true });
  });

  app.delete('/:id', async (c) => {
    const uid = userId(c);
    const id = c.req.param('id');
    await sql.begin(async (tx) => {
      const gone = await tx`DELETE FROM program WHERE user_id = ${uid} AND id = ${id} RETURNING id`;
      // Only a user program takes its templates along: a built-in id must not wipe the overrides.
      if (!gone.length) return;
      await tx`DELETE FROM workout_template WHERE user_id = ${uid} AND program_id = ${id}`;
      await tx`UPDATE user_settings SET active_program = NULL WHERE user_id = ${uid} AND active_program = ${id}`;
    });
    return c.json({ ok: true });
  });

  return app;
}
