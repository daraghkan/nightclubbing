# Online hottest clubs: plan

Status: the server foundation is built (guest accounts and synced saves, 2026-12-14). The board still ranks against made-up rivals; server-recorded heat is the next step. Server setup and routes: `docs/server-setup.md`.

## What exists today

- **A server with guest accounts.** Cloudflare Pages Functions in `functions/` and a D1 database. On first launch the game makes a guest account in the background: an account id plus a device secret, kept in the browser under `nightclubbing:account`. No name or email is asked for. Online features stay off until the owner binds the database (`docs/server-setup.md`).
- **Each save slot is a club on the server.** Saves upload a little after each save, when the game is put away and when the phone comes back online (`src/online/sync.ts`). The club id for each slot is kept under `nightclubbing:sync`. Offline play is unchanged.
- **Checked numbers.** Beside each save the server keeps nights, credibility and club tier, capped by what real play allows (`check` in `functions/_lib/clubs.ts`). These are what the board and invite rewards will use.
- **The board is still local.** `src/hottest.ts` ranks your club against nine made-up rivals, with heat worked out in the browser.
- **The free entry pass** (`src/share/pass.ts`) still shares the plain game link with no invite id.

## Why checked numbers

A server that takes a score from a browser cannot tell a real score from a typed one. The first plan had an unchecked board first, then sanity limits, then the server replaying each night. Accounts came first instead, with the sanity limits built in: the server caps how fast nights, credibility and tier can grow, so typed-in numbers and the tester tools cannot top the board. The night itself is still played in the browser. Replaying each night's choices on the server is the stronger fix, and stays an option if cheating becomes a problem.

Rival clubs stay on the board until there are enough real players to fill it, so a new street never looks empty.

## Next steps, one pull request each

1. **Done: server, guest accounts, save sync, checked numbers, privacy page** (`public/privacy.html`).
2. **Server board.** `GET /api/board` works out heat on the server from the checked numbers, with the same formula as `playerHeat` in `src/hottest.ts` (shared, not copied). Real clubs replace rivals when online; rivals fill the gaps until there are enough. Club names get a word-list filter before they show.
3. **Email-link sign-in.** Optional upgrade of the guest account so clubs move between devices. No passwords. The email sender is an interface with a stub until a provider is set up.
4. **Invite rewards.** The pass link carries the inviter's public invite code (`?invite=<code>`). A friend counts once their club has played its first night on the server; both get a small gift then, and a bigger shared reward at five checked nights. Gated by checked nights (which grow at most 20 an hour), one reward per new account, and a cap on rewards per inviter a week, so one person with many guest accounts cannot farm them.
5. **Shared street and visits.** See friends' clubs on a street, open their club scene, and leave a small tip or boost once a day. Nothing a visitor does can hurt the club.

## Decisions for the owner

- Whether pull request previews share the live database or get their own (`docs/server-setup.md`, step 3).
- Which club names are allowed (any text, or picked from a list).
- Whether the board is global or one street per city.
