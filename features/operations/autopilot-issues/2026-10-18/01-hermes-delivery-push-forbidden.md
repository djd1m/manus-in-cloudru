# AISDLC-877 — Autopilot cannot publish captured Hermes task changes

Observed 2026-10-18. Marker `MANUS-20261018-AUTOPILOT-PUSH-FORBIDDEN-122267FE`.

## What the owner asked Autopilot to do

Task `122267fe-9206-4975-8182-82f8c1932f56` was admitted for exactly one writable GitLab repository, `devplatform/idp/cloudru-manus-mvp`, from base branch `manus/mcp-web-s5b-hermes-seed` at `1f4b317f8ca80963db8597892030cc6217d0b289`. It was instructed to make a narrow Hermes MCP CLI selector/digest repair, test it and open an MR. Requested and later reported model: GPT-6 Sol. Applied mode: planning=false, validation=false; independent Astra review is separate.

## What Autopilot did instead

The coding run produced a complete recoverable diff snapshot `d23a9c16-1cb0-53ac-ad76-ec44b287c5ea` covering eight files; `get_diff` returns its patches. During delivery, `get_task` reported terminal error `push_forbidden` and the message “Нет прав на отправку изменений в репозиторий”. No GitLab MR/head commit was delivered. The snapshot still reports base=head=`1f4b317…` because changes were not published. The owner's own Git credential had pushed the same repository's seed branch before task admission; this does not prove what permission Autopilot's service identity had. A retry has been requested and its outcome remains to be recorded.

This is a delivery/access failure after coding, separate from the product patch's test gaps found by independent review. The captured diff is not a reviewed release and no CI/test success is inferred from it.

## Why this is an Autopilot behavior to fix

`create_task` accepted a repository marked writable and spent a coding turn, then discovered at publication that it could not push. The user received no MR and must recover the diff through a separate API. The platform should check effective GitLab push/MR rights before expensive implementation, or provide an explicit supported recovery path from its complete captured diff after permissions are restored. If the denial is due to a branch policy, report the exact repository/branch/action and remediation rather than a generic terminal permission error.

Regression cases: if push/MR permission is already absent at admission for a single writable repository, refuse before coding with the exact repository/action and remediation. If permission disappears only after a nonempty diff is captured, retain that exact diff and provide a supported continuation that publishes it once access is fixed, without losing it or falsely claiming delivery. Internal cause (token, branch protection or service authorization) is not established here.

## Fresh dedup and publication state

Authenticated Jira REST read on 2026-10-18 returned all 64 AISDLC-877 comments (last ID `2452973`). All bodies were searched for `push_forbidden`, the exact Russian denial, `push`/`forbidden` and related GitLab/delivery terms. No comment describing this same failure sequence was found in those 64. Closest delivery comments `2438990`/`2439221` concern internal verification/recovery, `2446205` concerns an inspection-only resume progressing to delivery, and `2452973` concerns a delivered task whose follow-up conflicted. None reports a writable-repository task stopped on GitLab push permission after a complete diff capture. This note contains no credentials, raw prompts or provider data.

Jira posting receipt: [comment 2453170](https://jira.cloud.ru/browse/AISDLC-877?focusedCommentId=2453170&page=com.atlassian.jira.plugin.system.issuetabpanels:comment-tabpanel#comment-2453170), posted and read back on 2026-10-18. The same comment was updated and read back after retry delivered [MR !14](https://git.sbercloud.tech/devplatform/idp/cloudru-manus-mvp/-/merge_requests/14), head `7a5687be412f64070dbfe68889ed82a5e9dd7915`. The first delivery denial remains the reported platform event; its transient cause remains unknown. Neither delivery nor this Jira update is product acceptance.
