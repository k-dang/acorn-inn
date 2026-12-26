# The Little Acorn Inn

Run `bun run dev` from the repository root and open http://127.0.0.1:3000 in a WebGL 2 browser with hardware acceleration. Explore the grounds, the bakery across the bridge, the inn and its guest room, Strawberry Meadow, Seashell Bay and Moonmilk Isle.

## First visit

Read Fable’s letter, then pick a real-life task or write your own. **Set my quest** puts it on the garden screen. When you’ve done it, tap the checkmark to earn your first acorn and **Show Fable inside** to meet him in the lobby.

**Skip** or Escape starts with *Water the plants*. The introduction only appears without a saved game. If you close the game before choosing or skipping, it starts again at the garden gate.

- Tap a path or building. Drag to steer. Pinch or scroll to zoom. Tap **?** beside the paw for controls. **Labels** (bottom left) toggles signs, and **Map** plans a walk to a destination. Indoor signs stay visible as you move and zoom.
- On a keyboard, press **?** for controls and **L** to toggle labels. Walk with WASD or the arrow keys, interact with E and close menus with Escape. Use + and − to zoom and 0 to reset. Turn off single-character shortcuts in **Controls** for the current session if they conflict with assistive technology.
- Open **Quests** to add, edit or prioritize a real task. A daily task comes back on the next local calendar day. Every checkmark earns an acorn.
- Your first completed task brings Fable and his suitcase to the inn. Your second lights his window, opens the attic and unlocks his storybook *Two Little Lights*. Read with Fable at the picnic lawn or change his lamp for free in the attic.
- Enter Acorn Inn and use the stairs on the left of the lobby to visit rooms. The directory elsewhere gives directions. Walk to the carpet arrows or tap them, then confirm with the prompt or E. Escape walks you to the exit. Map routes and outdoor activities also take you through the exits. Steer to interrupt the walk. The bakery and inn lobby each lead outside their own front door. Other rooms lead to the lobby.
- Five completed tasks open Strawberry Bakery. Every three more tasks restore another room, up to the observatory at twenty. Each room has a resident cat who changes the grounds and unlocks a souvenir hat. Choose the cat to chat and preview their hat, or find it in **Outfits**. Spending acorns never slows restoration.
- Look for a resident on a walk near their favourite discovery. Newly unlocked residents visit first, then take turns each time you return outside.
- **Outfits** offers six shop sets at 2, 4, 7, 10, 13 and 18 completed tasks. Each shop set or souvenir hat costs two acorns. Wear one look at a time and switch between purchases for free.

## Strawberry Meadow

At 25 completed tasks, take the path east of Strawberry Bakery or choose **Map → Meadow**. Meet Pip and mend the greenhouse. The red label marks the next available stop. **Map** shows local destinations, and **Quests** keeps track of the story even when you go home.

- At 28 tasks, untie the windmill sails to mill flour for Maple.
- At 31, fetch water from Lily Pond and water the patch.
- At 35, pick three ripe strawberries. Carry them to Maple in the bakery and share your first batch to earn the **Berry picker** outfit and recipe book.

Steer through the row with WASD, arrows or a continuous drag. Move left to water the seedlings and right to harvest. Carry the basket up and left to the bakery sign. Walk to the jam pot or the paw buns. Stir in circles or press ↑ → ↓ ← twice for jam. Knead the buns by alternating left and right three times.

Walk down the carpet to leave, follow the rings across the bridge, then carry the treat to Pip or Fable. The keeper sits down on the blanket, and your friend gets the first bite. Each pairing adds a different picnic memory. Visit the restored patch to grow another batch for free. Escape or **×** ends the current action. Completed story steps and picnic memories stay saved.

## Field notes and friends

Watch for a gold star on the grounds. Walk close and use **E** or the nearby action. Tap **Scrapbook** in the bottom toolbar to see the six illustrated clues. Pick a clue for a trail to follow on foot. All six finds are available from the first morning.

Take the **lobby stairs → Nature Gallery**. The gallery card in your Scrapbook shows progress and directions. Walk up to a station and press **E** or use the nearby action. Each first find adds a permanent exhibit. All six earn a golden acorn above the stove.

- Bake a pie with one apple or cook the season’s soup with one mushroom. Each completed Meadow picnic also packs one extra jar of jam or portion of paw buns. Visit a checked-in traveller at the guest room bell to share a treat.
- Pair a shell with sea glass from a message bottle at the aquarium. Hang up to three ornaments on the cabinet.
- Repeated fish and butterfly encounters fill the aquarium and garden, up to five of each. Earlier saves receive credit for one of each recorded find.

