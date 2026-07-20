import { ProcessingError } from '../../services/errors.js';

export class NotFoundError extends ProcessingError {
  public constructor(params?: Readonly<Record<string, unknown>>) {
    super({
      code: 'NOT_FOUND',
      message: 'The requested database row was not found',
      params,
    });
  }
}

export class DataIntegrityError extends ProcessingError {
  public constructor(params?: Readonly<Record<string, unknown>>) {
    super({
      code: 'DATA_INTEGRITY_ERROR',
      message: 'The database returned an unexpected number of rows',
      params,
    });
  }
}

export const is = {
  many<TItem>(result: readonly TItem[]): readonly TItem[] {
    if (result.length === 0) {
      throw new DataIntegrityError();
    }
    return result;
  },
  maybeOne<TItem>(result: readonly TItem[]): TItem | null {
    if (result.length > 1) {
      throw new DataIntegrityError();
    }
    return result[0] ?? null;
  },
  one<TItem>(result: readonly TItem[]): TItem {
    if (result.length > 1) {
      throw new DataIntegrityError();
    }
    const item = result[0];
    if (item === undefined) {
      throw new NotFoundError();
    }
    return item;
  },
};
