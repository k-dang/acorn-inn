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
