# Bring the trimmed process of the plugin and the kit in

Status: lane M. Base: `35e16b2`.

The owner asked, after five audits, for the plugin and the kit to be updated first and then brought back here, before any other work goes on. The rules cost more than they gave, and pages still came out unpolished.

## Thứ có sẵn đã xem

tanstart-kit `15220ef..ea1eed8` ([its record](https://github.com/daFoggo/tanstart-kit/tree/ea1eed8/docs/sdlc/2026-12-30-trim-process)) and the sdlc plugin 0.14.0. The earlier commits of the kit, up to `15220ef`, came in before with #20 and #21.

## Requirements

1. Ten skills are gone, with their links and lock entries. Check: `tooling/__tests__/skills.test.ts`, `tooling/__tests__/docs-links.test.ts`.
2. `ui-flow` says: build, pictures beside `prototype/` at 1440 and 390, each difference fixed or explained, then tests and records. Check: reading it.
3. A request gets `ui-flow` when it asks to work on an interface or says one is wrong, not when it only mentions one. The pattern is the kit's; the sentences of both repositories hold. Check: `skills.test.ts`.
4. An app may style its own text and layout. Raw controls, forms, tables, images, rules and `<main>` stay refused, and so is HTML from a string. Check: `tooling/__tests__/lint-markup.test.ts`.
5. CI builds the images only for a change that shapes them, and splits the browser tests over three machines. The browser tests run with two workers outside CI. Check: `tooling/__tests__/ci-scope.test.ts`, and the first run of CI.
6. The commit check asks only for a record of a change with logic and for `## Screens` of a new page. Check: `tooling/__tests__/check-sdlc.test.ts`.
7. A fault of the kit or the plugin waits until the stage ends, unless it is about security or lost data: fixing it upstream at once held up the pages. Check: `CLAUDE.md`.
8. A slow search fails at 100 ms in CI as before, and at 400 ms on a developer's machine: the same query took 110 to 240 ms here while other work ran, also on `main`, so the check failed without a fault. Check: `shop-speed.test.ts`.
9. Agents of Claude run at effort `medium` unless the owner asks for more. Check: `docs/sdlc/README.md`.

## Differs from the kit

- An app still may not restyle a shared component (`outtrue/layout-only-classname`): a button that an app gives a height cuts a long label.
- `<hr>` and `<details>` stay refused in an app: the look has no lines, and `Disclosure` works without JavaScript.
- A change of `packages/db` builds the images too, because the ops image runs that package.
- Shards of the browser tests are ours: the kit has one job.
- The kit's process guide, test guide and commit check are left out: ours were trimmed on their own and say the same.
- [Still to come](../../kit.md#still-to-come) is unchanged, apart from a line about a skill section that no longer exists.
