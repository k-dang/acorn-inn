# The Little Acorn Inn

Play as a silver cat who runs a woodland inn. It starts with a letter from Fable, your first guest, and one small real-life task. Each task you complete earns an acorn. Over time your tasks restore Strawberry Bakery and the inn's rooms, bring new residents and open Strawberry Meadow. The game runs in the browser, saves there and can be installed on a phone for offline play.

![The restored grounds of The Little Acorn Inn, with the silver cat keeper by the bridge](screenshots/restored.jpg)

| Explore the grounds | Add real-life tasks | Dress up your keeper |
| :---: | :---: | :---: |
| <img src="screenshots/grounds.jpg" alt="The garden with the daily quest below" width="260"> | <img src="screenshots/quests.jpg" alt="The quest book with two tasks" width="260"> | <img src="screenshots/outfits.jpg" alt="Six outfit sets for the keeper" width="260"> |

## Explore between tasks

Look for gold stars along the paths, under trees and by Shell pier. Use **WASD**, arrows or a continuous drag to walk. Press **E** or use the nearby action. **Map → Scrapbook** has six illustrated clues, your friends and the letters guests leave behind.

Find the bottle east of the pier to meet Clover and decorate the guest room. Comb the beach with Pearl to sail to Seashell Bay, or look for letters with Nova to visit Moonmilk Isle. Each island has a puzzle and a traveller who would love to stay at the inn. See the [game guide](web/README.md) for controls and unlocks.

## What your tasks unlock

```mermaid
flowchart LR
  A["1 task<br>Fable arrives"] --> B["2 tasks<br>Attic"]
  B --> C["5 tasks<br>Strawberry Bakery"]
  C --> D["8 to 20 tasks<br>A new room every 3"]
  D --> E["25 tasks<br>Strawberry Meadow"]
  E --> F["35 tasks<br>Berry harvest"]
  F --> G["Cook with Maple<br>Share with Pip or Fable"]
```

## Play locally

Run these commands from the repository root with Bun. The examples use Bun 1.4.4.

```sh
bun install --frozen-lockfile
bun run dev
```

Open http://127.0.0.1:3000 in a WebGL 2 browser. Bun serves the game directly from source. CSS edits update in place and TypeScript edits reload the page. Development loads assets by URL and skips the offline service worker.

[Play Strawberry Meadow](http://127.0.0.1:3000/?play=meadow) starts a temporary preview with all task thresholds met. Meet Pip to begin. Use **×** on the preview bar to return to your saved game.

Finish Strawberry Meadow by watering the patch, harvesting berries, cooking with Maple and sharing a treat on the picnic lawn. Grow another batch at the patch to collect all four memories.

Use **Dev → Grounds → Island ferry** to start at the pier with both charts, or **Dev → Rooms → Guest room** to decorate for any of the three visitors. These previews also leave your save untouched.

## Build and verify

After installing dependencies, run `bun run setup:browser` once per machine. Repeat it if a Playwright upgrade requires a new Chromium version.

| Command | Result |
| --- | --- |
| `bun run verify` | Type-check, run unit tests, build and play the site on mobile and desktop |
| `bun run build` | Package the game, models and offline cache in `dist/Acorn-Inn-Web/` |
| `bun check` | Type-check the game |
| `bun test` | Check navigation and progression |
| `bun run test:e2e` | Build and play through the offline game in Chromium |
| `bun run build:canvas` | Build the standalone design reference at `dist/Acorn-Inn.html` |
| `bun run test:canvas` | Check the offline canvas on desktop and mobile |

Run `bun run verify` from the root before a PR. Each browser run prints its evidence directory under `dist/verification/`. Inspect the screenshots there. Open either trace locally with `bun --bun playwright show-trace <path-to-zip>`. A successful run records the Chromium version in `passed.json`. Use separate worktrees for concurrent builds because they share `dist/`.

## Cloudflare deployment

Connect the `acorn-inn` Worker to this repository in [Cloudflare Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/#connect-an-existing-worker). Use the repository root, set `main` as the production branch and enable preview builds for other branches.

| Workers Builds setting | Command |
| --- | --- |
| Build | `bun check && bun test && bun run build` |
| Deploy | `npx wrangler deploy` |
| Preview | `npx wrangler preview` |

Cloudflare runs the checks and builds the game on push. Its default deploy and preview commands use [wrangler.jsonc](wrangler.jsonc) to publish only `dist/Acorn-Inn-Web/`.

## Project files

- [web/](web/README.md) contains the Three.js game, its assets, data, scripts and tests. See the game guide for controls, saves, hosting and editing.
- [blender/](blender/) contains the [keeper model](blender/models/Silver-Meadow.blend), early studies and authoring scripts.
- [design/canvas/](design/canvas/README.md) contains the independent design board and its own reference materials.
- [design/concepts/](design/concepts/) and [design/renders/](design/renders/) preserve visual references. Open the [gallery](design/gallery.html) for the original concept art.
