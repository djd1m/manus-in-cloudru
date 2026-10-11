# Radix UI Transitive Dependencies

**Date:** 2026-02-18
**Tags:** #radix-ui #shadcn #dependencies

## Symptoms

When implementing the AlertDialog component for task deletion confirmation,
running `npm install @radix-ui/react-alert-dialog` reported "up to date"
immediately — the package was already available without explicit installation.

## Diagnostic

Checked `package-lock.json` and found `@radix-ui/react-alert-dialog` listed
as a transitive dependency of `@radix-ui/react-dialog`, which was already
installed by shadcn/ui.

## Root Cause

Radix UI primitives share a common set of internal packages. Many Radix
components depend on each other transitively. In particular:
- `@radix-ui/react-dialog` pulls in `@radix-ui/react-alert-dialog` internals
- Both share `@radix-ui/react-dismissable-layer`, `@radix-ui/react-portal`, etc.

## Solution

No action needed — the package was already available. The shadcn/ui CLI
`npx shadcn@latest add alert-dialog` still works correctly as it only
generates the component wrapper file.

## Prevention

Before running `npm install` for a new Radix primitive:
1. Check if it's already in `package-lock.json` as a transitive dep
2. Use `npx shadcn@latest add <component>` which handles deps automatically
3. Radix packages that share UI patterns (dialog, alert-dialog, sheet, drawer)
   often share dependencies — check before adding explicitly