| Find | How to collect it | Join a resident |
| --- | --- | --- |
| Honeycrisp apple | Shake left and right twice and walk to the fallen fruit | Maple at 5 tasks |
| Sunrise scallop | Follow the shore west of Shell pier | Pearl at 8 |
| Spotted parasol | Look in the shade beyond the lanterns | Moss at 11 |
| Apricot skipper | Ready the net and follow the moving ring | Mallow at 14 |
| Ribbonfin | At the end of Shell pier, push down to cast and pull up after a bite | Fig at 17 |
| Sea-glass letter | Follow the shore east of Shell pier | Nova at 20 |

Join a resident on the grounds, in their room or from **Scrapbook → Friends**. Your answer at the end of the first walk becomes a shared memory. It changes what your friend says next time. Repeat walks are free and keep your original choice.

## Island ferry

A walk with Pearl earns the chart for **Seashell Bay**. A walk with Nova earns the chart for **Moonmilk Isle**. Head to the shore end of Shell pier or choose **Map → Island ferry**. Choose a sailing at the pier.

- At the bay, start by the shell spring. Walk onto each stone and press **E** or **Turn channel** to guide water to the flowers.
- On the isle, step onto the brightest star and follow the cat’s outline. The lit stars stay connected if you miss one.
- Walk down the dock, press Escape or use **×** to sail back. Completed puzzles stay solved. Leaving a puzzle partway through resets the unfinished route.

## Guest room

Clover writes from the bottle on the beach. Pebble writes when the tide garden blooms. Dusk writes when the sleeping cat lights up. Find each request in **Inn → Guestbook**.

Choose **Prepare the room** to select your visitor. Take the lobby stairs to the guest room, walk up to the quilt, lamp or table, and press **E** or the nearby action to cycle through three styles. Each change saves immediately. When the two requests match, ring the bell and welcome the guest. Visitors stay until you speak to them and see them off. Their thank-you notes stay in the guestbook, and you can welcome them back anytime.

## Saving progress

The paw in the upper left opens the keeper profile. Toggle chimes and check whether the browser can save progress here.

Older saves start with an empty field collection and keep their original tasks, outfit purchases, meadow progress and picnic memories. The game saves automatically in this browser under `acorn-inn/grounds-v1`. A different browser, a new location for the HTML file, a home screen app or clearing browsing data can leave you with a fresh game. In temporary mode, changes are lost when you reload or close the tab.

## Hosting and phone installation

