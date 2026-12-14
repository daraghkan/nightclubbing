# Online hottest clubs: plan

Status: all five steps are built (2026-12-14): guest accounts and synced saves, the online board, email-link sign-in, invite rewards, and the shared street with visits. Sign-in emails wait for an email provider. Server setup and routes: `docs/server-setup.md`.

## What exists today

- **A server with guest accounts.** Cloudflare Pages Functions in `functions/` and a D1 database. On first launch the game makes a guest account in the background: an account id plus a device secret, kept in the browser under `nightclubbing:account`. No name or email is asked for. Online features stay off until the owner binds the database (`docs/server-setup.md`).
- **Each save slot is a club on the server.** Saves upload a little after each save, when the game is put away and when the phone comes back online (`src/online/sync.ts`). The club id for each slot is kept under `nightclubbing:sync`. Offline play is unchanged.
- **Checked numbers.** Beside each save the server keeps nights, credibility and club tier, capped by what real play allows (`check` in `functions/_lib/clubs.ts`). These are what the board and invite rewards will use.
- **The board is online when the server is.** `GET /api/board` returns the 20 hottest player clubs by server heat. The game (`src/hottest.ts`, `src/online/board.ts`) shows them with your club, and made-up rivals fill the board up to ten clubs. Your own row uses the heat on your phone. Offline, or with no server, the board is rivals only, as before.
- **The free entry pass** (`src/share/pass.ts`) shares the game link with your invite code, `?invite=<code>`, once the server has given one.

## Why checked numbers

A server that takes a score from a browser cannot tell a real score from a typed one. The first plan had an unchecked board first, then sanity limits, then the server replaying each night. Accounts came first instead, with the sanity limits built in: the server caps how fast nights, credibility and tier can grow, so typed-in numbers and the tester tools cannot top the board. The night itself is still played in the browser. Replaying each night's choices on the server is the stronger fix, and stays an option if cheating becomes a problem.

Rival clubs stay on the board until there are enough real players to fill it, so a new street never looks empty.

## Next steps, one pull request each

1. **Done: server, guest accounts, save sync, checked numbers, privacy page** (`public/privacy.html`).
2. **Done: server board.** Heat from the checked numbers with the shared formula (`src/data/heat.ts`), tier gated by checked nights, a word-list filter on public names.
3. **Done: email-link sign-in.** Account on the title screen. A one-use link moves the account's clubs to another phone. Sending needs an email provider (`docs/server-setup.md`).
4. **Done: invite rewards.** Invite code in the pass link; $300 each after the friend's first checked night, $1,500 each and the friends-only Afterparty decor at five (and a day). Limits in `docs/server-setup.md`.
5. **Done: shared street and visits.** Your street on the start screen: friends' clubs (from invites or added by code), then the hottest nearby. Visit to see the club; a tip once a day gives them $100 and +1 credibility and you $50. Limits in `docs/server-setup.md`.

## Decisions for the owner

- Which email provider sends sign-in links (`docs/server-setup.md`).

- Whether pull request previews share the live database or get their own (`docs/server-setup.md`, step 3).
- Whether the short word list for club names (`functions/_lib/names.ts`) is enough, or names should be picked from a list.
- Whether the board is global or one street per city.
