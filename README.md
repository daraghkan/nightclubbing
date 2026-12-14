<img src="public/icons/icon-192.png" alt="" width="72" height="72" align="right" />

# Nightclubbing

Run a nightclub, one night at a time. A pixel-art game for your phone's browser.

Your club opens at 10 pm and closes at 3 am. Ten moments come up during the night: a VIP at the door, a late DJ, a fight on the floor, the police walking through. Each one has two or three choices that change your cash, credibility, crowd and risk. Between nights, spend what you earned on upgrades, and watch them appear in the club.

<p>
  <img src="docs/screenshots/scene-upgraded-390x844.png" alt="A packed, fully upgraded club with lasers, a VIP lounge and a choice at the bottom" width="240" />
  <img src="docs/screenshots/upgrades-390x844.png" alt="The upgrade shop, with the club at the top and upgrades grouped by type" width="240" />
  <img src="docs/screenshots/howto-1-390x844.png" alt="The first how-to-play card over the start screen" width="240" />
</p>
<p>
  <img src="docs/screenshots/class-carousel.gif" alt="The seven owner classes turning on a round stage" width="240" />
  <img src="docs/screenshots/look-editor-clothes-390x844.png" alt="The look editor: a big dancing preview above tabs, options and colour swatches" width="240" />
  <img src="docs/screenshots/load-game-390x844.png" alt="Load game: three save slots with club, class, level, nights, cash and last played date" width="240" />
</p>

## How to play

1. **Start a new game.** Pick your owner class on the turning stage, change your look (skin, build, eyes, hair, hat, clothes, outer layer, footwear and extras), then name yourself and your club and pick its decor: warehouse, bunker, neon retro, velvet lounge, tropical or art deco. Decor is looks only, and you can change it free from the upgrade screen. Your club opens bare, with house lights and a plain floor. You stand in the club from then on, and you can change your look between nights with **Your look**. There are three save slots: **Load game** on the title screen lists them, and you can delete one there.
2. **Pick a choice for each moment.** Choices marked 🎲 are a gamble; the number is your chance of it paying off.
3. **Watch the four numbers** in the bar at the top:
   - 💵 **Cash** pays for everything, and the bar earns more the fuller the room.
   - ⭐ **Credibility** brings bigger crowds and brighter lights. It carries over between nights.
   - 👥 **Crowd** fills the bar, but going over capacity raises risk.
   - 🚨 **Risk**: if it reaches 100, the police close you down for the night and you lose credibility.
4. **Upgrade the club between nights.** Upgrades are grouped in the shop, and most show up in the club scene:
   - **Rooms and spaces:** a bigger dance floor, a VIP area, a rooftop terrace (until it rains), a second room, a smoking courtyard, a cloakroom and a chill-out room.
   - **Gear:** a starter kit of basic lighting, a light-up dance floor and an LED wall; then sound, more lighting, fog and lasers (which can set off the fire alarm), a strobe, a better DJ booth and air conditioning.
   - **Staff:** door staff, a security team that stops fights, promoters, a mixologist, a photographer and a coat check.
   - **Bar and food:** bar upgrades, a cocktail menu, bottle service, a late-night food truck and a free water station.
   - **Looks:** a neon sign and its colours, a mirror ball and bigger ones, floor tile patterns, staff outfits and a mascot. These change only how the club looks.
   - **Bigger unlocks:** grow from a bar to a club, a superclub and a festival stage; get a late licence to stay open until 5 am; start a weekly club night.

   Each one changes the numbers (capacity, bar takings, arrivals, credibility or risk), or which moments can come up. Some need another upgrade first.

5. **Pick who runs the club.** Seven owner classes: Promoter, DJ, Ex-bouncer, Bartender, Trust-fund kid, Underground raver and Influencer. Each has a strength, a weakness and five stats: Charm, Ear, Nerve, Hustle and Style. Stats change the odds on gambles ("Nerve 71%"), and some choices need a stat of 7. Every night earns XP; each level brings a perk, and levels 2, 4 and 6 open a crew slot. Crew bring a smaller share of their class's bonus. A DJ owner pays less for DJs and can play their own set. Change class between nights from Owner and crew.

Costs and effects are in `src/data/upgrades.ts`, and classes, stats, perks and XP in `src/data/classes.ts` ([docs/class-balance.md](docs/class-balance.md)). Progress is saved in your browser.