Set up [Cloudflare Workers Builds](../README.md#cloudflare-deployment) to publish `dist/Acorn-Inn-Web/` on push. The generated `_headers` file enables immutable caching for fingerprinted files under `/assets/` when hosted at the domain root. Serve `sw.js` as JavaScript and `manifest.webmanifest` as a web manifest.

Open the directory URL on the phone, wait for the garden to load, then use the browser’s **Add to Home Screen** or **Install** option. The service worker saves the full game for offline play and reuses unchanged assets on updates. Close all game tabs to activate a pending update. Keep the URL stable for subsequent releases.

## Build and check

Run from the repository root with Bun. The supplied meshes, lighting and portraits are ready to build.

```sh
bun install --frozen-lockfile
bun check
bun test
bun run build
```

The web build writes `dist/Acorn-Inn-Web/`. Run `bun run setup:browser` once to install Chromium. Run `bun run verify` for all game checks, or `bun run test:e2e` to rebuild and repeat just the browser journey. Chromium installs the site from a temporary loopback server and verifies cache reuse across a stylesheet update. The check shuts down the server, plays offline with touch and keyboard, and checks that progress survives a reload. It also verifies that the desktop browser remembers the sound setting. Screenshots and traces stay in `dist/verification/`.

Run `bun web/scripts/capture.mjs` after `bun run build` to save sample playthrough screenshots to `dist/captures/` using a disposable browser profile.

## Editing

Run `bun run dev` and open **Dev** below the profile. **Play fully unlocked** opens the restored inn with every look owned. Choose **Rooms**, **Grounds**, **Story** or **Outfits** to inspect individual rewards. Use the arrows to cycle through a category or select the preview name to reopen the menu. Room and grounds jumps start with labels hidden. Press **L** to show them.

Choose **Dev → Play Strawberry Meadow** or open [the meadow playtest](http://127.0.0.1:3000/?play=meadow) with the dev server running. The preview starts at 35 tasks with all seven story steps still to play. **Grounds → Meadow trail** starts at the 25-task entrance and **Grounds → Harvest day** shows the restored meadow.

Choose **Grounds → Island ferry** to try either island from Shell pier with both charts. **Rooms → Guest room** starts with all three invitation letters. Choose a guest to see what to put in the room.

Preview changes are temporary. During an outing **Escape** ends the outing. Use **×** on the preview bar or press **Escape** outside a dialog or outing to return to your saved game. The production build omits the menu.

Choose **Dev → Restart progress** and confirm to replay the introduction. This permanently resets the saved quests, rewards and settings for this site in this browser, even if a preview is open.

| Area | Source |
| --- | --- |
| Welcome, first quest and Fable’s arrival | `web/src/ui/intro.ts`, `web/src/ui/intro.css`, `web/src/world/scene.ts` |
| Game rules, save validation and tasks | `web/src/game/progress.ts`, `web/src/ui/quests.ts` |
| Rooms, guests and milestones | `web/data/wings.json`, `web/src/ui/inn.ts`, `web/src/game/gifts.ts` |
| Controls, movement and camera | `web/src/world/world.ts`, `web/src/world/navigation.ts`, `web/src/world/layout.ts`, `web/src/world/scene.ts` |
| Grounds and lighting | `web/src/world/terrain.ts`, `web/src/world/river.ts`, `web/src/world/garden.ts`, `web/src/world/landmarks.ts`, `web/src/world/light.ts` |
| Strawberry Meadow | `web/src/game/meadow.ts`, `web/src/world/meadow-layout.ts`, `web/src/world/meadow-landmarks.ts`, `web/src/world/meadow.ts`, `web/src/ui/meadow.ts` |
| Meadow harvest and picnic | `web/src/picnic.ts`, `web/src/ui/picnic.css`, `web/src/game/progress.ts` |
| Discoveries and friendships | `web/src/game/album.ts`, `web/src/forage.ts`, `web/src/world/treasures.ts`, `web/src/ui/album.ts` |
| Decorating and guest stays | `web/src/adventures.ts`, `web/src/world/guest-room.ts`, `web/src/world/hotel.ts` |
| Island travel and puzzles | `web/src/voyage.ts`, `web/src/world/island-layout.ts`, `web/src/world/islands.ts`, `web/src/world/puzzles.ts` |
| Room models, lights and interactions | `web/src/world/interior.ts`, `web/src/world/suites.ts`, `web/src/world/hotel.ts` |
| Cat and accessories | `blender/models/Silver-Meadow.blend`, `blender/scripts/keeper_face.py`, `web/src/characters/keeper.ts`, `web/src/characters/wardrobe.ts`, `web/data/outfits.json` |
| Residents, Fable and visiting guests | `blender/scripts/residents.py`, `web/src/characters/residents.ts`, `web/src/characters/fable.ts`, `web/src/world/guest-room.ts`, `web/data/wings.json` |
| Interface | `web/src/main.ts`, `web/src/ui/hud.ts`, `web/src/ui/icons.ts`, `web/src/ui/map.ts` and the CSS files |

After changing the inn or bakery geometry, run `bun web/scripts/bake-landmarks.mjs` to refresh the ambient shading. After changing the keeper or outfits, run `bun web/scripts/portraits.mjs` to update portraits and app icons. Rebuild the game after either step.

Run `blender -b --factory-startup --python-exit-code 1 -P blender/scripts/residents.py` to rebuild both `blender/models/Residents.blend` and `web/assets/models/residents.glb`. Append `-- portraits` to render all eleven characters into `dist/residents/`. After changing Pip, convert `dist/residents/Pip.png` to `web/assets/artwork/pip.webp`. For a resident shown in a room, rerender that room with the scene script below.

To re-export the keeper from Blender, run `blender -b --disable-autoexec blender/models/Silver-Meadow.blend --python-exit-code 1 -P blender/scripts/export.py` before regenerating the portraits. The optional Cycles scene script in `blender/scripts/scenes.py` uses OptiX. For example, `blender -b --factory-startup --python-exit-code 1 -P blender/scripts/scenes.py -- lobby final` renders `.temp/inn/lobby.png`. Convert it to `web/assets/artwork/lobby.webp` to update that scene.

The build embeds the Three.js, Nunito and Fraunces licenses. The bundled Nunito has a heavier default so the interface stays readable on browsers that ignore variable weights. It was made from `web/assets/fonts/nunito.woff2` with `fonttools varLib.instancer web/assets/fonts/nunito.woff2 wght=700:850:1000 -o web/assets/fonts/nunito-game.woff2`.
