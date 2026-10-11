# ADDED Requirements

## Requirement: AC-101 — Account-scoped settings
The API SHALL allow an authenticated user to manage only their own FM settings and return only {configured, model, updatedAt}.

### Scenario: Account-scoped settings
- GIVEN Two users and one saved key
- WHEN the other user reads or attempts to address the first user’s settings
- THEN the other user cannot obtain or modify them; an anonymous request returns 401; owner GET contains no plaintext key

## Requirement: AC-102 — Authenticated encryption
The API SHALL encrypt FM keys with AES-256-GCM, a fresh nonce, an external server key and user identity as authenticated data.

### Scenario: Authenticated encryption
- GIVEN a synthetic key saved twice
- WHEN stored values are inspected and either ciphertext or owner identity is tampered with
- THEN ciphertexts differ and contain no plaintext; tampered or wrong-owner decryption fails before sandbox creation

## Requirement: AC-103 — Credential readiness
Task launch SHALL require the launching owner’s saved FM key and model; model-only edits SHALL preserve the existing key.

### Scenario: Credential readiness
- GIVEN an authenticated account without settings
- WHEN it submits a task, then saves a key, changes only model and submits again
- THEN the first request is rejected before scheduling; the second execution receives that account’s key and new model

## Requirement: AC-104 — No payment or shared-key fallback
The platform SHALL require no payment/subscription to execute a configured task and SHALL NOT fall back to a global Anthropic key.

### Scenario: No payment or shared-key fallback
- GIVEN a nonpaying account with valid settings
- WHEN it launches a task and an upstream authentication failure is simulated
- THEN launch reaches the configured adapter; failure is truthful; responses, persisted task/events and application logs omit the synthetic credential

