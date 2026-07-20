import type { Logger } from 'drizzle-orm';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import config from '../../config.js';
import logger from '../logger.js';
import { schema } from './schema-registry.js';

class DbLogger implements Logger {
  public logQuery(query: string, params: unknown[]): void {
    logger.debug('db query', { params, query: query.replace(/\s{2,}/g, ' ').trim() });
  }
}

function ensureLocalDatabaseDirectory(databaseUrl: string): void {
  if (!databaseUrl.startsWith('file:')) {
    return;
  }

  const filePath = decodeURIComponent(databaseUrl.slice('file:'.length).split('?')[0] ?? '');
  if (filePath === '' || filePath === ':memory:') {
    return;
  }

  mkdirSync(dirname(filePath), { recursive: true });
}

ensureLocalDatabaseDirectory(config.databaseUrl);

const libsqlClient = createClient({
  ...(config.databaseAuthToken ? { authToken: config.databaseAuthToken } : {}),
  url: config.databaseUrl,
});

const database = drizzle({
  client: libsqlClient,
  logger: config.environment === 'production' ? false : new DbLogger(),
  schema,
});

export const db = database;

let initializationPromise: Promise<void> | undefined;

async function configureConnection(): Promise<void> {
  await libsqlClient.execute('PRAGMA foreign_keys = ON');
  await libsqlClient.execute(`PRAGMA busy_timeout = ${config.databaseBusyTimeoutMs}`);

  if (config.databaseUrl.startsWith('file:') && !config.databaseUrl.includes(':memory:')) {
    await libsqlClient.execute('PRAGMA journal_mode = WAL');
  }
}

export function initializeDatabase(): Promise<void> {
  initializationPromise ??= configureConnection().catch((error: unknown) => {
    initializationPromise = undefined;
    throw error;
  });
  return initializationPromise;
}

export async function checkConnections(): Promise<void> {
  await initializeDatabase();
  await libsqlClient.execute('SELECT 1');
}

export async function closeDatabase(): Promise<void> {
  libsqlClient.close();
}
