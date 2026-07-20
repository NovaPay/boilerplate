import { dirname, resolve } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { migrate } from 'drizzle-orm/libsql/migrator';
import { db, initializeDatabase } from '../src/providers/db/connection.js';
import logger from '../src/providers/logger.js';

async function runMigration(): Promise<void> {
  const currentDirectory = dirname(fileURLToPath(import.meta.url));
  const migrationsFolder = resolve(currentDirectory, '../migrations');

  await initializeDatabase();
  await migrate(db, {
    migrationsFolder,
    migrationsTable: '__drizzle_migrations',
  });
  logger.info('Migration completed');
}

runMigration()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    logger.error('Migration failed', {
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    });
    process.exit(1);
  });
