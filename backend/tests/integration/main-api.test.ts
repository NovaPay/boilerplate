import type { RouterClient } from '@orpc/server';
import type { Server } from 'node:http';
import type { AppRouter } from '../../src/apps/main-api/router.js';
import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { createORPCClient } from '@orpc/client';
import { RPCLink } from '@orpc/client/fetch';
import { tasks } from '../../src/modules/tasks/schema.js';
import { testDb } from '../mocks/db.js';

let baseUrl = '';
let client: RouterClient<AppRouter>;
let server: Server | undefined;

before(async () => {
  const mainApi = await import('../../src/apps/main-api/index.js');
  server = await mainApi.default;
  const address = server.address();
  if (!address || typeof address === 'string') {
    throw new Error('Main API did not expose a TCP address');
  }

  baseUrl = `http://127.0.0.1:${address.port}`;
  client = createORPCClient(new RPCLink({
    url: new URL('/rpc', baseUrl).toString(),
  }));
});

beforeEach(async () => {
  await testDb.delete(tasks);
});

after(async () => {
  if (!server) {
    return;
  }
  await new Promise<void>((resolve, reject) => {
    server?.close((error) => {
      if (error) {
        reject(error);
        return;
      }
      resolve();
    });
  });
});

test('GET /health reports that the API is alive', async () => {
  const response = await fetch(`${baseUrl}/health`);
  const body = await response.json() as { status: string; timestamp: string };

  assert.equal(response.status, 200);
  assert.equal(body.status, 'ok');
  assert.match(body.timestamp, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
});

test('unknown HTTP routes return 404', async () => {
  const response = await fetch(`${baseUrl}/unknown`);

  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), { error: 'Not found' });
});

test('tasks RPC routes expose CRUD operations', async () => {
  const created = await client.tasks.create({ title: 'API task' });
  const selected = await client.tasks.get({ id: created.id });
  const listed = await client.tasks.list({ limit: 10 });
  const updated = await client.tasks.update({ completed: true, id: created.id });
  const removed = await client.tasks.remove({ id: created.id });

  assert.deepEqual(selected, created);
  assert.deepEqual(listed.items, [created]);
  assert.equal(listed.nextCursor, null);
  assert.equal(updated.completed, true);
  assert.deepEqual(removed, { id: created.id });
});
