import type { SandboxErrorCode } from '@manusru/shared';

export class SandboxError extends Error {
  constructor(
    message: string,
    public readonly code: SandboxErrorCode,
    public readonly taskId?: string,
  ) {
    super(message);
    this.name = 'SandboxError';
  }
}
