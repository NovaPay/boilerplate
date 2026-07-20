import type { ErrorRequestHandler, Express, RequestHandler } from 'express';
import type { Server } from 'node:http';
import { randomUUID } from 'node:crypto';
import process from 'node:process';
import express from 'express';
import config from '../../config.js';
import { checkConnections, closeDatabase } from '../../providers/db/index.js';
import logger, { loggerContext } from '../../providers/logger.js';
import { createRpcHandler } from '../../services/orpc/index.js';
import { appRouter } from './router.js';

export interface CreateAppOptions {
  rpcPrefix?: `/${string}`;
}

export function createApp(options: CreateAppOptions = {}): Express {
  const app = express();
  const rpcPrefix = options.rpcPrefix ?? '/rpc';
  const rpcHandler = createRpcHandler(appRouter);

  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));
  app.use((request, response, next): void => {
    const requestId = request.get('x-request-id') ?? randomUUID();
    response.setHeader('x-request-id', requestId);
    loggerContext.run({ requestId }, next);
  });

  app.get('/health', (_request, response): void => {
    response.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  const handleRpc: RequestHandler = async (request, response, next): Promise<void> => {
    try {
      const { matched } = await rpcHandler.handle(request, response, {
        context: {},
        prefix: rpcPrefix,
      });
      if (!matched) {
        next();
      }
    }
    catch (error: unknown) {
      next(error);
    }
  };
  app.use(`${rpcPrefix}{/*path}`, handleRpc);

  app.use((_request, response): void => {
    response.status(404).json({ error: 'Not found' });
  });

  const handleError: ErrorRequestHandler = (error, _request, response, _next): void => {
    logger.error('express error', {
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    });
    if (!response.headersSent) {
      response.status(500).json({ error: 'Internal server error' });
    }
  };
  app.use(handleError);

  return app;
}

export async function startServer(): Promise<Server> {
  await checkConnections();
  const app = createApp();

  return new Promise<Server>((resolve, reject) => {
    const server = app.listen(config.port, config.host, () => {
      logger.info('backend started', { host: config.host, port: config.port });
      resolve(server);
    });
    server.once('error', reject);

    const shutdown = (): void => {
      logger.info('backend shutting down');
      server.close(() => {
        void closeDatabase().finally(() => process.exit(0));
      });
    };
    process.once('SIGINT', shutdown);
    process.once('SIGTERM', shutdown);
  });
}

const server = startServer().catch((error: unknown) => {
  logger.error('backend failed to start', {
    error: error instanceof Error ? error.message : String(error),
    stack: error instanceof Error ? error.stack : undefined,
  });
  process.exit(1);
});

export default server;
