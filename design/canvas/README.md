# The Little Acorn Inn design canvas

Open `dist/Acorn-Inn.html` in a browser. Keep the three HTML files together. **Play game** opens `dist/Little-Acorn-Inn.html`. The **?** menu links to `dist/First-Stay.html`, the earlier two-room prototype. The current game and prototype keep separate saves. See the [game guide](../../web/README.md) for the current controls, saves and phone installation.

- Open the center comparison to switch between the art target, arrival, five tasks and twenty tasks.
- In **Core loop**, open **Why come back?** for the immediate reward, Pip’s first stay and the longer restoration goal.
- Choose **Future stays** to explore guest relationships, decorating, collections, a changing world and free play. The examples use existing art as reference. **No penalties for time away** explains the return experience these proposals should preserve.
- Open either room, compare the attic lamps or read Pip’s book. The six unlocks show the 3D rooms and matching hats.
- Choose **Build** for architecture, controls, saves and postcards. **Up next** lists proposals for review.

## Rebuild

Run from the repository root with Bun. Prepared art is included. Blender is only needed to change the character export or the rendered scenes.

```sh
bun install --frozen-lockfile
bun run build:canvas
```

The build writes the game, installable web directory, canvas and original prototype. The canvas embeds the captures already in Git. Run `bun run test:canvas` to test the desktop and mobile board, game launch and prototype offline. Install Chromium with `bunx --bun playwright-core install chromium` if needed.

## Refresh the board

After a visible change, rebuild the game, capture the new screens in a disposable browser profile and bundle the board again.

```sh
bun run build
bun design/canvas/capture.mjs
bun run build:canvas
```

The capture script uses sample quests and progress. It does not access player saves. Update the design notes and proposals in `design/canvas/src/vision.html` when the design changes. Unlock thresholds, letters, hat names and outdoor gifts come from the game data.

| File | What to edit |
| --- | --- |
| `design/canvas/src/vision.html` | Project canvas, connections, design notes, room comparison and portrait layout |
| `design/canvas/src/pan.js` | Crop, zoom, pan, pinch and focus behavior |
| `archive/first-stay/play.html` | Original prototype tasks, spending, dialogue and guestbook |
| `web/data/wings.json` | Room order, thresholds, notes and souvenirs shared with the game |
| `archive/first-stay/hotel.js` | Hotel directory, wardrobe, ongoing quests and local save |
| `archive/first-stay/engine.js` | Room projection, markers, movement, lighting and character animation |
| `web/assets/` | Embedded WebP images, keeper GLB and licensed fonts |
| `blender/scripts/export.py` | Game mesh export from the Silver collection |
| `blender/scripts/scenes.py` | Blender sets, lighting, cameras, Pip and the picture book |

## Re-render a scene

The supplied scripts ran with Blender 5.2 and OptiX on Windows. Run them in background mode from the project root. This example rebuilds the original prototype’s lobby backdrop. Replace `blender` with the path to the executable if necessary.

```sh
blender -b --factory-startup --python-exit-code 1 -P blender/scripts/scenes.py -- lobby final
ffmpeg -y -i .temp/inn/lobby.png -c:v libwebp -q:v 91 web/assets/artwork/lobby.webp
bun run build:canvas
```

- The overhead plates are `lobby`, `off`, `gold`, `berry`, `bakery`, `baths`, `hollow`, `tea`, `snow` and `moon`. Keep `playcam()` and the engine’s 37° orthographic projection in sync.
- The close-ups are `outside`, `desk`, `room`, `rose`, `cocoa`, `berrycocoa` and `mail`. Append `tall` to the shot name for portrait variants. The book lettering uses Georgia Bold on Windows.
- Use `keeper` and `pip` for the transparent cast portraits. The story illustrations are `star`, `friend` and `home`.

To rebuild the live character, run `blender -b --disable-autoexec blender/models/Silver-Meadow.blend --python-exit-code 1 -P blender/scripts/export.py` followed by `bun run build:canvas`. This writes `web/assets/models/keeper.glb`. The export bakes coat colors and short-range shading and leaves out strand hair.

The generated game embeds the Three.js license. Both pages carry the Fraunces and Nunito licenses.
