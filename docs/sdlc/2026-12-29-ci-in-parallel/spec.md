# CI in parallel: spec

Status: lane M. Record: none

The owner is angry that CI is slow and runs for everything. A full run is one job of 11.3 minutes: 6.8 minutes of browser tests, 1.6 of `pnpm test`, 1.6 of images. It builds on [fewer CI runs](../2026-12-29-fewer-ci-runs/spec.md).

## Requirements

1. The job `scope` reads the records and decides once. `checks`, `images`, `gallery` and `browsers` read its answer and run side by side; the longest takes about 5 minutes.
2. The last job is named `check`, the name that both Vercel projects wait for (`docs/operations.md` names it: "Give both projects the deployment check `CI`, on the GitHub check `check`"). It is red when a job failed or was cancelled, and green when jobs were skipped on purpose.
3. The browser jobs install nothing with apt.
4. A push to a pull request that adds only Markdown or files in `docs/sdlc/` on top of its last green commit runs `checks` alone.
5. The test of `import-sample` stores every photo through the real `storePhoto`, but only the first one gets its sizes.
6. `pnpm test` runs the tests of `tooling/` once.

## Decisions

- **The image of Playwright, not a cache.** Its documentation says that "caching browser binaries is not recommended", and that system packages, the part that was slow, "are not cacheable". The image has both.
- **Postgres as a service of the job.** A job in a container cannot start `compose.yaml`, and the service answers at `postgres`, not `localhost`. So the browser tests read `E2E_DATABASE_HOST`; without it nothing changes. A test keeps the version equal to `compose.yaml`, and the image equal to the installed Playwright.
- **Requirement 4 was missing.** "guides" compared the whole pull request with `main`, so one line of code in it made every later push run everything.
- **The green commit is compared with the head of the pull request, not with its merge into `main`.** When `main` moved meanwhile, merging the green commit without a push would not have been tested again either. The push to `main` then has other files and runs everything before a release.

## Thứ có sẵn đã xem

YAML anchors: GitHub documents them for workflows, and they keep the four jobs short without an action of our own. `--network host` for the container: GitHub does not support it. `vp run --filter`: leaves out the root package, which ran the tests of `tooling/` a second time. Sharding of Playwright: not needed for the target. `actionlint`: this repository does not use it.

## Different from what the owner asked

Different from what the owner asked: a fifth short job, `scope`, comes before the four, because the answer of a job is readable only when that job has ended.

## Areas of concern

Nothing here has run on GitHub. The first run settles each of these:

- The times are sums of the steps of run 52483516374, not measured (unproven, accepted: only GitHub has that machine).
- The container starts, its user 1001 may write to the checkout, and pnpm restores its cache there (unproven, accepted: no Docker here). The image is 1 GB to download.
- The browser tests reach the service at `postgres` (unproven, accepted: same reason).
- Text is as wide as on the runner (unproven, accepted: same reason). The font of the shop comes with the pages and both are Ubuntu 24.04, but the runner has more fonts of its own, so only a fallback font could differ.
- A run that a newer push cancels leaves a red `check` on the old commit, on purpose: GitHub counts a skipped check as passed.
- `main` has no branch protection or rule set today, so GitHub itself does not hold back a merge on a red `check`.
