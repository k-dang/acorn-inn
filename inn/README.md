# The Little Acorn Inn

Open `Acorn-Inn.html` for the design canvas or `First-Stay.html` to play. Keep the two files together so the links work. Neither page needs a server. Each contains its own artwork and fonts.

The playable stay follows Pip through the lobby and attic. Two real tasks earn two acorns. Spend one on a reading lamp and the other on cocoa. Open the letter in the morning and select the book in the guestbook to read all three pages. Select Explore the hotel to keep playing. Pip’s two tasks count toward the bakery at five. Another room opens every three tasks up to the observatory at twenty. Visit each envelope to read a note and buy a wearable souvenir for two acorns. Spending never delays restoration.

Task names and the unfinished prologue use session storage. After Pip’s stay, the browser stores the task count, room, lamp, wardrobe and worn item in local storage. Reopen the same file in the same browser profile to resume. Storage for local files varies by browser. Without storage, play lasts until reload.

## Rebuild

From the folder containing `package.json`, use Node, npm and Bun. Prepared art is included. Blender is only needed to change the character export or the rendered scenes.

```sh
npm ci
bun inn/build.mjs
```

The build writes both HTML files in that folder. The optional check uses Playwright’s Chromium browser. Install it with `npx playwright-core install chromium` if needed, then run `node inn/check.mjs`. The check plays through both lamps offline, reverses task order and verifies the illustrated reward, bakery unlock, wardrobe save and replay.

| File | What to edit |
| --- | --- |
| `inn/src/vision.html` | Project canvas, connections, design notes, room comparison and portrait layout |
| `inn/src/pan.js` | Crop, zoom, pan, pinch and focus behavior |
| `inn/src/play.html` | Tasks, spending, dialogue, guestbook, sound and session state |
| `inn/wings.json` | Room order, thresholds, notes and souvenirs shared by both pages |
| `inn/src/hotel.js` | Hotel directory, wardrobe, ongoing quests and local save |
| `inn/src/engine.js` | Room projection, markers, movement, lighting and character animation |
| `inn/art/` | Embedded WebP images, keeper GLB and licensed fonts |
| `inn/export.py` | Game mesh export from the Silver collection |
| `inn/scenes.py` | Blender sets, lighting, cameras, Pip and the picture book |

## Re-render a scene

The supplied scripts ran with Blender 5.2 and OptiX on Windows. Run them in background mode from the project root. The following example rebuilds the walkable lobby. Replace `blender` with the path to the executable if necessary.

```sh
blender -b --factory-startup --python-exit-code 1 -P inn/scenes.py -- lobby final
ffmpeg -y -i .temp/inn/lobby.png -c:v libwebp -q:v 91 inn/art/lobby.webp
bun inn/build.mjs
```

- The overhead plates are `lobby`, `off`, `gold`, `berry`, `bakery`, `baths`, `hollow`, `tea`, `snow` and `moon`. Keep `playcam()` and the engine’s 37° orthographic projection in sync.
- The close-ups are `outside`, `desk`, `room`, `rose`, `cocoa`, `berrycocoa` and `mail`. Append `tall` to the shot name for portrait variants. The book lettering uses Georgia Bold on Windows.
- Use `keeper` and `pip` for the transparent cast portraits. The story illustrations are `star`, `friend` and `home`.
- The board’s `phone`, `quests`, `frontplay`, `atticplay` and `litplay` images are captures of the prototype. Refresh them when the visible game interface changes.

To rebuild the live character, run `blender -b --disable-autoexec Silver-Meadow.blend --python-exit-code 1 -P inn/export.py` followed by `bun inn/build.mjs`. This writes `inn/art/keeper.glb`. The export bakes coat colors and short-range shading and leaves out strand hair.

The generated game embeds the Three.js license. Both pages carry the Fraunces and Nunito licenses.
