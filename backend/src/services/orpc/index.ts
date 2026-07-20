import type { Context } from '@orpc/server';
import { setTimeout as delay } from 'node:timers/promises';
import { onError, ORPCError, ValidationError as ORPCValidationError, os } from '@orpc/server';
import { RPCHandler } from '@orpc/server/node';
import { DrizzleQueryError } from 'drizzle-orm';
import logger from '../../providers/logger.js';
import { ProcessingError } from '../errors.js';

const ROUTE_DELAY_MS = 1_000;

export const procedure = os.use(async ({ next }) => {
  await delay(ROUTE_DELAY_MS);
  return next();
});

export function createRpcHandler<TContext extends Context>(
  router: ConstructorParameters<typeof RPCHandler<TContext>>[0],
): RPCHandler<TContext> {
  return new RPCHandler<TContext>(router, {
    interceptors: [
      onError((error: unknown) => {
        logger.error('oRPC error', {
          error: error instanceof Error ? error.message : String(error),
          stack: error instanceof Error ? error.stack : undefined,
        });

        if (error instanceof ORPCError) {
          if ('cause' in error && error.cause instanceof ORPCValidationError) {
            throw new ORPCError('BAD_REQUEST', {
              data: { issues: validationIssuesToRecord(error.cause) },
              message: 'Validation failed',
            });
          }
          throw error;
        }
        if (error instanceof ProcessingError) {
          const data = {
            code: error.code,
            description: error.description,
            hint: error.hint,
            params: error.params,
          };

          if (error.code === 'NOT_FOUND') {
            throw new ORPCError('NOT_FOUND', {
              data,
              message: error.message,
              status: 404,
            });
          }

          throw new ORPCError('INTERNAL_SERVER_ERROR', {
            data,
            message: error.message,
            status: 500,
          });
        }
        if (error instanceof DrizzleQueryError) {
          throw new ORPCError('INTERNAL_SERVER_ERROR', {
            message: 'The database operation failed',
          });
        }
        throw new ORPCError('INTERNAL_SERVER_ERROR', {
          message: 'An unexpected error occurred',
        });
      }),
    ],
  });
}

function validationIssuesToRecord(error: ORPCValidationError): Record<string, string> {
  const issues: Record<string, string> = {};
  for (const issue of error.issues) {
    issues[issue.path?.join('.') ?? ''] = issue.message;
  }
  return issues;
}
