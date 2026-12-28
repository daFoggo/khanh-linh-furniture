# Khánh Linh

Website nội thất. Khách xem hàng và hỏi qua Zalo; chủ shop và nhân viên tự sửa nội dung. Phạm vi bản 1: [spec](docs/sdlc/2026-12-28-ban-1/spec.md). Bản thiết kế mẫu: [prototype](prototype/README.md).

It is built on [tanstart-kit](https://github.com/daFoggo/tanstart-kit): [how to bring a fix in](docs/kit.md).

TanStack Start monorepo: `apps/web` (site and sign-in), `apps/dashboard` (second app under `/dashboard`), `packages/ui` (shared shadcn/ui components), `packages/db` (Postgres: products, accounts, photos), `packages/auth` (the session and the guards) and `packages/core` (shared errors, requests, forms and theme).

Requires Node.js 26, pnpm and Docker for the database. `.nvmrc` names the major that CI and production run; an older one is refused. npm and yarn are not supported.

```bash
pnpm install
cp apps/web/.env.example apps/web/.env.local
cp apps/web/.env.local apps/dashboard/.env.local
cp packages/db/.env.example packages/db/.env
docker compose up -d --wait              # Postgres
pnpm --filter @workspace/db migrate
pnpm --filter @workspace/db create-owner <email> # prints the password once
pnpm dev      # http://localhost:3000 and /dashboard
pnpm check    # format, lint, types (`pnpm fix` repairs what it can)
pnpm test     # unit tests, cached
pnpm test:e2e # Playwright against a production build
pnpm knip     # unused files, exports and dependencies
pnpm build    # cached
pnpm graph impact <file> # what depends on a file, needs uv
```

[Vite+](https://viteplus.dev/guide/) runs all of it except Playwright and Knip. Lint, format and staged-file rules live in the root `vite.config.ts`; app plugins live in `apps/web/vite.config.ts`. Git hooks are in `.vite-hooks`; commit messages follow Conventional Commits.

The first e2e run needs a browser: `pnpm --filter web exec playwright install chromium`.

## Structure

Code is split by feature, and lint enforces the boundaries. The [guides](docs/README.md) say how to add a feature, load data, protect it and test it.

## Agent skills

Skills live in `.agents/skills`, which Codex and Antigravity read. Claude Code reads `.claude/skills`, which holds one relative symlink per skill, so edit only `.agents/skills` and add a link with each new skill. `skills-lock.json` records where the copied ones come from.

Add a skill from its owner at the repository root. The command writes the files and the entry in `skills-lock.json`; never write its `commit` or `computedHash` by hand:

```bash
pnpm dlx skills add <owner>/<repo> --skill <name> --agent codex --yes
ln -s ../../.agents/skills/<name> .claude/skills/<name> # Git Bash on Windows: MSYS=winsymlinks:nativestrict ln -s …
```

`--agent codex` keeps it out of `.claude/skills`, where it would make an absolute link on Windows. Add the license of a new owner to `.agents/skills/LICENSES.md`.

On Windows, turn on Developer Mode and clone with symlinks, or Claude Code finds no skills:

```bash
git clone -c core.symlinks=true https://github.com/daFoggo/khanh-linh-furniture.git
```

## Required: the sdlc plugin

Every change made with an agent follows the [sdlc process](https://github.com/daFoggo/ai-native-sdlc). Install its plugin once per machine, for each tool you use:

```bash
# Claude Code
claude plugin marketplace add daFoggo/ai-native-sdlc
claude plugin install sdlc@ai-native-sdlc --scope user

# Codex, then trust its hooks with /hooks
codex plugin marketplace add daFoggo/ai-native-sdlc
codex plugin add sdlc@ai-native-sdlc

# Antigravity
agy plugin install https://github.com/daFoggo/ai-native-sdlc
```

Start Claude Code at the repository root: a session started in a subfolder loads neither the plugin nor this check. Until the plugin is installed, Claude Code and Antigravity refuse to edit files here. Codex only reads the rule in `AGENTS.md`.

Whatever tool made it, a commit that changes code, lint rules, hooks or CI must include its `docs/sdlc/<date>-<slug>/review.md`. The commit hook and CI refuse it otherwise. Two trailers cover the other cases: `Sdlc-Review: <path>` cites a review that is already committed, and `Sdlc-Lane: S` marks a change with no new logic. A new page always needs a review. Merges and `git revert` pass. [What a record must hold](docs/sdlc/README.md).

## Environment variables

`apps/web/.env.example` lists them all. When a required one is missing or invalid, every request fails with status 500 and the log names it. Add each `VITE_*` variable to `apps/web/src/env.ts`, which validates it at startup. [Where a secret goes](docs/project-structure.md#secrets). Never give one the `VITE_` prefix.

## Languages and theme

English is at `/`, Vietnamese at `/vi`. Text is in the `messages` folder of each app, and in the one of `packages/core` when both apps say the same. The landing page, the sign-in page and the dashboard's sidebar switch the language and the theme. [How it works](docs/language-and-search.md).

## Sign-in

Everything under `/dashboard` needs an account. Owners add people there; `create-owner` makes the first one. [How it works](docs/auth.md).

## Deploy

[Nitro](https://nitro.build/) builds the server. Run it after `pnpm build`:

```bash
node apps/web/.output/server/index.mjs
```

Or build the [Docker image](docs/operations.md#docker-image).

## Components

`packages/ui` already holds almost every shadcn/ui component, so look there first. Add a missing one from the repository root:

```bash
pnpm dlx shadcn@latest add <name> -c packages/ui
```

Shared components go to `packages/ui/src/components`. Import them from the `ui` package:

```tsx
import { Button } from "@workspace/ui/components/button"
```
