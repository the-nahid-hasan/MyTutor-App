/**
 * Boots a local PostgreSQL instance (embedded binaries, no system install)
 * for development. Data lives in ./pgdata and persists across restarts.
 *
 *   npm run db:start
 */
import { config } from 'dotenv';
config();
import EmbeddedPostgres from 'embedded-postgres';
import { existsSync, mkdirSync } from 'fs';
import { join } from 'path';

const PORT = parseInt(process.env.PG_PORT || '5432', 10);
const USER = process.env.PG_USER || 'postgres';
const PASSWORD = process.env.PG_PASSWORD || 'postgres';
const DATABASE = process.env.PG_DATABASE || 'mytutor';
const DATA_DIR = process.env.PG_DATA_DIR || 'pgdata';

async function main() {
  mkdirSync(DATA_DIR, { recursive: true });
  const pg = new EmbeddedPostgres({
    databaseDir: DATA_DIR,
    user: USER,
    password: PASSWORD,
    port: PORT,
    persistent: true,
  });

  process.on('SIGINT', async () => {
    try {
      await pg.stop();
    } finally {
      process.exit(0);
    }
  });

  // `initialise()` runs initdb, which refuses to touch a non-empty data dir —
  // so only run it the first time. PG_VERSION is written by initdb itself, so
  // its presence is the cluster's own marker that it has already been created.
  if (!existsSync(join(DATA_DIR, 'PG_VERSION'))) {
    await pg.initialise();
  }
  await pg.start();
  try {
    await pg.createDatabase(DATABASE);
    console.log(`Created database "${DATABASE}"`);
  } catch (e: any) {
    if (!String(e?.message || e).includes('already exists')) throw e;
  }

  console.log(`✅ PostgreSQL (embedded) ready on port ${PORT}`);
  console.log(`   database: ${DATABASE}  user: ${USER}`);
  console.log(`   connection string: postgresql://${USER}:${PASSWORD}@localhost:${PORT}/${DATABASE}`);
  console.log('   Press Ctrl+C to stop.');
  // Stay alive
  setInterval(() => undefined, 1 << 30);
}

main().catch((error) => {
  console.error('Failed to start embedded postgres:', error);
  process.exit(1);
});
