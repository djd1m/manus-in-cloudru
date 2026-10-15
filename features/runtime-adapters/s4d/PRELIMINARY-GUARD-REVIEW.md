# Astra preliminary profile-guard review

2026-10-15. Separate GPT-6 Astra agent reviewed the public command observation of `hermes-profile-guard.ts` from Sol coding task `b04055b0-fc1f-4ddf-b248-c8d6e61c8f86`, item `78c3638b-d26e-4185-89d2-da203d5bb55e`. This is an unfrozen intermediate source observation, not final code approval or executed tests.

- HIGH: exact terminal/root/agent object equality rejects supported `terminal.cwd: "."` and benign native settings. Existence-only refusal of profile dotenv/managed config also rejects empty/comment-only layers. FR-5/6 require guards on relevant authority and actual redirects while preserving benign content. Validate protected model/provider/auth/context/tool policy and supported competing values rather than freezing the entire profile.
- MEDIUM: raw `/![A-Za-z]/` rejects ordinary native prompt content such as `!IMPORTANT`, even within JSON strings without a YAML tag. Inspect parsed YAML node/tag semantics and add positive prompt-content plus negative unsafe-tag/alias tests.

Unmanaged plugin/project discovery refusal alone was not flagged: it fits the bounded offline selected-root scope. No new framework, paid probe or broad native-plugin acceptance is requested.

Root delivered these findings to the still-open coder input window. Reply source `s4d-astra-profile-contract-review-20261015-1258`, input sequence180, disposition accepted. Admission is not proof of coder consumption or correction. Returned final code must be independently reviewed again and tested on the isolated Mac stand.
