# S5a Prisma403 — recurrence of existing AISDLC-877 report

2026-10-15. **Duplicate occurrence; no new Jira comment.** Existing report: [AISDLC-877 comment2444776](https://jira.cloud.ru/browse/AISDLC-877?focusedCommentId=2444776&page=com.atlassian.jira.plugin.system.issuetabpanels:comment-tabpanel#comment-2444776), marker `MANUS-20261013-remote-prisma-engine-checksum-403`.

Root confirmed the following public observations in S5a task `5c481dac-263a-4ffd-8822-2975c22aa440`:

- Command/output item `e94225a9-5fb1-4672-8117-74e2bf937df8`: HTTP403 fetching the exact same Prisma engine checksum URL as the existing report:
  `https://binaries.prisma.sh/all_commits/c2990dca591cba766e3b7ef5d9e8a84796e47ab7/debian-openssl-3.0.x/schema-engine.gz.sha256`.
- Subsequent item `afea8759-d60b-42e2-b63d-4b1dddbfa86e`: API client not initialized after the failed preparation. Treat this as a dependent setup consequence, not a separately established application defect or completed failed test.

The fresh authenticated dedup earlier this session covered55 current comments and read2444776 in full; see [dedup method/readback boundary](DZ-MEMORY-DEDUP-REVIEW.md). This occurrence matches that report's component, exact checksum URL, status and verification-setup boundary. It differs from the optional dz/local-memory portability question and does not justify another generic environment incident.

No new cause is established: do not assign403 to a particular CDN, proxy, TLS, credentials or network policy. Root instructed the coder to avoid unchanged retries and checksum/TLS bypass, preserve the blocked-gate status, and continue authorized work where possible. Root plans to execute the full required gates on this Mac after delivery; that future work is not recorded as PASS and will not prove the remote Linux URL's availability by itself.

Evidence above is root-confirmed, not an independently repeated network request by this reviewer. No duplicate Jira publication, existing-comment rewrite, provider request, installation, product edit or checksum bypass was performed. No raw logs, prompts, credentials or headers are retained here.
