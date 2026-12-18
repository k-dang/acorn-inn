# First Stay

Run `bun run build:prototype` from the repository root and open `dist/First-Stay.html`. Use `bun run test:prototype` to check both lamp choices in Chromium.

The prototype uses the room data in `web/data/wings.json` and art, fonts and keeper model in `web/assets/`. Edit the dialogue and tasks in `play.html`, the directory and wardrobe in `hotel.js`, and movement and projection in `engine.js`.

## Re-render a scene

The supplied scripts ran with Blender 5.2 and OptiX on Windows. Run them in background mode from the project root. This example rebuilds the original prototype’s lobby backdrop. Replace `blender` with the path to the executable if necessary.

```sh
blender -b --factory-startup --python-exit-code 1 -P blender/scripts/scenes.py -- lobby final
ffmpeg -y -i .temp/inn/lobby.png -c:v libwebp -q:v 91 web/assets/artwork/lobby.webp
bun run build:prototype
```

- The overhead plates are `lobby`, `off`, `gold`, `berry`, `bakery`, `baths`, `hollow`, `tea`, `snow` and `moon`. Keep `playcam()` and the engine’s 37° orthographic projection in sync.
- The close-ups are `outside`, `desk`, `room`, `rose`, `cocoa`, `berrycocoa` and `mail`. Append `tall` to the shot name for portrait variants. The book lettering uses Georgia Bold on Windows.
- Use `keeper` and `pip` for the transparent cast portraits. The story illustrations are `star`, `friend` and `home`.

To rebuild the live character, run `blender -b --disable-autoexec blender/models/Silver-Meadow.blend --python-exit-code 1 -P blender/scripts/export.py` followed by `bun run build:prototype`. This writes `web/assets/models/keeper.glb`. The export bakes coat colors and short-range shading and leaves out strand hair.

The prototype embeds the Three.js, Fraunces and Nunito licenses.
