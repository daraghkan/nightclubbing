| Summary | Instructions & Context | Urgency | Effort | Impact | Risk | Status |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| Connect Cloudflare Pages to GitHub | Owner step: Wrangler is signed out and Pages needs a browser to link GitHub. Steps in the release report. Build command `pnpm build`, output `dist`, branch `main`. | 9 | 1 | 9 | 1 | Open |
| Play-test and tune one night | Owner plays several nights on a phone. Adjust numbers in `src/data/moments.ts` (`TUNING` and effects). A random-choice simulation gives about $900 a night and a 14% shutdown rate. | 8 | 2 | 8 | 1 | Open |
| Club add-ons catalogue | Owner list (rooms, gear, staff, bar and food, looks, bigger unlocks) on top of the six upgrades, all in `src/data/upgrades.ts`, with moments they unlock or block. | 8 | 6 | 9 | 3 | In progress |
| Pre-night choices: music and door policy | Draft says you pick the music and set door policy. Add one or two choices before the first moment that shift odds and crowd for the night. | 6 | 3 | 7 | 2 | Open |
| Expand the moment pool | 21 moments now. Add more, plus chained moments (a choice that sets up a later moment) so nights feel less samey. | 6 | 3 | 7 | 1 | Open |
| Real-time rhythm: staff and stock reset | Staff and stock refill over real time so a few short visits a day is the rhythm. Earnings while away are capped. | 5 | 5 | 7 | 4 | Open |
| Accounts and server-held game state | Email-link sign-in or an upgradable guest account. Server holds the real state and checks every action, so players cannot cheat. Needed before any multiplayer. | 4 | 8 | 9 | 6 | Open |
| Shared street with computer-run rival clubs | Every player's club sits on a street. Solo players see computer-run rivals so the street never feels empty. Depends on accounts. | 4 | 7 | 8 | 5 | Open |
| Invite link and milestone rewards | Share link lands the friend in the game linked to you. Small gift for both when they open their club, better reward at a milestone (five nights). No reward at sign-up. Depends on accounts. | 4 | 5 | 8 | 4 | Open |
| More scene reactions | The pixel club reacts to 5 moments (`MOMENT_REACTIONS` in `src/scene/clubScene.ts`). Add more: spill, hens party, influencer flash, birthday cake, surprise guest. Also show the outcome on the result screen (for example the DJ arriving). | 4 | 2 | 5 | 1 | Open |
| Visit a friend's club | Party at a friend's club: it gives them credibility and you a small reward. Nothing a friend does can hurt your club. Depends on accounts. | 3 | 5 | 7 | 3 | Open |
| Send guests to a friend | When your club is full, send overflow guests to a friend's club. Depends on accounts. | 3 | 4 | 6 | 3 | Open |
| Weekly street rankings | Rankings reset weekly so new players can still win a week. Depends on accounts. | 3 | 4 | 6 | 3 | Open |
| Remove or lock down the tester tools | `?tester=1` turns on a panel that sets cash and credibility, in production builds too. Remove it, or limit it to admin accounts, once accounts and server-held state exist. | 3 | 1 | 5 | 2 | Open |
| Trim the scene palette | The 16-bit scene uses about 100 fixed colours (`src/scene/sprites.ts`), above the 32 to 64 aimed for. Merge near-duplicate shades and ramp highlights if a tighter retro look is wanted. | 2 | 2 | 3 | 1 | Open |
| Fill the side gaps beside the scene | The scene scales by whole device pixels, so at 390 px wide it is 360 px wide with 15 px gaps each side, filled with a dark gradient. Draw extra wall and street into those gaps, or widen the canvas on wider phones. | 2 | 2 | 3 | 1 | Open |
| Crews and shared weekly goals | Optional small groups working on a shared goal, such as a street festival. Later. | 2 | 7 | 6 | 5 | Open |
| Sound and music | Light ambient club loop and tap sounds, with a mute toggle. | 2 | 3 | 5 | 1 | Open |
| Offline play | Optional service worker so the installed app opens offline. Must not serve an old build after a redeploy. | 2 | 2 | 4 | 3 | Open |
