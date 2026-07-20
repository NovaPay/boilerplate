import { defineConfig } from 'drizzle-kit';
import config from './src/config.js';
import 'dotenv/config';

export default defineConfig({
  dbCredentials: {
    authToken: config.databaseAuthToken,
    url: config.databaseUrl,
  },
  dialect: 'turso',
  migrations: {
    table: '__drizzle_migrations',
  },
  out: './migrations',
  schema: './src/modules/**/schema.ts',
});
