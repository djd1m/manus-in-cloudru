# ADDED Requirements

## Requirement: AC-301 — Task workspace
The web UI SHALL expose authenticated Russian task creation, list/detail, events, result and artifact download using the local API.

### Scenario: Task workspace
- GIVEN a new account in a browser connected to local API/database
- WHEN it registers, launches a configured task and opens its result
- THEN the task appears in its list, activity and result render, and its artifact downloads

## Requirement: AC-302 — Personal FM controls
The settings UI SHALL allow model/key save, replacement and deletion and show {configured, model, updatedAt} without a key suffix or rehydrating plaintext.

### Scenario: Personal FM controls
- GIVEN a logged-in browser on settings
- WHEN the user saves key/model, reloads, edits only model and deletes the key
- THEN saved state persists with empty secret field; model-only update succeeds; deletion removes configured state; localStorage has no key

## Requirement: AC-303 — Cloud.ru presentation
The UI SHALL apply the inspected Cloud.ru tokens, Russian labels and responsive keyboard-accessible controls without payment or unsupported availability claims.

### Scenario: Cloud.ru presentation
- GIVEN desktop and narrow viewport sessions
- WHEN the user navigates auth, settings and task views with keyboard and provokes an API error
- THEN controls remain labeled, focused and usable without horizontal clipping; actionable errors appear; no billing journey is offered

## Requirement: AC-304 — Browser acceptance evidence
The test suite SHALL exercise the real local web/API/database journey and record the selected sandbox mode.

### Scenario: Browser acceptance evidence
- GIVEN web on 3210, API on 4210 and isolated PostgreSQL on 55432
- WHEN browser E2E runs register/login/settings/save/reload/task/events/result/download/logout
- THEN tests assert observed state and artifact contents, capture useful screenshots, and distinguish demo execution from live external acceptance