**Add it to your home screen** to play it like an app: in Safari, tap Share, then Add to Home Screen; in Chrome on Android, tap the menu, then Install app.

## Run it yourself

You need Node 22.18 or later and [pnpm](https://pnpm.io/).

```sh
pnpm install
pnpm dev                     # dev server on port 5173, open to your local network
pnpm dev:server              # the game plus its server (/api) and a local database, on port 8788
pnpm build                   # type check, then build into dist/
pnpm preview                 # serve the build on port 4173
pnpm icons                   # redraw the app icons into public/icons/
pnpm simulate-djs            # balance check for music styles and DJs
pnpm simulate-classes        # balance check for owner classes
pnpm simulate-economy        # balance check for rent and wages
```

The game's server (guest accounts and synced saves) is Cloudflare Pages Functions in `functions/` with a D1 database. Setup steps and the routes are in [docs/server-setup.md](docs/server-setup.md). The game plays the same without it.

Game data lives in these files:

- `src/data/moments.ts`: the moments, their choices and effects (with the stat each gamble uses), and the `TUNING` block.
- `src/data/upgrades.ts`: the upgrades, their costs, effects, prerequisites and how each shows in the scene.
- `src/data/classes.ts`: owner classes, stats, odds, perks, crew, XP and levels.

Test links open a night straight away, for checking the scene. They only work under `pnpm dev`:

- `?scene=quiet`, `?scene=packed`, `?scene=heat` or `?scene=raid` set the starting numbers.
- `?moment=<id>` makes that moment the first one, for example `?moment=fight`.
- `?upgrades=max` gives the club every upgrade at the top level.
- `?owner=<class id>&xp=<n>&crew=<ids>` sets the owner (ids in `src/data/classes.ts`, for example `?owner=bouncer&moment=fight` shows a stat check), and `?rpg=pick`, `owner`, `perk`, `crew` or `change` opens that owner screen.

- `?menu=slots`, `class`, `look`, `name` or `crew` opens the save slots or a character creation step.

Test links still save progress, so use a private window.

**Tester tools** work in any build, including the live site. Open the game with `?tester=1` to show a "Tester tools" button on the start and upgrade screens; it sets cash and credibility and resets progress. The browser remembers it; `?tester=0` turns it off.

**Check-in testing:** with tester mode on, the "Check in at a real club" screen also has a pretend clock (11 pm tonight, +20 minutes, real time) and a "Pretend to be at" venue picker, so check-ins can be tried outside club hours and away from a club. Real check-ins still need location over HTTPS.

### Real club check-ins

An optional bonus: between 9 pm and 5 am Melbourne time, a player at a real Melbourne nightclub can check in for credibility and a stamp. Location is read once, on the tap, and never stored; only the venue id and time are kept. Rules are in `src/checkin/rules.ts`, the screens in `src/checkin/ui.ts`, and the venue list and its licence in [docs/DATA.md](docs/DATA.md).

### The club scene

The club is drawn on a 180 x 260 canvas and scaled by whole device pixels, so it stays sharp. On short screens the ceiling is cut off first. The palette, sprites and layout are in `src/scene/sprites.ts`; drawing and animation are in `src/scene/clubScene.ts`.

## Licence

- **Code:** [GNU Affero General Public License v3.0 only](LICENSE) (AGPL-3.0-only). If you run a changed version for other people over a network, you must share your source code with them.
- **Name, logo and art: all rights reserved.** The name "Nightclubbing", the icons and the pixel art are not covered by the AGPL. The art is drawn in code, so `src/scene/sprites.ts`, `src/scene/clubScene.ts` and `scripts/make-icons.ts` are artwork, marked as such at the top of each file. See [TRADEMARKS.md](TRADEMARKS.md) for what you can and cannot do with them.

## Credits

- Font: [Fusion Pixel 8px](https://github.com/TakWolf/fusion-pixel-font) by TakWolf, Copyright 2022 TakWolf, under the [SIL Open Font License 1.1](public/fonts/FusionPixel-OFL.txt). The game ships a Latin subset, made with `scripts/make-pixel-font.py`.
- Venue data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under the Open Database Licence. See [docs/DATA.md](docs/DATA.md).

## Contributing

Contributions are welcome. Before your first pull request is merged, you sign a short [contributor licence agreement](CLA.md) by posting a comment; a bot walks you through it. It lets the project owner use your contribution in commercial versions of the game as well as under the AGPL. See [CONTRIBUTING.md](CONTRIBUTING.md).
