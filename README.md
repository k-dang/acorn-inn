# The Little Acorn Inn

Play as a silver cat who runs a woodland inn. Completing real-life tasks earns acorns, welcomes new guests and opens rooms.

## Build the game

From the repository root, use Node.js, npm and Bun.

```sh
npm ci
bun meadow/build.mjs
```

Open `Little-Acorn-Inn.html` in a browser with WebGL 2. The same build creates `Acorn-Inn-Web/` for mobile installation. The [game guide](meadow/README.md) covers controls, local saves, testing, hosting and editing the models.

## Project files

- [meadow/](meadow/) contains the current Three.js game.
- [inn/](inn/README.md) contains shared artwork and room data, the design board and the earlier prototype. Run `bun inn/build.mjs` to rebuild the game, canvas and prototype. Open `Acorn-Inn.html` for the design canvas.
- [Silver-Meadow.blend](Silver-Meadow.blend) is the keeper model. [blender/](blender/) and [three/](three/) contain the character studies.
- [concepts/](concepts/) and [renders/](renders/) preserve the visual references. Open [gallery.html](gallery.html) for the original concept art.

To recreate the early Three.js character viewer, install Chromium with `npx playwright-core install chromium` if needed, then run these commands. The render script writes `Silver.html` and updates the four `renders/three-*.png` views.

```sh
bun build three/view.js --target=browser --minify --outfile=.temp/view.js
node render.mjs
```
