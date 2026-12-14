# Online hottest clubs: plan

Status: not built. Player accounts and a server were approved as the next job (2026-12-14), so the online board comes with them (phase 3), and phases 1 and 2 are only needed if real players should see each other sooner.

## What exists today

- **No server and no stored scores.** The board in the game (`src/hottest.ts`) ranks your club against nine made-up rival clubs. Your heat is worked out from your save each time the board opens; the rivals' heat is worked out from your night count. Nothing is sent anywhere.
- **No player id.** A club is a save slot in the browser's local storage (`nightclubbing:slot:1` to `3`, `src/storage.ts`). The same person on another phone, or after clearing site data, is a new club.
- **The free entry pass** (`src/share/pass.ts`) shares the plain game link, `https://nightclubbing.pages.dev/`. It carries no club, owner or player id, so the game cannot tell who invited whom yet.

## The problem to solve first

Every club lives only in its own browser. A server that accepts a score from a browser cannot tell a real score from a typed one: anyone can open the developer tools and send "credibility 100". So an online board before accounts is a board anyone can top.

## Phases

1. **Read-only board with honest labels (small).** A Cloudflare Pages Function (`functions/api/board.ts`) and a Cloudflare D1 table `clubs (id, club_name, heat, nights, updated_at)`. The game sends its heat after each night with a random club id kept in the browser. The board shows the top 20 and your place, marked "unchecked scores". Names are filtered for length and a word list. Cost: free tier. Risk: fake scores, so it is a toy until phase 3.
2. **Rate limits and sanity checks (small).** One score per club id an hour; heat can rise by at most the most a single night can add; club ids older than 30 days with no score drop off. This stops casual cheating, not a determined player.
3. **Accounts and server-held state (large, already on the backlog).** The server keeps each club's state and plays each night's choices itself, so the score is the server's own. Then the board can drop the "unchecked" label, reset weekly ("Weekly street rankings") and show friends' clubs.

Rival clubs stay on the board until there are enough real players to fill it, so a new street never looks empty.

## For the accounts job

- Give each club a server id, and add it to the pass link (for example `?invite=<id>`) so invite rewards can find the friend who sent it.
- Move heat into the server's own record of each night, with the same formula as `playerHeat` in `src/hottest.ts`.
- Keep the rivals as filler until a street has enough real clubs.

## Decisions for the owner

- Whether phase 1 (an unchecked board) is worth shipping before accounts.
- Which club names are allowed (any text, or picked from a list).
- Whether the board is global or one street per city.
