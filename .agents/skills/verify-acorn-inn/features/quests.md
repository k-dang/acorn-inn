# Quests

Complete tasks to earn acorns.

## Sub-features

Create, edit, delete and finish

## How to get to it (user POV)

Use Quests in the bottom bar and the checkmark on Today’s quest.

## Driving it with Playwright

On a fresh mobile visit, choose **Become the innkeeper → Get ready for Fable → Write my own quest**. Set Water the herbs. Reload and confirm the chosen quest is still there with zero tasks completed. In the lobby use `await hud('finish')` and choose **Show Fable inside**. Check that Fable is present and the wallet has one acorn. Tap `#hud nav [data-act=quests]`, enter Lunch? in Task name and press Enter. Edit it to Tea, delete it and add the four fixture titles. Check the HUD text and stored total after each completion.

## Gotchas

The question mark must type into the field without opening help. The desktop journey skips the introduction and keeps Water the plants through the offline reload.
