# Contributing to Nightclubbing

Thanks for wanting to help. Bug reports, ideas and pull requests are all welcome.

## Before you start

- **Small fixes** (typos, bugs, layout on a phone): open a pull request.
- **Bigger changes** (new features, new moments, new art): open an issue first, so we can agree on the idea before you spend time on it.
- **Contact:** use [GitHub issues](https://github.com/daraghkan/nightclubbing/issues). Please do not put private details in an issue.

## Contributor licence agreement

Every contributor signs the [contributor licence agreement](CLA.md) (CLA) once, before their first pull request is merged.

**What it means, in short:**

- You keep the copyright in your work.
- You give Daragh Kan, who owns the project, a licence to use your contribution in any way, **including in commercial versions of the game and under licences other than the AGPL**. Daragh plans to run a paid hosted version of the game later, and the CLA makes that possible without asking every contributor again.
- You confirm the work is yours to give.

**How to sign:** when you open a pull request, a bot comments with a link to the CLA. Reply with the exact comment `I have read the CLA and I sign it`. The bot records your signature, and the check turns green. You only sign once.

If you do not want to sign, please do not send a pull request; open an issue describing the change instead.

## The name and art are not open source

The code is under the [AGPL-3.0](LICENSE). The name "Nightclubbing", the logo and icons, and the pixel art (including the art drawn in code in `src/scene/sprites.ts` and `src/scene/clubScene.ts`) are all rights reserved. See [TRADEMARKS.md](TRADEMARKS.md). You can still send changes to those files: the CLA covers them.

## Running it

```sh
pnpm install
pnpm dev      # dev server on port 5173
pnpm build    # type check and production build into dist/
```

## Style

- Australian English in text, comments and commit messages.
- Strict TypeScript: no `any`, explicit return types where it helps, errors handled, never swallowed.
- Game numbers live in data files: `src/data/moments.ts` (moments and tuning) and `src/data/upgrades.ts` (club upgrades).
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:`, `chore:`, `refactor:`).
- Pull requests should build (`pnpm build`). The Build check runs on every pull request.
