export interface ProcessingErrorOptions {
  code: string;
  description?: string;
  hint?: string;
  message: string;
  params?: Readonly<Record<string, unknown>>;
}

export class ProcessingError extends Error {
  public readonly code: string;
  public readonly description?: string;
  public readonly hint?: string;
  public readonly params?: Readonly<Record<string, unknown>>;

  public constructor(options: ProcessingErrorOptions) {
    super(options.message);
    this.name = this.constructor.name;
    this.code = options.code;
    this.description = options.description;
    this.hint = options.hint;
    this.params = options.params;
    Error.captureStackTrace(this, this.constructor);
  }
}
