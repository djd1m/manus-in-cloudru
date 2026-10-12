# Independent S3 third-pass review

Snapshot `113aee31`, 53-file return in `/tmp/cloudru-manus-s3-review`; static API/domain/UI and cleanup-delta inspection only. **NO-GO remains for one concrete HIGH known-identity persistence defect**, plus separate runner/security review and root final tests/live gates.

## Previous issues closed

- **S3-2A closed:** unknown terminal cleanup keeps bounded polling (30 observations), notifications key on status+cleanup transition, and explicit refresh remains after that bound. Confirmed/not-needed outcomes stop polling. Added late unknown→confirmed UI test verifies unsaved command text survives.
- **S3-2B closed:** app parses/injects one PreparationConfig into TaskRepository, HarnessLibrary, validation service and asset observer; selection receives it through repository. Production and API-backed fixture now share the same asset/eligibility identity. Optional constructor fallback serves standalone consumers without overriding the app's explicit dependency.
- Initial R1–R10 closure from the second review remains, with the real API browser scenario pending root execution. No new eligibility/default/source mutation defect found in this delta.

## Remaining concrete finding

**S3-3A / HIGH — A known sandbox ID can still be lost on the normal create path, leaving failed cleanup permanently unaddressable.** In `apps/api/src/services/harness-validation.ts`, normal create sets `active` before persisting the ID with updateMany constrained to cleanupState=unknown; its result count is ignored. Two reproducible paths:

1. The ID update fails transiently; later DB writes recover. Finally kills the sandbox, but cleanupOnce persists only cleanup state, not the known ID. If kill fails, row becomes failed cleanup with null sandboxId, cannot use retryCleanup and holds owner admission. Even if kill succeeds, observed known-ID persistence is absent.
2. Cancellation reaches the newly published active sandbox before ID persistence wins. Cleanup changes unknown→pending/failed; the ID update's predicate then matches zero rows. If kill fails, the same identity loss occurs without a DB outage.

The new lateIdentity cache covers detached-create and cleanup-result persistence failure, but not this normal path when writing cleanup state succeeds. Persist/check identity before publishing active execution, and always retain/retry the actual returned ID on identity-write failure independently of kill outcome. Known-ID recording must not regress already confirmed cleanup. A small idempotent identity recorder is sufficient; no new service is needed.

Sibling path: `packages/sandbox/src/sandbox-manager.ts:184` awaits lifecycle.known on normal task create; if that fails, final cleanup at roughly290 may successfully write failed cleanup through TaskRepository.lifecycleCleanup without ever recording sandboxId. Apply the same bounded identity-retention fix to task and validation flows. The separate runner reviewer agrees this API/persistence class belongs here.

The added DB test named “recovers a late known identity after a temporary persistence failure” releases create after cancellation but before timeout, so it actually exercises the normal path above; its expected known sandboxId is meaningful and should expose this gap. Add/retain kill-failed and cancellation-vs-ID-write variants. This review did not execute that test.

## Cleanup retry and test assessment

New persisted attempt count/nextAttemptAt plus conditional retry claims bound attempts across requests/restarts; three attempts per cycle followed by cooldown is a concrete finite policy. Real-DB tests inspect persisted backoff and duplicate recovery/retry refusal, not only helper return values. Late-create source IDs and cleanup result remain distinct from terminal task result. The lifetime/persistence defect above must close before these retries can reliably act on every allocated sandbox.

No app/test execution or product changes by reviewer. Migration reset was root's isolated test-DB operation, not a production migration acceptance claim. Final accepted source, full suites, actual keyless recipe/npm/profile/CLI/artifact/cleanup receipts and independent runner verdict remain required.
