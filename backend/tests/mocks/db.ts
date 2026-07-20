import path from 'node:path';
import process from 'node:process';
import { after, before } from 'node:test';
import { fileURLToPath } from 'node:url';
import { migrate } from 'drizzle-orm/libsql/migrator';
import { closeDatabase, db, initializeDatabase } from '../../src/providers/db/connection.js';

assertTestingEnvironment();
const migrationsFolder = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../migrations',
);

export const testDb = db;

before(async () => {
  await initializeDatabase();
  await migrate(testDb, {
    migrationsFolder,
    migrationsTable: '__drizzle_migrations',
  });
});

after(async () => {
  await closeDatabase();
});

function assertTestingEnvironment(): void {
  if (process.env.NODE_ENV !== 'testing') {
    throw new Error('The test database requires NODE_ENV=testing');
  }
  if (process.env.DATABASE_URL !== ':memory:') {
    throw new Error('The test database requires DATABASE_URL=:memory:');
  }
}
