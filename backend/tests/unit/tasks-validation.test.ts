import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createTaskInputSchema,
  listTasksInputSchema,
  taskIdSchema,
  updateTaskInputSchema,
} from '../../src/modules/tasks/validation.js';

test('create task validation trims the title', () => {
  assert.deepEqual(createTaskInputSchema.parse({ title: '  Read the docs  ' }), {
    title: 'Read the docs',
  });
});

test('create task validation accepts title length boundaries', () => {
  assert.equal(createTaskInputSchema.safeParse({ title: 'a' }).success, true);
  assert.equal(createTaskInputSchema.safeParse({ title: 'a'.repeat(255) }).success, true);
});

test('create task validation rejects invalid titles', () => {
  for (const title of ['', '   ', 'a'.repeat(256), 42]) {
    assert.equal(createTaskInputSchema.safeParse({ title }).success, false);
  }
});

test('task id validation accepts only positive integers', () => {
  assert.equal(taskIdSchema.safeParse({ id: 1 }).success, true);

  for (const id of [0, -1, 1.5, '1']) {
    assert.equal(taskIdSchema.safeParse({ id }).success, false);
  }
});

test('update task validation accepts each supported change', () => {
  assert.equal(updateTaskInputSchema.safeParse({ id: 1, title: 'Renamed' }).success, true);
  assert.equal(updateTaskInputSchema.safeParse({ completed: true, id: 1 }).success, true);
  assert.equal(updateTaskInputSchema.safeParse({ completed: false, id: 1 }).success, true);
  assert.equal(updateTaskInputSchema.safeParse({ completed: true, id: 1, title: 'Done' }).success, true);
});

test('update task validation rejects missing or invalid changes', () => {
  assert.equal(updateTaskInputSchema.safeParse({ id: 1 }).success, false);
  assert.equal(updateTaskInputSchema.safeParse({ id: 1, title: '   ' }).success, false);
  assert.equal(updateTaskInputSchema.safeParse({ completed: true, id: 0 }).success, false);
});

test('list task validation applies default pagination', () => {
  assert.deepEqual(listTasksInputSchema.parse(undefined), { limit: 20 });
  assert.deepEqual(listTasksInputSchema.parse({}), { limit: 20 });
});

test('list task validation accepts pagination boundaries', () => {
  assert.equal(listTasksInputSchema.safeParse({ cursor: 0, limit: 1 }).success, true);
  assert.equal(listTasksInputSchema.safeParse({ limit: 100 }).success, true);
});

test('list task validation rejects invalid pagination', () => {
  for (const input of [
    { limit: 0 },
    { limit: 101 },
    { limit: 1.5 },
    { cursor: -1 },
    { cursor: 1.5 },
  ]) {
    assert.equal(listTasksInputSchema.safeParse(input).success, false);
  }
});
