import assert from 'node:assert/strict';
import test from 'node:test';
import { ProcessingError } from '../../src/services/errors.js';

test('ProcessingError preserves structured error details', () => {
  const error = new ProcessingError({
    code: 'PROCESSING_FAILED',
    description: 'Operation could not be completed',
    hint: 'Try again',
    message: 'Processing failed',
    params: { taskId: 42 },
  });

  assert.equal(error.name, 'ProcessingError');
  assert.equal(error.message, 'Processing failed');
  assert.equal(error.code, 'PROCESSING_FAILED');
  assert.equal(error.description, 'Operation could not be completed');
  assert.equal(error.hint, 'Try again');
  assert.deepEqual(error.params, { taskId: 42 });
  assert.match(error.stack ?? '', /ProcessingError: Processing failed/);
});
