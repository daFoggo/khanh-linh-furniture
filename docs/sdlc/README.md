# The record of each change

One folder for each change, `<date>-<slug>/`, with its `spec.md`, `plan.md` and `review.md`. A part that is built and reviewed on a branch of its own has `review-<part>.md` instead, held to the same rules. The [sdlc plugin](../../README.md#required-the-sdlc-plugin) holds the process and the templates. [lessons.md](lessons.md) lists the mistakes, [debt.md](debt.md) what was put off.

## One change, from request to main

![One change, from request to main: the owner asks; the main agent writes a spec that a fresh agent reads, and builds test first; a fresh reviewer and a verifier check the whole change; each fix pass gets a scoped review until no Must and no Should is open; the commit check and CI read the record; the owner's word pushes it](process.svg)

- **Lane S**, a change without new logic, goes from the request to the commit check. Lane M writes its spec in the chat, unless it touches a risky path.
- **A new page** adds two steps from the skill `ui-flow`: three versions are compared before the build, and the interface is audited before the record.
- **Three reviews at most**: R1 and two scoped ones. What is still open then goes to the owner.
- **No audit after a closed review**, except for a change on a risky path: on 2026-12-28 three of them found no Must and no Should ([look back](https://github.com/daFoggo/tanstart-kit/blob/600a377/docs/sdlc/2026-12-28-look-back/report.md)).

## With T3 Code

When T3 Code runs the session, the agent has the tool `delegate_task`. Then a change of lane M or L is split over several agents, without a word from the owner. Lane S is not. Without the tool, the process above holds as it is.

| Who                                                 | Does                                                                                                                                                                                                                   |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The main agent, which talks with the owner          | writes the spec, the plan and the guides, decides, joins the work, runs the checks, commits                                                                                                                            |
| Orchestrator (Neon), one agent for each slice       | writes the code, the tests and the fixes after a review, in its own checkout: `isolation: "worktree"`. Slices that share no file run at the same time; slices that share one go to the same agent, one after the other |
| A reviewer who built nothing: the one of the plugin | reads the whole package, with fresh context                                                                                                                                                                            |
| A second provider, when enabled by the owner        | reads the same package at the same time, with the reviewer instructions of the plugin. Together they are one round: join their findings, then one fix pass                                                             |

The owner switched everything (main agent, builders and reviewers) to Orchestrator (Neon) on 2026-12-30. Their latest word on the provider wins over this page.

- Call `orchestrator_capabilities` once for the providers that can run. A second provider that is missing or out of usage: say so in one line and go on without it.
- A brief says: you are a child, start no other agent; the goal; the files it may change; the checks to run; what to report. It never holds a secret. A new checkout holds only what is committed, so give the full path of a spec that is not.
- Send a fix to the agent that wrote the code, with `t3_thread_send`: it still knows why. Its checkout must hold what you joined since.
- Read the diff that comes back, not only the report. Ask how the work was done, and run the checks again after you join it.
- The record names who built and who reviewed.

## What we ask beyond the plugin

`tooling/check-sdlc.ts` reads the records at each commit and in CI. It refuses:

| In                                           | What it needs                                                                                                                                                                                                                                     |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `spec.md`                                    | the line "Different from what the owner asked:" with what differs, or "nothing". The plugin's template says "user"                                                                                                                                |
| `spec.md`, `## Thứ có sẵn đã xem`            | what the framework, the installed libraries, the skills and the official docs already offer for the work, used or not, and why                                                                                                                    |
| `spec.md`, when its `review.md` is committed | nothing that is still `unproven`. Prove it, or write `unproven, accepted` and why. One line for each fact: an accepted one hides another on its line                                                                                              |
| `spec.md`, when its `review.md` is committed | when a line writes a Markdown path in backticks followed by says, states, names, explains or tells, or by nói, ghi, nêu, kể, viết, liệt kê and the like: a quotation in double quotes on that line that the named file holds in the same commit   |
| `review.md`, `## Proof`                      | after each `PASS` a command, a test or a picture; and the commit or snapshot that the evidence was made on, with a letter in it, so that no date counts                                                                                           |
| `review.md`, `## Broken once`                | when the commit adds tests: a row for each new guard: the test with the path of its file, what you took out of the code, what turned red. The check sees only that each test file has a row                                                       |
| `review.md`, `## Broken once`                | when a test file adds or changes a numeric constant whose name holds `LIMIT`, `TOLERANCE` or `THRESHOLD`: a row naming that file with `limit <n>, healthy <n>, broken <n>`, the limit strictly between the other two. Also holds without a record |
| `review.md`, `## Screens` and `Look chosen:` | when the commit adds a page: see the skill `ui-flow`                                                                                                                                                                                              |

A record is read when a commit adds it. A record in a folder dated after 2026-12-28 is also read when a commit changes or cites it. The rules for test limits and quoted Markdown files start with folders dated after 2026-12-29; a commit without a record is judged for limits. Records of older changes stay as they are. The commit that brings the kit into a new project owes no `## Broken once`, `## Screens` or `Look chosen:`: [the kit](../kit.md). The check sees words, not truth: the reviewer still reads them.
