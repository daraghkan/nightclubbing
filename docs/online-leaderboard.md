# Online hottest clubs: plan

Status: proposed, not built. The board in the game today ranks your club against made-up rival clubs (`src/hottest.ts`). This plan puts real players on it.

## The problem to solve first

Every club lives only in its own browser. A server that accepts a score from a browser cannot tell a real score from a typed one: anyone can open the developer tools and send "credibility 100". So an online board before accounts is a board anyone can top.

## Phases

1. **Read-only board with honest labels (small).** A Cloudflare Pages Function (`functions/api/board.ts`) and a Cloudflare D1 table `clubs (id, club_name, heat, nights, updated_at)`. The game sends its heat after each night with a random club id kept in the browser. The board shows the top 20 and your place, marked "unchecked scores". Names are filtered for length and a word list. Cost: free tier. Risk: fake scores, so it is a toy until phase 3.
2. **Rate limits and sanity checks (small).** One score per club id an hour; heat can rise by at most the most a single night can add; club ids older than 30 days with no score drop off. This stops casual cheating, not a determined player.
3. **Accounts and server-held state (large, already on the backlog).** The server keeps each club's state and plays each night's choices itself, so the score is the server's own. Then the board can drop the "unchecked" label, reset weekly ("Weekly street rankings") and show friends' clubs.

Rival clubs stay on the board until there are enough real players to fill it, so a new street never looks empty.

## Decisions for the owner

- Ship phase 1 as a toy, or wait for accounts and go straight to phase 3.
- Which club names are allowed (any text, or picked from a list).
- Whether the board is global or one street per city.
