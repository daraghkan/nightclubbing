# Name, logo and art

The **code** in this repository is licensed under the [GNU Affero General Public License v3.0 only](LICENSE) (AGPL-3.0-only).

The following are **not** covered by that licence. They are copyright Daragh Kan, all rights reserved:

- **The name "Nightclubbing"** when used for a game, app or service, and any logo for it.
- **The app icons** in `public/icons/`, and the script that draws them, `scripts/make-icons.ts`.
- **The pixel art.** In this game the art is drawn in code, so these files are artwork, not AGPL code:
  - `src/scene/sprites.ts`: the palette, sprites and scene layout.
  - `src/scene/room.ts` and `src/scene/layout.ts`: the room and where everything stands.
  - `src/scene/clubScene.ts`: the drawing of the club, its people and its animation.
  - `src/scene/people.ts`: the people, built from layers (hair, face, clothes, shoes and accessories).
  - `src/ui/icons.ts`: the pixel icons for stats, add-ons and moments.
  - `src/ui/smallIcons.ts`: the small icons on the night HUD and the choice rows.
  - `src/scene/ownerFrames.ts`, `src/scene/owners.ts` and `src/scene/portraits.ts`: the owner sprites and the moment portraits.
  - `public/art/title-lettering.png`: the title lettering.
  - `src/ui/font5x7.ts` and `public/fonts/nightclubbing-5x7.ttf`: the game's own pixel font.
  - `src/ui/gba.ts`: the window frames, tabs and cursor.
  - `src/creator/carousel.ts`: the turning class stage.
- **Screenshots and GIFs** in `docs/screenshots/`.

## What you may do

- Read, run and change all of it, to play the game yourself or to contribute back to this repository.
- Fork the code under the AGPL. If you publish or host a fork, give it a different name and replace the art files listed above with your own.
- Post screenshots of the game to talk about it.

## What you may not do without permission

- Use the name "Nightclubbing", the icons or the art for your own game, app or service.
- Copy the art into another project.

To ask for permission, open an issue on [GitHub](https://github.com/daraghkan/nightclubbing/issues).
