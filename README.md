# The Little Acorn Inn

Play as a silver cat who runs a woodland inn. Completing real-life tasks earns acorns, welcomes new guests and opens rooms.

## Play locally

Run these commands from the repository root with Bun.

```sh
bun install --frozen-lockfile
bun run dev
```

Open http://127.0.0.1:3000 in a WebGL 2 browser. Bun serves the game directly from source. CSS edits update in place and TypeScript edits reload the page. Development loads assets by URL and skips the offline service worker.

[Play Strawberry Meadow](http://127.0.0.1:3000/?play=meadow) starts a temporary preview with all task thresholds met. Meet Pip to begin. Use **×** on the preview bar to return to your saved game.

## Build and verify

After installing dependencies, run `bun run setup:browser` once per machine. Repeat it if a Playwright upgrade requires a new Chromium version.

| Command | Result |
| --- | --- |
| `bun run verify` | Type-check, run unit tests, build and play the site on mobile and desktop |
| `bun run build` | Installable site in `dist/Acorn-Inn-Web/` |
| `bun run check` | Type-check the game |
| `bun test` | Check navigation and progression |
| `bun run test:e2e` | Build and play through the offline game in Chromium |
| `bun run build:canvas` | Build the standalone design reference at `dist/Acorn-Inn.html` |
| `bun run test:canvas` | Check the offline canvas on desktop and mobile |

Run `bun run verify` from the root before a PR. Each browser run prints its evidence directory under `dist/verification/`. Inspect the screenshots there. Open either trace locally with `bun --bun playwright show-trace <path-to-zip>`. A successful run records the Chromium version in `passed.json`. Use separate worktrees for concurrent builds because they share `dist/`.

## Cloudflare deployment

Use Node.js 22.19 or newer for the project-local Cloudflare CLI. Run `bun run cf auth whoami` to check the active account. If needed, sign in with `bun run cf auth login`.

Both commands rebuild the game and publish only `dist/Acorn-Inn-Web/` to the `acorn-inn` Worker.

- `bun run deploy:preview` publishes a preview for the current branch.
- `bun run deploy` publishes to production.

Append `--dry-run` to either command to skip uploads. The production dry run prepares the static assets locally. The preview dry run validates arguments only.

## Project files

- [web/](web/README.md) contains the Three.js game, its assets, data, scripts and tests. See the game guide for controls, saves, hosting and editing.
- [blender/](blender/) contains the [keeper model](blender/models/Silver-Meadow.blend), early studies and authoring scripts.
- [design/canvas/](design/canvas/README.md) contains the independent design board and its own reference materials.
- [design/concepts/](design/concepts/) and [design/renders/](design/renders/) preserve visual references. Open the [gallery](design/gallery.html) for the original concept art.
- [archive/](archive/) contains the [First Stay prototype](archive/first-stay/README.md) and the early character viewer.

To recreate the viewer with Chromium, run the following from the root. This writes `dist/Silver.html` and updates the four `design/renders/three-*.png` views.

```sh
bun build archive/character-viewer/view.js --target=browser --minify --outfile=.temp/view.js
bun archive/character-viewer/render.mjs
```
