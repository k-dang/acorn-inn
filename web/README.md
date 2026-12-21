# The Little Acorn Inn

Open `dist/Little-Acorn-Inn.html` in a desktop browser with WebGL 2 and hardware acceleration. The file includes the models, artwork, font and game code. Explore the grounds, the bakery across the bridge and the inn with its lobby and six rooms.

## First visit

- Tap a path or building. Drag to steer. Pinch or scroll to zoom. Tap **?** beside the paw for controls. **Labels** (bottom left) toggles signs, and **Map** plans a walk to a destination. Indoor signs stay visible as you move and zoom.
- On a keyboard, press **?** for controls and **L** to toggle labels. Walk with WASD or the arrow keys, interact with E and close menus with Escape. Use + and − to zoom and 0 to reset. Turn off single-character shortcuts in **Controls** for the current session if they conflict with assistive technology.
- Open **Quests** to add, edit or prioritize a real task. A daily task comes back on the next local calendar day. Every checkmark earns an acorn.
- Your first completed task brings Fable and his suitcase to the inn. Your second lights his window, opens the attic and unlocks his storybook *Two Little Lights*. Read with Fable at the picnic lawn or change his lamp for free in the attic.
- Use the lobby stairs or **Inn → Hotel directory** to visit rooms. Walk to the carpet arrows or tap them, then confirm with the prompt or E. Escape uses the same exit from anywhere in the room. The bakery and inn lobby each lead outside their own front door. Other rooms lead to the lobby.
- Five completed tasks open Strawberry Bakery. Every three more tasks restore another room, up to the observatory at twenty. Each room has a resident cat who changes the grounds and unlocks a souvenir hat. Choose the cat to chat and preview their hat, or find it in **Outfits**. Spending acorns never slows restoration.
- Look for a visitor by the picnic path. Newly unlocked residents visit first, then take turns each time you return outside.
- **Outfits** also offers six full sets at 2, 4, 7, 10, 13 and 18 completed tasks. Each set or souvenir hat costs two acorns. Wear one look at a time and switch between purchases for free.

## Saving progress

The paw in the upper left opens the keeper profile. Toggle chimes and check whether the browser can save progress here.

The game saves automatically in this browser under `acorn-inn/grounds-v1`. A different browser, a new location for the HTML file, a home screen app or clearing browsing data can leave you with a fresh game. In temporary mode, changes are lost when you reload or close the tab.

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

The build writes `dist/Little-Acorn-Inn.html` and `dist/Acorn-Inn-Web/`. Run `bun run setup:browser` once to install Chromium. Run `bun run verify` for all game checks, or `bun run test:e2e` to rebuild and repeat just the browser journey. Chromium installs the site from a temporary loopback server. The check shuts down the server, plays offline with touch and keyboard, and checks that progress survives a reload. It also verifies that the portable desktop game remembers the sound setting. Screenshots and traces stay in `dist/verification/`.

Run `bun web/scripts/capture.mjs` after building to save sample playthrough screenshots to `dist/captures/` using a disposable browser profile.

## Editing

Run `bun run dev` and open **Dev** below the profile. **Play fully unlocked** opens the restored inn with every look owned. Choose **Rooms**, **Grounds**, **Story** or **Outfits** to inspect individual rewards. Use the arrows to cycle through a category or select the preview name to reopen the menu. Room and grounds jumps start with labels hidden. Press **L** to show them.

Preview changes are temporary. **×** on the preview bar or **Escape** outside a dialog returns to your game. Reloading also discards the preview. The portable and installable builds omit the menu.

Choose **Dev → Restart progress** and confirm to start again on the first morning. This permanently resets the saved quests, rewards and settings for this site in this browser, even if a preview is open.

| Area | Source |
| --- | --- |
| Game rules, save validation and tasks | `web/src/game/progress.ts`, `web/src/ui/quests.ts` |
| Rooms, guests and milestones | `web/data/wings.json`, `web/src/ui/inn.ts`, `web/src/game/gifts.ts` |
| Controls, movement and camera | `web/src/world/world.ts`, `web/src/world/navigation.ts`, `web/src/world/layout.ts`, `web/src/world/scene.ts` |
| Grounds and lighting | `web/src/world/terrain.ts`, `web/src/world/river.ts`, `web/src/world/garden.ts`, `web/src/world/landmarks.ts`, `web/src/world/light.ts` |
| Room models, lights and interactions | `web/src/world/interior.ts`, `web/src/world/suites.ts`, `web/src/world/hotel.ts` |
| Cat and accessories | `blender/models/Silver-Meadow.blend`, `blender/scripts/keeper_face.py`, `web/src/characters/keeper.ts`, `web/src/characters/wardrobe.ts`, `web/data/outfits.json` |
| Room residents | `blender/scripts/residents.py`, `web/src/characters/residents.ts`, `web/data/wings.json` |
| Interface | `web/src/main.ts`, `web/src/ui/hud.ts`, `web/src/ui/icons.ts`, `web/src/ui/map.ts` and the CSS files |

After changing the inn or bakery geometry, run `bun web/scripts/bake-landmarks.mjs` to refresh the ambient shading. After changing the cat or outfits, run `bun web/scripts/portraits.mjs` to update portraits and app icons. Rebuild the game after either step.

Run `blender -b --factory-startup --python-exit-code 1 -P blender/scripts/residents.py` to rebuild both `blender/models/Residents.blend` and `web/assets/models/residents.glb`. Append `-- portraits` to render the six cats into `dist/residents/`.

To re-export the keeper from Blender, run `blender -b --disable-autoexec blender/models/Silver-Meadow.blend --python-exit-code 1 -P blender/scripts/export.py` before regenerating the portraits. The optional Cycles scene script in `blender/scripts/scenes.py` uses OptiX. For example, `blender -b --factory-startup --python-exit-code 1 -P blender/scripts/scenes.py -- lobby final` renders `.temp/inn/lobby.png`. Convert it to `web/assets/artwork/lobby.webp` to update that scene.

Both builds embed the Three.js and Nunito licenses. The bundled Nunito has a heavier default so the interface stays readable on browsers that ignore variable weights. It was made from `web/assets/fonts/nunito.woff2` with `fonttools varLib.instancer web/assets/fonts/nunito.woff2 wght=700:850:1000 -o web/assets/fonts/nunito-game.woff2`.
