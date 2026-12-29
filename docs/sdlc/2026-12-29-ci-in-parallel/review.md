# CI in parallel: review

Status: closed. Base: `cff0bfe`.

## Findings

**R1, full**. Counts: must=0 should=0 minor=1.

| #   | Finding                                                                                                 | Fix                                                                                    |
| --- | ------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| 1   | Minor. The test that `check` waits for every job did not see a job with a hyphen or a digit in its name | the split takes any name; with a job `lint-docs` added to the workflow the test is red |

## Proof

Run on `cff0bfe` with this change. Nothing here ran on GitHub, in a browser or in Docker.

| Requirement | Result  | Evidence                                                                                                                                                                                                                                                                 |
| ----------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1, 2        | NOT RUN | needs GitHub. The shape of the jobs is held by `tooling/__tests__/ci-scope.test.ts`, and the package `yaml` reads the file with its anchors                                                                                                                              |
| 3           | NOT RUN | needs GitHub. The tag `v1.66.1-noble` is in the registry; Playwright, loading `e2e/helpers/database.ts` with `E2E_DATABASE_HOST=postgres`, gives `@postgres:5432` for each database and `@localhost:4179` for the line that a test cuts, and only `localhost` without it |
| 4           | PASS    | `node tooling/ci-scope.ts pull_request` with the real answers of GitHub for the branch `theo-kit-2`, last green at `c014d9d`, and one made-up commit on top: `docs/ui.md` gives "guides", `docs/sdlc/a.svg` "guides", `apps/web/src/router.tsx` "all"                    |
| 5           | PASS    | `vp test run --project db scripts/__tests__/import-sample.test.ts` here: 62 s with 10 tests before, 13 s with 11 after                                                                                                                                                   |
| 6           | PASS    | `vp run --dry-run test`: seven tasks before, `tooling` among them; six after. `pnpm test`: `tooling` 446 once, 7 of them new, where run 52483516374 shows it twice with the same count, ui 99, core 121, db 385 (384 before, and 1 new), auth 58, web 52, dashboard 71   |

`pnpm check`, `pnpm knip` and `pnpm test` exit 0.

## Times

| What                    | Before                         | After, expected                            |
| ----------------------- | ------------------------------ | ------------------------------------------ |
| Whole run               | 11.3 min                       | 5 to 5.5 min                               |
| `scope`                 | part of `check`                | 0.3 min                                    |
| `checks`                | 2.1 min, 1.6 of them the tests | 1.5 min                                    |
| `images`                | 1.8 min                        | 2.5 min, with its own install and database |
| `gallery`               | 3.2 min                        | 4.2 min, with the image of Playwright      |
| `browsers`              | 3.6 min                        | 4.7 min, with the image of Playwright      |
| Installing the browsers | 0.5 min, and 6.9 at its worst  | none                                       |

"Before" is run 52483516374, "after" the sum of its steps and a guess of 40 seconds for the image.

## Broken once

| Test                                                                                     | Broken                                                                                                                                         | Red                                                                                                                                                          |
| ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `tooling/__tests__/ci-scope.test.ts`, "CI tests what is left"                            | the look at the files since the green commit out; `docs/sdlc/` out; the question whether it is a pull request out; the green commit itself out | "code since the pull request was last green"; "guides and records on top of code"; "a push to main never looks at a branch"; "that never was green"          |
| `tooling/__tests__/ci-scope.test.ts`, "the slow jobs of CI ask for the scope"            | the `if` of `images` out                                                                                                                       | that test                                                                                                                                                    |
| `tooling/__tests__/ci-scope.test.ts`, "the job check waits for every other job"          | `always()` out; `cancelled` out; `images` out of its `needs`                                                                                   | that test, each time                                                                                                                                         |
| `tooling/__tests__/ci-scope.test.ts`, "CI uses the browsers of the installed Playwright" | another version of the image; another version of Postgres                                                                                      | that test, each time                                                                                                                                         |
| `packages/db/scripts/__tests__/import-sample.test.ts`, "every photo keeps its original"  | the originals not written; no sizes for the first photo either                                                                                 | that test, each time. With `transparent` always false in `storePhoto`, "an extra photo on a clear ground" is red, so the pixels of all photos are still read |
