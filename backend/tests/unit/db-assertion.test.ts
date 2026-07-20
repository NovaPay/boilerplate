import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DataIntegrityError,
  is,
  NotFoundError,
} from '../../src/providers/db/assertion.js';

test('is.one returns the only item', () => {
  assert.equal(is.one(['item']), 'item');
});

test('is.one throws NotFoundError for an empty result', () => {
  assert.throws(
    () => is.one([]),
    error => error instanceof NotFoundError && error.code === 'NOT_FOUND',
  );
});

test('is.one throws DataIntegrityError for multiple items', () => {
  assert.throws(() => is.one([1, 2]), DataIntegrityError);
});

test('is.maybeOne returns null for an empty result', () => {
  assert.equal(is.maybeOne([]), null);
});

test('is.maybeOne returns the only item', () => {
  assert.equal(is.maybeOne(['item']), 'item');
});

test('is.maybeOne throws DataIntegrityError for multiple items', () => {
  assert.throws(() => is.maybeOne([1, 2]), DataIntegrityError);
});

test('is.many returns a non-empty result', () => {
  const items = ['first', 'second'];

  assert.equal(is.many(items), items);
});

test('is.many throws DataIntegrityError for an empty result', () => {
  assert.throws(
    () => is.many([]),
    error => error instanceof DataIntegrityError && error.code === 'DATA_INTEGRITY_ERROR',
  );
});
