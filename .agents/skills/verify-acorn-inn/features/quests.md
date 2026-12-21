# Quests

Complete tasks to earn acorns.

## Sub-features

Create, edit, delete and finish

## How to get to it (user POV)

Use Quests in the bottom bar and the checkmark on Today’s quest.

## Driving it with Playwright

Use `await hud('finish')` for Water the plants. Tap `#hud nav [data-act=quests]`, enter Lunch? in Task name and press Enter. Edit it to Tea, delete it and add the four fixture titles. Check the HUD text and stored total after each completion.

## Gotchas

The question mark must type into the field without opening help.
