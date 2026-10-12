import { AuthenticationError, InvalidArgumentError, RateLimitError, SandboxError as E2BSandboxError } from 'e2b';

// These SDK errors are returned before a sandbox ID is allocated. Transport errors and
// request timeouts remain unknown because the server may have completed the create.
export function isDefinitiveCreateRejection(error: unknown): boolean {
  return error instanceof AuthenticationError || error instanceof InvalidArgumentError || error instanceof RateLimitError
    || error instanceof E2BSandboxError && /^(400|402|403|404|409|422):\s/.test(error.message);
}
