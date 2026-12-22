---
name: verify-acorn-inn
description: Verify Acorn Inn gameplay, offline installation and local autosave in Chromium before a PR or after a web change.
---

# Verify Acorn Inn

## Launch

After installing dependencies, run `bun run setup:browser` once per user on each machine and again if Playwright requires a new Chromium version. Run `bun run verify` from the repo root. It checks types and rules, builds the web release and runs `web/tests/check.mjs`. No dev server is needed. Wait for the evidence path and then `00-welcome`. The private loopback server has already stopped at that point. Use a separate checkout for concurrent builds.

## Doctor

Use the directory printed after `Evidence` by this run. Check the garden in `00-welcome.png`, Fable’s letter in `00-letter.png` and the choices in `00-first-quest.png`. In `01-offline.png`, confirm Water the herbs appears after reload. In `01-fable.png`, look for the first acorn and the suitcase. If the screenshot is missing, check the run output for errors before trying gameplay.

## Drive

Read [the feature map](features/README.md). Extend the relevant path in `web/tests/check.mjs` and rerun `bun run test:e2e` after setup. Use tap, keyboard and click actions. Read storage only for assertions. Never seed progress, use Dev previews as unlock proof or use a player's profile.

## Evidence

Require exit zero and `passed.json` from this run. Inspect PNGs for WebGL rendering and clipping. Review actions and results with `bun --bun playwright show-trace "dist/verification/<run>/mobile.zip"` and repeat for `desktop.zip`. Compare the pending quest and stored progress across reloads. Report untested paths and failed assertions. A trace alone can come from a failed run.

## Cleanup

The harness closes its listener and disposable browser on success or error. Let it finish flushing traces. Never stop unrelated browsers or dev servers. Keep the timestamped evidence under dist/verification.

## Helpers

`bun run check` isolates type failures. `bun test` isolates navigation and progression rules. Both run inside verify.
