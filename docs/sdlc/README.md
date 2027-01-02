# The record of each change

One folder for each change, `<date>-<slug>/`, with its `spec.md`, `plan.md` and `review.md`. The [sdlc plugin](../../README.md#required-the-sdlc-plugin) holds the process and the templates. [lessons.md](lessons.md) lists the mistakes, [debt.md](debt.md) what was put off.

## One stage

- **One branch, one pull request, one review record** for the whole stage, pushed once. No pull request for a single component, fix or guide.
- **Interface work goes in this order.** The skill `ui-flow` puts the pictures beside `prototype/` before the e2e tests and the records. The review of a stage with pages has those pictures. Logic still gets its test first.
- **One strong agent owns a cluster of coupled interface files.** Agents work at the same time only when the shared parts are already in the base and their files do not overlap.
- **Three reviews at most**: R1 and two scoped ones. What becomes of a Must after the third is said by `delegated` in `.claude/sdlc.json`.

## One change, from request to main

- **Lane S**, a change without new logic, goes from the request to the commit check. Lane M writes its spec in the chat, unless it touches a risky path.
- **A new page** goes through the skill `ui-flow`: it is compared with the reference in pictures, and the interface is audited before the record.
- **No audit after a closed review**, except for a change on a risky path, and the one audit of the whole repo before a release, which the plugin describes. On 2026-12-28 three audits after a stage found no Must and no Should ([look back](https://github.com/daFoggo/tanstart-kit/blob/600a377/docs/sdlc/2026-12-28-look-back/report.md)); on 2027-01-01 two of the finished version found eight faults that had passed their rounds.

## With T3 Code

When T3 Code runs the session, the agent has the tool `delegate_task`. It splits the build only when a change has two or more parts that do not need each other: each with its own files, and what they share already in the base. It needs no word from the owner for that. Any other change is built by the main agent alone: each brief and each join costs time and loses what the writer knew. The review stays with an agent that built nothing, in both cases.

| Who                                                 | Does                                                                                                                                                       |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The main agent, which talks with the owner          | writes the spec, the plan and the guides, decides, joins the work, runs the checks, commits                                                                |
| Builders, one for each independent part             | write the code, the tests and the fixes after a review, each in its own checkout: `isolation: "worktree"`. [One stage](#one-stage) says how to split       |
| A reviewer who built nothing: the one of the plugin | reads the whole package, with fresh context                                                                                                                |
| A second provider, when enabled by the owner        | reads the same package at the same time, with the reviewer instructions of the plugin. Together they are one round: join their findings, then one fix pass |

**Who builds and reviews:** Orchestrator (Neon). When its quota is out, use Claude through the same `delegate_task`, without asking: `claude-opus-5-6` for architecture, interface, audit and review; `claude-sonnet-5-6` for ordinary code and tests. Both run with effort `medium`, unless the owner asks for more. When a delegate ends, compare its executedModel with the one you asked for. A later word of the owner wins over this page.

- Call `orchestrator_capabilities` once for the providers that can run. A second provider that is missing or out of usage: say so in one line and go on without it.
- A brief says: you are a child, start no other agent; the goal; the files it may change; the checks to run; what to report. It never holds a secret. A new checkout holds only what is committed, so give the full path of a spec that is not.
- Send a fix to the agent that wrote the code, with `t3_thread_send`: it still knows why. Its checkout must hold what you joined since.
- Read the diff that comes back, not only the report. Ask how the work was done, and run the checks again after you join it.
- The record names who built and who reviewed.

## What we ask beyond the plugin

`tooling/check-sdlc.ts` reads each commit, at the hook and in CI. It refuses:

- code, tooling, CI or agent settings changed without a review record. Commit the `review.md` with it, or end the message with `Sdlc-Review: <path>`, or with `Sdlc-Lane: S` for a change without new logic;
- a new page without its file in `## Screens` of the review record: see the skill `ui-flow`.

The check sees words, not truth: the reviewer reads the records.
