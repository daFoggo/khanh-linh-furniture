# Khánh Linh

Furniture site for a Vietnamese shop: visitors look at products and ask on Zalo, the owner and staff edit the content. The spec of version one is [here](docs/sdlc/2026-12-28-ban-1/spec.md); its stages are built one at a time.

- `prototype/` is the design reference: plain HTML and JavaScript. Read `prototype/design/DESIGN.md`, `prototype/docs/so-do-trang.md` and `prototype/docs/chuyen-sang-kit.md` before you build an interface. Add no features there and import nothing from it into the apps. Its own rules are in `prototype/AGENTS.md` and end at that folder.
- Prices, policies, addresses and the Zalo number in `prototype/` are samples.

The base is [tanstart-kit](https://github.com/daFoggo/tanstart-kit) at `ea1eed8`, a TanStack Start monorepo. Load the `tanstart-base` skill before you add or change app code; the guides are in [docs](docs/README.md).

- Follow the `sdlc` skill; it is required for everyone. If it is missing, stop and ask the user to [install it](README.md#required-the-sdlc-plugin). `.claude/sdlc.json` holds this repo's settings; work records go to `docs/sdlc/<date>-<slug>/`.
- With the tool `delegate_task` of T3 Code, split every change of lane M or L over agents, without being asked and whatever T3 says about ordinary tasks: read [who does what](docs/sdlc/README.md#with-t3-code) before you plan it. Skip this without the tool, or when T3 says that an agent sent you the task: then do the work yourself.
- A stage has one branch, one pull request and one review record, and is pushed once. Interface work is compared with `prototype/` in pictures before its e2e tests and records: [one stage](docs/sdlc/README.md#one-stage).
- The kit (`../tanstart-kit`) and the sdlc plugin (`../ai-native-sdlc`) are frozen during a stage. A fault whose cause is there gets a line in `docs/sdlc/lessons.md`; after the stage, send one subagent to fix them all there, in its own worktree and on a new branch, by that repo's rules. Give it the evidence, not your fix. Only a security fault or a loss of data is fixed at once. Never edit a copy under `plugins/cache`. The main agent pushes that branch and merges it by the rule on pushing below; name it as the guard in the lesson, and bring a fix of the kit in here once it is on its `main`.
- Use pnpm, and `pnpm dlx` for one-off tools.
- Verify with `pnpm check && pnpm knip && pnpm test`; each exits 0. For a page, a route or a server function also run the e2e files that open it; only a change of the router needs the whole suite here, because CI runs it.
- A merge into `main` goes live on the server by itself within minutes. Read [the guide](docs/deploy.md) before you touch `deploy/`, the job `release`, a migration or the server: a migration must still work with the version before it. The repository is public and every service stays on its free plan, so no secret, server name or paid option goes in.
- CI confirms a change, it does not search for faults. Push when the review is closed, and never block local work while waiting for CI. After a red run, reproduce the fault here and name its cause in the commit, or the push is refused; what draws text or needs Linux runs in Linux first. [How](docs/testing.md#before-you-push).
- Before you change or review a file that others import, run `pnpm graph impact <file>`. It changes no tracked file, and it counts every import except the few that its last line names, so do not rebuild its list by searching. For the uses of one name, use `git grep`. [Details](docs/project-structure.md#see-what-a-change-reaches).
- Check an API in the current docs or the installed package before you use it. These libraries change fast.
- TanStack ships skills with the installed version; load them as described below. When one disagrees with this repo's docs or lint, the repo wins.
- Use Conventional Commits without attribution lines. Commit a change once its checks pass and its review is closed.
- The owner decided on 2026-12-28, for this repo, the kit and the sdlc plugin: push a branch, open a pull request, and merge it once its review is closed and CI is green. Never push to `main` directly or merge on a red CI.
- The owner delegated the approval of each stage's spec and the choice of looks that `prototype/` does not have. Stop only when the spec of version one turns out wrong, or a Must is still open after the third review.
- The owner said on 2026-12-29: propose it and do it. When you have a recommendation, act on it and report it; do not end a report with a question you can answer. A Must that was fixed after the third review gets one more scoped review, and the branch merges when that is clean. Ask only for what nobody else has (the shop's own facts, a sign-in, money) or before something that cannot be undone.

<!-- intent-skills:start -->

## Skill Loading

Use the repository’s installed Intent. If it is unavailable, report the missing dependency instead of downloading a replacement.
Before editing files for a substantial task:

- Run `pnpm exec intent list` from the workspace root to see available local skills.
- If a listed skill matches the task, run `pnpm exec intent load <package>#<skill>` before changing files.
- Use the loaded `SKILL.md` guidance while making the change.
- Monorepos: when working across packages, run the skill check from the workspace root and prefer the local skill for the package being changed.
- Multiple matches: prefer the most specific local skill for the package or concern you are changing; load additional skills only when the task spans multiple packages or concerns.

<!-- intent-skills:end -->
