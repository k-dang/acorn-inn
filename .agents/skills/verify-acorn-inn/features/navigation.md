# Navigation and controls

Walk between the grounds and interiors.

## Sub-features

Map walks, keyboard shortcuts, lobby exits

## How to get to it (user POV)

Open Map or walk with the arrow keys. Open Controls with ? or the help button.

## Driving it with Playwright

Use `await hud('map')` then `await tap('[data-go=inn]')`. Wait for `[data-place=stairs]`. Use the lobby runner and Go outside. Check the canvas name returns to Inn grounds.

## Gotchas

The runner tap is specific to the 390 × 844 viewport.
