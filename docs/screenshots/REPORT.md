# 16-bit club scene: report

> Written before the public release. The commit hashes below are from the private prototype branch and are not in this repository's history; that work is in the first `feat:` commit on `main`.

Branch `feat-one-night-prototype`. Commits:

- `adea8dc` feat: redraw the club scene in a 16-bit style with a readable dance floor
- `0ec25bb` feat: give the club scene most of the screen with a slim HUD and bottom panel
- `9ca3fdc` fix: only allow the scene test links in development builds
- plus a docs commit with this report, the screenshots, `README.md`, `changelog.md` and `todo.md`

The Tailscale preview on port 4173 returns 200 and serves the latest build (the served `index.html` names the same script as `dist/index.html`).

## What changed

- **Resolution.** The canvas is 180 x 260, up from 160 x 72. It scales by whole device pixels: 2 CSS px per scene pixel on 360 to 390 px wide phones, 2.33 at 430 px wide.
- **Art.**
  - Dithered gradients on the ceiling, walls, floorboards and footpath.
  - A dance floor drawn in perspective, with shaded tiles.
  - An LED wall behind the DJ, speaker stacks, a mirror ball, a neon cocktail sign, a bar with shelves of bottles, a velvet lounge, and a brick front ledge with a doorway.
  - The street has a rope line, a bouncer in shades and a police car.
- **People.** They are 16 x 28 and built from heads, torsos and legs:
  - 3 hair styles, 4 skin tones, 7 shirts and 3 pants, each with shade and highlight.
  - 6 poses: idle, arms up, point, clap, arms crossed, shaking a cocktail.
  - 3 leg positions.
- **Palette.** About 100 fixed colours. That is above the 32 to 64 aimed for: most of the extra are shade and highlight steps on people. A `todo.md` row covers trimming it.
- **Packed floor.** Up to 16 dancers stand in four staggered rows. No dancer stands directly behind another, and everyone is drawn back to front, so a full floor shows separate people. Dancers walk in through the door and file out one by one.
- **Speed.**
  - The still parts of the room are drawn once.
  - Each person frame is drawn once per look and pose, then reused.
  - Drawing is capped at 30 fps; measured at 30 draws a second on the preview build.
- **Always animated.** The scene animates on every screen, the summary included, and also when the phone has Reduce Motion turned on. With Reduce Motion, the police lights and the power flicker flash slowly instead of strobing. Measured at 30 draws a second on the start, night and summary screens, with and without Reduce Motion.
- **Test links.** `?scene=` and `?moment=` only work under `pnpm dev`. On the preview build, `?scene=raid&moment=fight` opens the normal start screen, and the preset names are not in the built script.

All reactions are kept:

- **Crowd:** the number of dancers.
- **Credibility:** in four light bands, it sets the brightness, the tile colours, the beams, the LED wall patterns and the sparkles.
- **Queue:** its length, up to 6 people.
- **Beat:** dancers bob and change poses, tiles cycle, the DJ nods, the speakers pump and the bartender shakes cocktails.
- **Risk 70 or more:** police lights, with a police car at the kerb.
- **Shutdown:** lights out, an officer at the door, and the crowd walks out.
- **Closing at 3 am:** house lights up.
- **Moments:**
  - DJ late: the booth is empty and the music stops.
  - Fight: a dust cloud appears and the dancers nearby back off.
  - Power flicker: the lights stutter.
  - Police walk-through: an officer and police lights at the door.
  - At capacity: the queue is full.

## Layout

The layout is the scene on top and a panel underneath:

- **The scene** runs edge to edge, sits at the bottom of its box, and fills the space the panel leaves. On short screens the top of the scene is cut off: that is only the ceiling and the lighting rig. Everything that matters sits in the bottom 200 rows.
- **The HUD** is one slim bar (about 36 px) laid over the top of the scene. It shows the clock, cash, credibility, crowd and a risk bar, with the night's progress as a thin line along its bottom edge.
- **The bottom panel** holds the moment title and text, and the choices. Each choice is 46 px tall, with the gamble odds on the same line. The result screen uses the same panel: the picked choice, the outcome, chips for the changes and bar takings in one row, a one-line shutdown notice, and the button.
- **The panel has a fixed minimum height (250 px).** So the club does not jump in size when you tap from a moment to its result.

Why this layout:

- An overlay panel on top of the scene would hide the dance floor and the door, where most of the reactions happen.
- Putting the panel under the scene keeps the choices in thumb reach at the bottom of the screen.

The start screen puts the neon sign over the top of the scene, with the ledger and the Open button underneath. The summary screen does the same, with the scene capped at 56% of the height and the highlights scrolling below.

## Checks

For each of 21 moments, with and without the raid preset, the script checked the moment screen and the result of every choice: 152 screens per size. It asserted:

- the page does not scroll,
- the last button ends on screen,
- every button is at least 44 px tall,
- the scene is at least 60% of the height.

Results:

| Size | Scene share | Failures |
| :--- | :---: | :---: |
| 360 x 640 | 61% | 0 |
| 375 x 667 | 62.5% | 0 |
| 390 x 844 | 62% | 0 |
| 430 x 932 | 65% | 0 |

The scene is the same size on every screen at a given size. The start screen matches the night screens. The summary screen is 56% and scrolls, by design.

## Screenshots

All are in `docs/screenshots/`. Each comes in two sizes: 360 x 640 at 2x and 390 x 844 at 3x.

- `night-quiet-*.png`: low crowd and low credibility.
- `night-packed-*.png`: full floor, top light band.
- `night-heat-*.png`: risk 88, police lights and car.
- `moment-fight-*.png`: the fight reaction on a full floor.
- `result-shutdown-*.png`: the result screen after a police shutdown.
- `summary-*.png`: the summary after a normal close, with house lights up.
- `start-*.png`: the start screen.
- `scene-packed.gif`: the packed floor animating, about 4 seconds.

The old 8-bit screenshots are kept in `docs/screenshots/8bit/` for comparison.

## What I'd change next

1. **Trim the palette** to about 64 colours, if a stricter console look is wanted.
2. **Fill the side gaps.** At 390 px wide the scene is 360 px wide, with 15 px of dark gradient each side. The canvas could grow wider on wider phones.
3. **Add more reactions**, now there is room for them: spill, hens party, influencer flash, birthday cake. Show outcomes on the result screen too, such as the DJ arriving. This is an existing `todo.md` row.
4. **Fix the walk-out route.** People leaving after a shutdown walk behind the police car at the kerb. A route to the left, past the queue, would read better.
