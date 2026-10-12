# Architecture seam

`config.ts` consumes pure E2B connection schema/readiness; `app.ts` passes validated apiUrl/sandboxUrl/domain to existing `makePrivateSandboxFactory`. SDK sends create/kill to the control API and command/files traffic through explicit sandboxUrl when set. No browser credential flow, database schema, task execution model or FM secret-handling boundary changes.

Local protected-forward example: 127.0.0.1:4300 → guest127.0.0.1:3000, 127.0.0.1:4302 → guest127.0.0.1:3002. Choose free local ports; original localhost3000 is occupied in this workspace. Optional 3001 dashboard and 5008 build forwards are outside app runtime requirements.
