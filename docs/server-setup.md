# Game server: setup and how it works

The server is Cloudflare Pages Functions in `functions/`, with one Cloudflare D1 database. It runs on the same Pages project as the game, so there is no second service to deploy. Every route lives under `/api/`, so the game's own files never go through a Function (that keeps the free tier for real requests).

The game works without the server. Until the database is bound, every route answers `503 {"error":"no_database"}` and the game carries on with saves on the phone only.

## Owner steps in the Cloudflare dashboard

Do these once. They need the Cloudflare account that hosts the `nightclubbing` Pages project.

1. **Create the database.** Go to Storage and Databases > D1 SQL Database > Create. Name it `nightclubbing`, keep the default location, and click Create. The free plan is enough.
2. **Bind it to production.** Go to Workers and Pages > `nightclubbing` > Settings > Bindings. With the environment set to **Production**, click Add > D1 database. Set the variable name to `DB` (exactly that) and the database to `nightclubbing`. Save.
3. **Bind it to previews.** On the same page, switch the environment to **Preview** and add the same binding: `DB` to `nightclubbing`. Without it, pull request previews run with online features off.
   - Previews then share the live database. That is fine while there are few players. For a separate one, create `nightclubbing-preview` in step 1 and bind that here instead.
4. **Add the rate-limit salt.** In Settings > Variables and Secrets, click Add, choose type **Secret**, name it `RATE_LIMIT_SALT` and paste any long random text (for example from a password generator). Do it for Production and Preview. The server hashes network addresses with it to count new accounts a day; without it the salt is a fixed value from this public repo, and the hash could be reversed. The privacy page relies on this step.
5. **Redeploy.** Bindings take effect on the next deployment: Deployments > the latest production deployment > ... > Retry deployment, or merge any pull request.

There is no SQL to run. The server creates and upgrades its own tables on first use (`functions/_lib/schema.ts`).

**Check it worked:** open https://nightclubbing.pages.dev/api/health. `{"ok":true}` means the server and database are ready; `{"error":"no_database"}` means the binding is missing or the deployment is older than the binding.

The repo's `wrangler.toml` is for local testing only. It has no `pages_build_output_dir` key on purpose, so Cloudflare ignores it and the dashboard bindings stay in charge. Do not add that key unless the bindings move into the file.

## Invite rewards

Rules in `functions/_lib/invites.ts`, granted on the server when a save is checked:

- **Welcome:** when the invited friend's account has its first checked night, $300 for each of you.
- **Milestone:** at five checked nights, and at least a day after the invite, $1,500 each and the friends-only Afterparty decor.

Farming limits: rewards follow checked nights only (at most 2 plus 20 an hour per club); an account can be invited once, only while under 7 days old and before it has played; an inviter can bring at most 10 accounts a week and earns at most 5 rewards of each kind a week. The friend always gets their own reward.

## Street and visits

Rules in `functions/_lib/street.ts`. A tip gives the club $100 and +1 credibility (collected by its owner from a window on the street screen) and the visitor $50. A visitor is paid for at most 3 visits a day, a club takes at most 5 tips a day, and each visitor can tip each club once a day. Nothing a visitor does can take anything away from a club.

## Email sign-in: not switched on yet

Sign-in by email link is built, but no email provider is set up, so the Send sign-in link button says it is not switched on yet. Sending goes through one small interface, `Mailer` in `functions/_lib/mail.ts`. To switch it on, the owner picks a provider (for example Resend, Postmark or Cloudflare Email Service), adds its API key as a secret in the Pages project, and a `Mailer` for that provider is added in `mailerFor`. The sender address needs a domain the provider can send from.

Locally, `wrangler.toml` sets `EMAIL_DEV_LINKS = "1"`, so the link shows in the Account window instead of being emailed. Never set that variable in Cloudflare. The test sender also refuses to run anywhere but `localhost`, because handing links back would let anyone sign in to any email address.

## Running it locally

```sh
pnpm dev:server   # builds, then serves the game and /api on http://localhost:8788 with a local database
```

The local database lives in `.wrangler/` (ignored by git). Look inside it with `pnpm exec wrangler d1 execute nightclubbing --local --command "select * from clubs"`. Plain `pnpm dev` has no server, which the game treats as offline.

