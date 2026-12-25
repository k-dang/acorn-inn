# The Little Acorn Inn design canvas

Run `bun run build:canvas` from the repository root. Open `dist/Acorn-Inn.html` in a browser or copy that single file anywhere for offline viewing. The build needs only Bun and the contents of this folder.

Choose **Gameplay** in the header or open `dist/Acorn-Inn.html#gameplay` for 24 in-game photos covering the grounds, Nature Gallery, cooking, crafting, shared walks, the harvest, island puzzles and guest gifts. Open any photo and swipe or use the arrow keys. Tap to toggle original size. **Back to canvas** returns to the same position and zoom.

**Worlds → Strawberry Meadow** opens the 51-photo story walkthrough. Select a highlight to see watering, picking, cooking or the picnic. The chapters follow Pip’s invitation through the first harvest, both recipes, all four picnic memories and a gift for Clover.

- Open the center comparison to switch between the art target, arrival, five tasks and twenty tasks.
- In **Core loop**, open **Why come back?** for the immediate reward, Fable’s first stay and the longer restoration goal.
- Choose **Between tasks** for playable friendships, decorating, collections, the Nature Gallery and the island ferry. Weather and future return experiences are marked as proposals.
- In **Residents**, choose Fable to compare the lobby, attic and book. Choose another resident to switch between their portrait, room and souvenir hat.
- In **Outfits**, compare the six shop sets and their task milestones. Each shop set or hat costs two acorns. The Meadow page shows the Berry picker gift.
- Choose **Build** for architecture, controls, saves and the wardrobe. **Up next** lists proposals for review.

## Editing the reference

The board is a snapshot. Changes to the game do not update it.

- Edit the layout, comparisons and design notes in `src/vision.html` and navigation in `src/pan.js`.
- Edit the gameplay overview in `src/gameplay.html` and its WebP captures in `captures/play/`. Both galleries share the photo viewer in `src/meadow.js`.
- Edit Meadow chapters and captions in `src/meadow.html`. The numbered WebP files in `captures/meadow/` follow one offline playthrough. The arrival and harvest photos reuse those same images.
- Edit room milestones, greetings, hats and outdoor changes in `rooms.json`. Each room ID matches a JPEG in `captures/` and WebP portraits in `artwork/` and `wardrobe/`.
- Edit full sets in `outfits.json`. Each ID matches a keeper portrait in `wardrobe/`.
- Replace screenshots in `captures/` or illustrations in `artwork/` when revising the reference.
- Keep Fraunces and Nunito with their licenses in `fonts/`. The build embeds both fonts and licenses.

Run `bun run test:canvas` to rebuild and check the board offline at desktop and mobile sizes. The checks use Playwright and Chromium. Install them with `bun install --frozen-lockfile` and `bun run setup:browser`.
