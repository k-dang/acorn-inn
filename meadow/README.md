# The Little Acorn Inn

Open `Little-Acorn-Inn.html` in a desktop browser with WebGL 2 and hardware acceleration. The file includes the models, artwork, font and game code. Walk around the grounds, lobby, attic and six guest rooms in 3D. Illustrated scenes tell the guests’ stories.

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

Serve all five files from `Acorn-Inn-Web/` together in the same directory on an HTTPS static host. The web ZIP contains those files at its root. Serve `sw.js` as JavaScript and `manifest.webmanifest` as a web manifest. Open the directory URL on the phone, wait for the garden to load, then use the browser’s **Add to Home Screen** or **Install** option. The web build caches the game for offline use after the first successful installation. Keep the URL stable for subsequent releases.

## Build and check

Run from the extracted project root with Node, npm and Bun. The supplied meshes, lighting and portraits are ready to build.

```sh
npm ci
node node_modules/typescript/bin/tsc -p meadow
bun test meadow/grounds.test.mjs
bun meadow/build.mjs
```

The build writes `Little-Acorn-Inn.html` and `Acorn-Inn-Web/`. Run `node meadow/check.mjs` to exercise touch input, offline startup, task rewards, clothing, Pip’s story, saves and postcards in Chromium. If Chromium is missing, run `npx playwright-core install chromium` first. The check uses a disposable browser profile and closes its loopback HTTP server before playing offline.

## Editing

| Area | Source |
| --- | --- |
| Game rules, save validation and tasks | `meadow/progress.ts`, `meadow/quests.ts`, `meadow/post.ts` |
| Rooms, guests, milestones and letters | `inn/wings.json`, `meadow/inn.ts`, `meadow/gifts.ts` |
| Controls, movement and camera | `meadow/world.ts`, `meadow/navigation.ts`, `meadow/layout.ts`, `meadow/scene.ts` |
| Grounds and lighting | `meadow/terrain.ts`, `meadow/river.ts`, `meadow/garden.ts`, `meadow/landmarks.ts`, `meadow/light.ts` |
| Room models, lights and interactions | `meadow/interior.ts`, `meadow/suites.ts`, `meadow/hotel.ts` |
| Cat and accessories | `Silver-Meadow.blend`, `meadow/keeper.ts`, `meadow/headwear.ts` |
| Interface | `meadow/main.ts`, `meadow/hud.ts`, `meadow/icons.ts`, `meadow/map.ts` and the CSS files |

After changing the inn, bakery or mailbox geometry, run `bun meadow/bake-landmarks.mjs` to refresh the ambient shading. After changing the cat or hats, run `bun meadow/portraits.mjs` to update portraits and app icons. Rebuild the game after either step.

To re-export the character from Blender, run `blender -b --disable-autoexec Silver-Meadow.blend --python-exit-code 1 -P inn/export.py` before regenerating the portraits. The optional Cycles scene script in `inn/scenes.py` uses OptiX. For example, `blender -b --factory-startup --python-exit-code 1 -P inn/scenes.py -- lobby final` renders `.temp/inn/lobby.png`. Convert it to `inn/art/lobby.webp` to update that scene.

Both builds embed the Three.js and Nunito licenses. The bundled Nunito has a heavier default so the interface stays readable on browsers that ignore variable weights. It was made from `inn/art/nunito.woff2` with `fonttools varLib.instancer inn/art/nunito.woff2 wght=700:850:1000 -o meadow/nunito.woff2`.
