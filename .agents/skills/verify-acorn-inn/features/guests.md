# Guests and rewards

Welcome Fable and unlock Maple’s bakery.

## Sub-features

Story, lamp, souvenir and clothing purchases

## How to get to it (user POV)

Visit Fable through Inn or the picnic lawn. Use Map for Strawberry Bakery. Open Outfits for purchased looks.

## Driving it with Playwright

At two tasks use `await hud('inn')`, `await cmd('stay')` and `await cmd('book:0')`. Check the book. At five use Map then `[data-go=bakery]`. Tap `[data-place=souvenir]` and choose `wear:bakery`. Check three acorns remain and the look survives reload. Visit the resident and check Maple.

## Gotchas

The bakery is separate from the hotel room count.

## Strawberry Meadow

Use the same offline mobile game after the five-task profile. Choose **Map → Meadow** to see the locked trail. Earn tasks through the quest book, including the pending picnic task. At 25, meet Pip and repair the greenhouse. Check that the mill stays tied until 28. Restart the mill, reload, and check the saved progress before continuing.

At 31 tasks, use the local meadow map to fetch water from Lily Pond and water the patch. At 35, choose the large red berries. Try a small green one first and check the hint. Bring the basket to Maple in Strawberry Bakery, bake, and wear the Berry picker outfit. Check that the gift leaves 31 acorns after the two earlier purchases. Reload and read the recipes at the picnic lawn. Revisit the meadow to check the restored scenery and press Escape to return home.

Use the Dev playtest only for visual inspection and alternative routes. It starts with the task requirements satisfied and discards preview changes.
