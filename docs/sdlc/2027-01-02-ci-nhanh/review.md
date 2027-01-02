# Review: Bắt lỗi của CI trước khi đẩy, và CI chạy nhanh hơn

Base: `34dbb73d`. Lane M. Built by the main agent, read by a reviewer that built nothing.

Snapshot R1: abbe5b86495b68d71bbde2ab14ea5095a689881b
Snapshot R2: 760dfb4e035676f47e0b133f3f7d94b8d81891fa
Snapshot: 999093dfe7f367a6c25bb0b40a4405e5d1ab5594

Counts: must=0 should=0 minor=0

## Rounds

- R1, full: must=2 should=1 minor=2, all fixed.
  - Must: the tree of `HEAD` was read again after the run, so a commit made meanwhile counted as tried (`tooling/rehearse.ts`). Now the tree of the commit that was fetched.
  - Must: a step that reads its input ate the rest of the script, and a red rehearsal ended green (`tooling/rehearse.ts`). Each step now reads nothing; test "every step runs, and one that failed fails the rehearsal".
  - Should: the job `deploy` skipped `packages/db/src`, which the scripts of the ops image import (`tooling/ci-scope.ts`). Added, with a row in `ci-scope.test.ts`.
  - Minor: `ci.yml` and `package.json` were read from the working tree. Now from the commit.
  - Minor: a deploy check that hangs left no log. Each part now writes as it runs.
- R2, scoped: must=1. A red `pnpm test` lost its log, because the test of this script ran a rehearsal in the same log file. Each run now has its own; test "a rehearsal inside a step leaves the log of that step whole". With the old file the log held zero bytes where the fault was.
- R3, scoped: no findings. Verdict: ship.

## Proof

| Requirement                   | Status  | Evidence                                                                                                                                                                                                                                                                                                                                   |
| ----------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1. `pnpm rehearse`            | PASS    | `ef2a78a1` with `login.spec choices.spec`: every step ok, exit 0, 5 min 28 s (install 17, audit 0, check 14, knip 6, test 115, login ×3 112, choices ×3 46 s), and its tree was recorded. `46f40b10`, which has one wrong `expect`: `FAILED 9 s pnpm test` with the test, the line and both values, exit 1, and its tree was not recorded. |
| 2. The browser                | PASS    | The run above opened the two named files three times each in the image of CI. `rehearse.test.ts` tries the choice of files. The whole gallery did not run here; the job `gallery` runs it.                                                                                                                                                 |
| 3. The push is refused        | PASS    | `git push origin theo-kit-4` before a rehearsal: refused by the hook with the command to run, exit 1. `check-push.test.ts` tries it on real git repositories, also that a change of guides alone passes.                                                                                                                                   |
| 4. CI runs every test, sooner | PASS    | `check-deploy.sh` in a Debian container: 27 `PASS` lines in 9:02 before; 13 and 19 in two parts after, 5 of them in both, in 5:21. `ci-scope.test.ts` passes. The time of CI itself is in the pull request.                                                                                                                                |
| 5. When to split work         | PASS    | Read in `CLAUDE.md` and `docs/sdlc/README.md`.                                                                                                                                                                                                                                                                                             |
| 6. Git commands               | PASS    | 36 commands through the real hook, each from Bash and from PowerShell: 72 answers, none wrong.                                                                                                                                                                                                                                             |
| 7. Cheaper tests              | PASS    | `packages/auth`: 73 tests before and after, 115 s before and 2.5 s after on the same PC. With one more sign-in before the limiter counts, 3 tests are red. `pnpm test` in the container: 218 s before, 82 s after.                                                                                                                         |
| Verifier                      | NOT RUN | Tooling, tests, CI and guides: nobody can use it from a page.                                                                                                                                                                                                                                                                              |

## Not proven here

- The refusal does not see `git push --no-verify`. CI still runs every check.
- `eslint-plugin-playwright` was tried on every e2e file and not added: 96 warnings, none of them the fault that made CI flaky.
