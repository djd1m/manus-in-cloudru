# byok-fm: requirements

- AC-101: Authenticated users save, replace and delete only their own FM settings; reads return only {configured, model, updatedAt}, never a key suffix or plaintext.
- AC-102: Keys use authenticated encryption with fresh nonce, server key and user binding; tampering/wrong key fails closed.
- AC-103: Missing FM key blocks task launch; the launching user’s settings determine credentials; model-only edits preserve key.
- AC-104: No payment/tier prerequisite; no global Anthropic key fallback; secret values never enter API responses, task events or logs.

Out of scope: deploying Cloud.ru infrastructure, payments, multi-provider agent engines, production-readiness claims.
