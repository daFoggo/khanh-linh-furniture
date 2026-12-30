# Review

Base: `35e16b2`. Snapshot of R1: `075e69d`. R1: the reviewer of the plugin, fresh context: must 1, should 4, minor 2. All are fixed in one pass.

## R1

| #   | Finding                                                                                                       | Fix                                                                        |
| --- | ------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| 1   | Must: CI skips the images for files that their checks run: the photo route, the ops scripts, the server entry | added to `ci-scope.ts`, with all of `packages/db`; nine cases failed first |
| 2   | Should: a commit on the branch carries no record                                                              | the branch is one commit with this record                                  |
| 3   | Should: an app could restyle a shared component, which the spec does not ask for                              | the rule is on again, and the spec says that this differs from the kit     |
| 4   | Should: the speed limit and the frozen kit are not in the spec                                                | requirements 7 and 8                                                       |
| 5   | Should: the commit check asks for other columns than `ui-flow`                                                | the message names the new ones                                             |
| 6   | Minor: the test guide lists less than the pattern                                                             | completed                                                                  |
| 7   | Minor: a lesson names a guard for raw text that is gone                                                       | corrected                                                                  |

R2, scoped since `075e69d`: must 0, should 0, minor 1. The guide of finding 6 still missed files: it now names the pattern as the list.

## Proof

| Requirement | Result  | Evidence                                                                                                                                                               |
| ----------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1, 3, 4, 6  | PASS    | `pnpm exec vp test run --dir tooling`: 404 passed before the fix pass, and the changed files again after it                                                            |
| 5           | PASS    | CI run 52650721054 on PR #22 (`26bc553`): `browsers (1)` 3m40s, `browsers (2)` 3m12s, `browsers (3)` 4m29s, `images` 2m19s, `gallery` 4m12s, `checks` 1m28s, all green |
| 2, 7, 9     | NOT RUN | guides, nothing to run                                                                                                                                                 |
| 8           | PASS    | `packages/db`: 385 tests passed                                                                                                                                        |
