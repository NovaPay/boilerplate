import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { eq } from 'drizzle-orm';
import {
  createTask,
  getTask,
  listTasks,
  removeTask,
  updateTask,
} from '../../src/modules/tasks/index.js';
import { tasks } from '../../src/modules/tasks/schema.js';
import { NotFoundError } from '../../src/providers/db/assertion.js';
import { testDb } from '../mocks/db.js';

beforeEach(async () => {
  await testDb.delete(tasks);
});

test('task use cases persist CRUD changes in the database', async () => {
  const created = await createTask({ title: 'Test task' });
  const selected = await getTask({ id: created.id });
  const updated = await updateTask({ completed: true, id: created.id });
  const stored = await testDb.select().from(tasks).where(eq(tasks.id, created.id)).limit(1);
  const removed = await removeTask({ id: created.id });

  assert.deepEqual(selected, created);
  assert.equal(updated.completed, true);
  assert.equal(stored[0]?.completed, true);
  assert.match(updated.updatedAt, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
  assert.deepEqual(removed, { id: created.id });
  await assert.rejects(() => getTask({ id: created.id }), NotFoundError);
});

test('list tasks paginates persisted rows', async () => {
  const first = await createTask({ title: 'First' });
  const second = await createTask({ title: 'Second' });
  const third = await createTask({ title: 'Third' });

  const firstPage = await listTasks({ limit: 2 });
  const secondPage = await listTasks({ cursor: firstPage.nextCursor ?? undefined, limit: 2 });

  assert.deepEqual(firstPage.items.map(task => task.id), [first.id, second.id]);
  assert.equal(firstPage.nextCursor, second.id);
  assert.deepEqual(secondPage.items.map(task => task.id), [third.id]);
  assert.equal(secondPage.nextCursor, null);
});
