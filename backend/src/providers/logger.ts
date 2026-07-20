import { AsyncLocalStorage } from 'node:async_hooks';
import { createLogger, format, transports } from 'winston';
import config from '../config.js';

export interface LoggerContext {
  requestId?: string;
}

const PRIVATE_KEYS = new Set(['authorization', 'cookie', 'password', 'previousPassword', 'token']);

export const loggerContext = new AsyncLocalStorage<LoggerContext>();

function redact(value: unknown, key?: string): unknown {
  if (key && PRIVATE_KEYS.has(key)) {
    return '<REDACTED>';
  }
  if (Array.isArray(value)) {
    return value.map(item => redact(item));
  }
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([entryKey, entryValue]) => [
        entryKey,
        redact(entryValue, entryKey),
      ]),
    );
  }
  if (typeof value === 'string' && value.length > 4_096) {
    return `${value.slice(0, 4_096)}…`;
  }
  return value;
}

const addMetadata = format((info) => {
  info.environment = config.environment;
  info.requestId ??= loggerContext.getStore()?.requestId;
  info.service = '@boilerplate/backend';
  info.timestamp = new Date().toISOString();
  for (const [key, value] of Object.entries(info)) {
    info[key] = redact(value, key);
  }
  return info;
});

const logger = createLogger({
  exitOnError: false,
  format: format.combine(
    addMetadata(),
    config.environment === 'development'
      ? format.combine(format.colorize(), format.simple())
      : format.json(),
  ),
  level: config.logLevel,
  transports: [new transports.Console()],
});

export default logger;
