import path from 'node:path';
import { serve } from '@hono/node-server';
import { createApp } from './app.js';
import { connect, migrate } from './db.js';
import { createPush } from './push.js';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error('DATABASE_URL is required');

const sql = connect(databaseUrl);
const applied = await migrate(sql);
if (applied.length) console.log(`migrations applied: ${applied.join(', ')}`);

const push = createPush(sql);
await push.rehydrate();
// The monthly report: checked often, sent once (see sendReports).
const reports = () => void push.sendReports().catch((e: unknown) => console.error('monthly report push failed', e));
reports();
setInterval(reports, 15 * 60_000).unref();

const port = Number(process.env.PORT ?? 3000);
const staticDir = path.resolve(process.env.STATIC_DIR ?? 'dist');
const server = serve({ fetch: createApp(sql, staticDir, push).fetch, port, hostname: process.env.HOST ?? '0.0.0.0' });
console.log(`listening on :${port}, serving ${staticDir}`);

// Docker sends SIGTERM on stop/restart; let in-flight requests and queries finish.
for (const signal of ['SIGTERM', 'SIGINT'] as const) {
  process.on(signal, () => {
    server.close(() => void sql.end().then(() => process.exit(0)));
  });
}