## Routes

| Route | What it does |
| :--- | :--- |
| `GET /api/health` | `{"ok":true}` when the database is ready. |
| `POST /api/account` | Makes a guest account. Returns `accountId` and `secret` once. At most 20 a day from one network. Expired counters are removed on each call. |
| `GET /api/clubs` | The account's clubs with their saves and checked numbers. |
| `PUT /api/clubs/:slot` | Saves slot 1 to 3. `clubId: null` starts a new club there; otherwise the save must be for the club already in that slot and no older than the stored one. At most 12 saves a minute per account. |
| `DELETE /api/clubs/:slot` | Removes that slot's club. |
| `GET /api/account` | This account's id and email (if linked). |
| `POST /api/sign-in/email` | Emails a one-use sign-in link for this account, valid 30 minutes. At most 3 an hour per account and 5 a day per email. Answers `503 email_unavailable` while no email provider is set up. |
| `DELETE /api/sign-in/email` | Removes the email from this account. |
| `POST /api/sign-in/verify` | Uses a link: signs this phone in to the account with that email (or links the email to the account that asked). When that is another account, returns a new device secret for it. |
| `GET /api/invite` | This account's public invite code (8 characters), made on first ask. The free entry pass link carries it as `?invite=<code>`. |
| `POST /api/invite/accept` | Records that a friend's link brought this account. Only a new account (under 7 days old, no night played, never invited) can accept; an inviter can bring at most 10 a week. |
| `GET /api/rewards` | This account's invite rewards, with the friend's club name and which side of the invite it was on. |
| `POST /api/rewards/claim` | Claims a reward once; the game adds it to the club in play. |
| `GET /api/street` | Friends' clubs (from invites or added by code), then up to 6 of the hottest other clubs, each saying whether you tipped it today. |
| `POST /api/friends` | Adds the account with this invite code as a friend, both ways. 20 a day, 100 friends at most. No rewards. |
| `GET /api/visit/:club` | What a visitor sees: public name, tier, nights, heat and the club's look (add-ons, decor, owner and crew looks). Never the owner's name or cash. |
| `POST /api/visit/:club/tip` | Leaves a tip, once a day per club (Melbourne day). |
| `GET /api/gifts?club=<id>`, `POST /api/gifts` | Tips waiting for one of your clubs, and collecting them. |
| `GET /api/board?club=<id>` | The 20 hottest clubs that have run a night and synced in the last 30 days, by server heat, with public names. With a club id, also that club's place among all of them. No account needed. |

Requests that need the account send `Authorization: Bearer <accountId>.<secret>`. The server keeps only a SHA-256 hash of the secret and compares hashes in constant time.

## Checked numbers (anti-cheat)

The save is stored as sent, so the player gets it back. Beside it the server keeps the numbers it stands behind: nights, credibility and club tier (`check` in `functions/_lib/clubs.ts`). The board and invite rewards will use only these.

- Nights never go down, and a club can have at most 2 plus 20 for every hour since it first reached the server.
- Credibility can rise by at most 30 for each night gained, plus up to 10 an hour for check-ins. It stays within 0 to 100.
- Club tier can rise by at most one more than the nights gained, and each level needs a number of checked nights first: Club 3, Superclub 10, Festival stage 25.
- A claim over the limit is capped, not refused, and catches up on later syncs, so an honest fast player loses nothing for long. A save from before accounts starts from a new club's numbers and catches up at 20 nights an hour.

Heat on the server is worked out from these checked numbers with the same formula as the game (`src/data/heat.ts`, shared by both).

Club names show on the board through a short word list (`functions/_lib/names.ts`): a name with a listed word shows as "A new club". The list leaves out words that sit inside ordinary names (Cocktail, Grape, Spice).

These stop typed-in numbers and the tester tools from topping the board. They do not stop someone who plays honestly fast, and the save itself is still worked out in the browser.

## What the game does

`src/online/` holds the browser side. On launch the game makes a guest account in the background (`identity.ts`). Every save marks its slot as changed; changes go up 20 seconds after the last save, when the game is put away, and when the phone comes back online (`sync.ts`). Account details and the slot-to-club links are kept under their own keys (`nightclubbing:account`, `nightclubbing:sync`), apart from the save slots.
