/** Velora answered, but not with what was asked for. */
export class RefusedRequest extends Error {
  readonly status: number;

  constructor(path: string, status: number) {
    super(`${path} answered ${String(status)}`);
    this.status = status;
  }
}
