# Transfer a save

Move progress to the portable desktop game.

## Sub-features

Download, confirm import and reload

## How to get to it (user POV)

Open the paw profile and choose Export save. Open the same menu on desktop and choose Import save.

## Driving it with Playwright

Leave Pack the picnic unfinished. Wait for download during `await cmd('export')`. Compare its JSON with `await stored()`. In a fresh offline context open the file URL, confirm zero tasks, select the download through the file chooser and click Import. After reload check the pending quest on the HUD, five completions, two looks, one acorn and full save equality.

## Gotchas

Only use the generated fixture. Import replaces the destination save.
