# Automatic saving

The game remembers quests, rewards and preferences when players return to the same browser and location.

## Sub-features

Pending quests, progress and sound preferences

## How to get to it (user POV)

Add a quest through Quests. Open the paw profile to check progress or toggle Sound. Reload the same page.

## Driving it with Playwright

After buying both looks, add Pack the picnic and leave it unfinished. Read `await stored()`, then call `await page.reload()` and `await ready()`. Check the quest on the HUD and compare the full stored state. Open the profile with `await hud('profile')` and check five completions, one acorn and two looks.

In the offline desktop game, open the paw profile, click Sound · Off and reload. Reopen the profile and check for Sound · On.

## Gotchas

Keep the same browser context and URL across each reload. Desktop and mobile install the same site in separate browser contexts.
