import { existsSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { config as loadEnvironment } from 'dotenv';
import { z } from 'zod';

const environmentName = process.env.NODE_ENV ?? 'development';
const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const environmentFiles = [
  `${currentDirectory}/../.env.${environmentName}`,
  `${currentDirectory}/../.env`,
].filter(existsSync);
const environmentResult = loadEnvironment({ path: environmentFiles });
if (environmentResult.error) {
  throw environmentResult.error;
}
process.env.NODE_ENV = environmentName;

const environmentSchema = z.object({
  DATABASE_AUTH_TOKEN: z.preprocess(
    value => (value === '' ? undefined : value),
    z.string().optional(),
  ),
  DATABASE_BUSY_TIMEOUT_MS: z.coerce.number().int().positive().default(5_000),
  DATABASE_URL: z.string().min(1).default('file:./data/app.db'),
  HOST: z.string().min(1).default('0.0.0.0'),
  LOG_LEVEL: z.string().min(1).default('debug'),
  NODE_ENV: z.enum(['development', 'production', 'testing']).default('development'),
  PORT: z.coerce.number().int().min(0).max(65_535).default(3_000),
});

const environment = environmentSchema.parse(process.env);

const config = {
  databaseAuthToken: environment.DATABASE_AUTH_TOKEN,
  databaseBusyTimeoutMs: environment.DATABASE_BUSY_TIMEOUT_MS,
  databaseUrl: environment.DATABASE_URL,
  environment: environment.NODE_ENV,
  host: environment.HOST,
  logLevel: environment.LOG_LEVEL,
  port: environment.PORT,
} as const;

export default config;
