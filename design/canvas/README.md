# The Little Acorn Inn design canvas

Run `bun run build:canvas` from the repository root. Open `dist/Acorn-Inn.html` in a browser or copy that single file anywhere for offline viewing. The build needs only Bun and the contents of this folder.

- Open the center comparison to switch between the art target, arrival, five tasks and twenty tasks.
- In **Core loop**, open **Why come back?** for the immediate reward, Fable’s first stay and the longer restoration goal.
- Choose **Future stays** to explore guest relationships, decorating, collections, a changing world and free play. The examples use existing art as reference. **No penalties for time away** explains the return experience these proposals should preserve.
- In **Residents**, choose Fable to compare the lobby, attic and book. Choose another resident to switch between their portrait, room and souvenir hat.
- In **Outfits**, compare all six full sets and their task milestones. Each set or hat costs two acorns.
- Choose **Build** for architecture, controls, saves and the wardrobe. **Up next** lists proposals for review.

## Editing the reference

The board is a snapshot. Changes to the game do not update it.

- Edit the layout, comparisons and design notes in `src/vision.html` and navigation in `src/pan.js`.
- Edit room milestones, greetings, hats and outdoor changes in `rooms.json`. Each room ID matches a JPEG in `captures/` and WebP portraits in `artwork/` and `wardrobe/`.
- Edit full sets in `outfits.json`. Each ID matches a keeper portrait in `wardrobe/`.
- Replace screenshots in `captures/` or illustrations in `artwork/` when revising the reference.
- Keep Fraunces and Nunito with their licenses in `fonts/`. The build embeds both fonts and licenses.

Run `bun run test:canvas` to rebuild and check the board offline at desktop and mobile sizes. The checks use Playwright and Chromium. Install them with `bun install --frozen-lockfile` and `bunx --bun playwright-core install chromium`.
