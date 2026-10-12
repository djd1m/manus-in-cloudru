# E2B Embed acceptance mapping

The canonical AC-401–AC-405 rows, exact test-path sets and verification status live in the [main acceptance ledger](../cloudru-manus-web/acceptance-map.md). This change's [specification](specs/e2b-embed-connection/spec.md) defines the scenarios. `docs/evidence/feature-manifest.json` and `npm run docs:check` enforce the same ID and test-path sets; this page introduces no separate status table.

Local tests verify URL validation, SDK control/proxy routing and fail-closed task preflight. Cloud.ru tunnel, template and FM execution remain outside local acceptance until observed individually.
