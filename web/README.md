# The Little Acorn Inn

Open `dist/Little-Acorn-Inn.html` in a desktop browser with WebGL 2 and hardware acceleration. The file includes the models, artwork, font and game code. Walk around the grounds, lobby, attic and six guest rooms in 3D. Illustrated scenes tell the guests’ stories.

## First visit

- Tap a path, building or sparkle. Drag to steer. Pinch or scroll to zoom. **Explore** shows signs, and **Map** plans a walk to a destination.
- On a keyboard, walk with WASD or the arrow keys, interact with E and close menus with Escape. Use + and − to zoom and 0 to reset.
- Open **Quests** to add, edit or prioritize a real task. A daily task comes back on the next local calendar day. Every checkmark earns an acorn.
- Choose **Map → Inn** and tap Pip in the lobby. Spend two acorns on a lamp and cocoa for his attic. Read the resulting picture book again in **Mail**. Find four treasures through **Bag** to bring Pip to the picnic.
- Use the stairs or the room name at the top to visit rooms. Use the back arrow to return to the lobby or go outside.
- Five completed tasks open Strawberry Bakery. Every three more tasks restore another room, up to the observatory at twenty. Each guest leaves a letter, a change to the grounds and a hat to buy in **Outfits**. Spending acorns never slows restoration.

## Keeping and sharing progress

The paw in the upper left opens the keeper profile. Toggle chimes here or choose **Export save** to download a JSON file. Use **Import save** and confirm to restore it. The file includes your task titles and notes. Keep it private.

Progress stays in this browser under `acorn-inn/grounds-v1`. A different browser, a new location for the HTML file, a home screen app or clearing browsing data can leave you with a fresh game. Export before switching. If the game reports temporary storage, export before closing the tab.

Use **Mail → Make a postcard** to suggest a quest with an optional note. Share the resulting text or link yourself. Anyone with the postcard can read it. The recipient can paste it under **Mail → Open a postcard** or open the web link, then choose whether to accept. Each keeper has a separate quest book. There are no accounts or automatic device sync.

## Phone installation

Serve all five files from `dist/Acorn-Inn-Web/` together in the same directory on an HTTPS static host. The web ZIP contains those files at its root. Serve `sw.js` as JavaScript and `manifest.webmanifest` as a web manifest. Open the directory URL on the phone, wait for the garden to load, then use the browser’s **Add to Home Screen** or **Install** option. The web build caches the game for offline use after the first successful installation. Keep the URL stable for subsequent releases.

## Build and check

Run from the repository root with Bun. The supplied meshes, lighting and portraits are ready to build.

```sh
bun install --frozen-lockfile
bun run check
bun test
bun run build
```

The build writes `dist/Little-Acorn-Inn.html` and `dist/Acorn-Inn-Web/`. Run `bun run test:e2e` to exercise touch input, offline startup, task rewards, clothing, Pip’s story, saves and postcards in Chromium. If Chromium is missing, run `bunx --bun playwright-core install chromium` first. The check uses a disposable browser profile and closes its loopback HTTP server before playing offline.

Run `bun web/scripts/capture.mjs` after building to save sample playthrough screenshots to `dist/captures/` using a disposable browser profile.

## Editing

| Area | Source |
| --- | --- |
| Game rules, save validation and tasks | `web/src/game/progress.ts`, `web/src/ui/quests.ts`, `web/src/game/post.ts` |
| Rooms, guests, milestones and letters | `web/data/wings.json`, `web/src/ui/inn.ts`, `web/src/game/gifts.ts` |
| Controls, movement and camera | `web/src/world/world.ts`, `web/src/world/navigation.ts`, `web/src/world/layout.ts`, `web/src/world/scene.ts` |
| Grounds and lighting | `web/src/world/terrain.ts`, `web/src/world/river.ts`, `web/src/world/garden.ts`, `web/src/world/landmarks.ts`, `web/src/world/light.ts` |
| Room models, lights and interactions | `web/src/world/interior.ts`, `web/src/world/suites.ts`, `web/src/world/hotel.ts` |
| Cat and accessories | `blender/models/Silver-Meadow.blend`, `web/src/characters/keeper.ts`, `web/src/characters/headwear.ts` |
| Interface | `web/src/main.ts`, `web/src/ui/hud.ts`, `web/src/ui/icons.ts`, `web/src/ui/map.ts` and the CSS files |

After changing the inn, bakery or mailbox geometry, run `bun web/scripts/bake-landmarks.mjs` to refresh the ambient shading. After changing the cat or hats, run `bun web/scripts/portraits.mjs` to update portraits and app icons. Rebuild the game after either step.

To re-export the character from Blender, run `blender -b --disable-autoexec blender/models/Silver-Meadow.blend --python-exit-code 1 -P blender/scripts/export.py` before regenerating the portraits. The optional Cycles scene script in `blender/scripts/scenes.py` uses OptiX. For example, `blender -b --factory-startup --python-exit-code 1 -P blender/scripts/scenes.py -- lobby final` renders `.temp/inn/lobby.png`. Convert it to `web/assets/artwork/lobby.webp` to update that scene.

Both builds embed the Three.js and Nunito licenses. The bundled Nunito has a heavier default so the interface stays readable on browsers that ignore variable weights. It was made from `web/assets/fonts/nunito.woff2` with `fonttools varLib.instancer web/assets/fonts/nunito.woff2 wght=700:850:1000 -o web/assets/fonts/nunito-game.woff2`.
