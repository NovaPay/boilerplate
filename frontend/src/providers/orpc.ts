import type { AppRouter } from '@boilerplate/backend/router';
import type { RouterClient } from '@orpc/server';
import { createORPCClient } from '@orpc/client';
import { RPCLink } from '@orpc/client/fetch';

const apiBaseUrl = typeof window === 'undefined'
  ? 'http://127.0.0.1:3000'
  : window.location.origin;

const link = new RPCLink({
  url: new URL('/rpc', apiBaseUrl).toString(),
});

export const client: RouterClient<AppRouter> = createORPCClient(link);
