# Testing

Write the failing test first for new logic and for every bug. Copy, configuration and styling need none. The e2e tests of a new screen come [after its pictures](sdlc/README.md#one-stage).

`pnpm test` and `pnpm test:e2e` need the database: `docker compose up -d --wait`. [Why and how](database.md).

## What to test where

| What                                         | Where                                | Run             |
| -------------------------------------------- | ------------------------------------ | --------------- |
| Schemas, parsing, calculations               | `__tests__/<file>.test.ts` beside it | `pnpm test`     |
| Sessions, guards, limits                     | `__tests__/` in `packages/auth/src/` | `pnpm test`     |
| Tables, saving, prices, photos, accounts     | `__tests__/` in `packages/db/`       | `pnpm test`     |
| Pages, redirects, cookies, two users at once | `apps/web/e2e/`                      | `pnpm test:e2e` |
| The dashboard, through web's address         | `apps/web/e2e/dashboard.spec.ts`     | `pnpm test:e2e` |
| Tokens and shared components, on their own   | `packages/ui/gallery/`               | `pnpm test:e2e` |
| Lint rules, links in these guides            | `tooling/__tests__/`                 | `pnpm test`     |

E2E tests build both apps and run them in production mode, web on port 4173 and the dashboard on 4183. Pass a name to run one file: `pnpm --filter web exec playwright test auth`. To run in two worktrees at once, give one of them other ports: `E2E_PORT=5173`; every other port follows from it, in `e2e/helpers/ports.ts`. The gallery uses 5650, or 90 above `E2E_PORT`. It also runs in WebKit: `pnpm --filter ui exec playwright install chromium webkit` once. So do `unsaved.spec.ts` and `drawer.spec.ts` of `apps/web/e2e`. `leave-early.spec.ts` runs in WebKit only, for a [fault that only WebKit has](operations.md#router-patch); every other file there runs in Chromium only. `unsaved.spec.ts` runs a third time at 390 px, in the project `phone`: wrap what needs the side menu in `withMenu` from `e2e/helpers/sign-in.ts`, which opens the menu on a phone.

Playwright can tap but not swipe. `tooling/swipe.ts` moves a finger, in Chromium only, and `edges` there measures a box once nothing moves any more.

Each run makes the database `e2e_<port>` again, with three people and a small shop from `e2e/helpers/shop.ts`: `chu` is an owner, `lan` and `minh` are staff, all with the password `password` and an address at `example.test`. A test that changes an account makes its own person with `newPerson()` from `e2e/helpers/people.ts`, because all tests run at once on one database.

Open a page of the dashboard with `openAs(page, name, path)`: it waits until the page answers clicks. A test that needs a retry fails CI.

A server function that fails still answers 200, with the error in the body. Check the text of the answer or the page, not the status.

A toast has the role `dialog` too: ask for a dialog by its name.

`setLargeText(page)` sets the text size of the browser to 32 px, as a person does in its settings. A size in CSS does not do the same: it leaves the widths of `md:` and the like as they are.

Wait for something visible, never for a fixed time. A page is ready for input when its submit button is enabled.

More servers only fail. Ports 4174 and 4184 run a second build of each app, made with `e2e/broken/vite.config.ts`, in which the cookie `fail=<place>` makes that place throw; `e2e/broken/fail-at.ts` lists the places. Their logs are `.output/broken/error.log` in each app. The apps themselves have no such switch. Port 4175 runs web without `DATABASE_URL`, and 4176 and 4186 run both apps with a database that does not answer. Ports 4177 and 4187 run them on `e2e_<port>_empty`, which has the people but no settings. Port 4178 runs web on a database behind port 4179, where `down.spec.ts` lays a line and cuts it.

Playwright stops when one of these ports is taken, so that it never tests an old build. End the other process first.

## Before you push

CI runs four jobs side by side: `checks`, `images`, `gallery` and `browsers`, the last in three shards. The job `check` is red when one of them failed or was cancelled. It still comes last, because each push takes minutes.

`tooling/ci-scope.ts` decides once for all of them what they need not test:

- Nothing runs again after a merge whose files a green pull request already had.
- `images` runs only when a change touches what an image is made of or what its checks run, listed in `tooling/ci-scope.ts`: the build files, `packages/db`, photos, the environment and request code; and on top of a commit that is not green.
- Only `checks` runs when Markdown files and records in `docs/sdlc/` are all that changed on top of a green commit: the one below the change, or the last green one of the same pull request.

Before each push:

- Width of text, line breaks and moving content differ on Linux. Run those files in a container with the image `mcr.microsoft.com/playwright` of the installed version.
- After a red run, `tooling/check-push.ts` refuses a push until a new commit has the line `CI-Cause: <what was wrong, and how you saw it here>`.
- A [stage](sdlc/README.md#one-stage) is one branch: join the parts here and run their tests before the one push.
- An agent that builds one part of a change runs the tests of that part and does not push.

## The weight of a page

`apps/web/e2e/weight.spec.ts` adds up the scripts and styles that the HTML of a page asks for, after gzip, with `pageWeight` from `tooling/page-weight.ts`. Every page of the shop may have 230,000 bytes. The numbers stand in the annotations of the test: `pnpm --filter web exec playwright test weight --reporter=json`.

## Lighthouse

`apps/web/e2e/lighthouse.spec.ts` asks Lighthouse for SEO, accessibility and best practices on seven kinds of page, with `tooling/lighthouse.ts`. Each has to be 100, and a failure names the audits. It runs in the job `browsers` of CI with the other e2e tests.

No test looks at the score for speed: it changes from run to run. To measure speed, take the median of five runs of the built app, one version right after the other, on a PC that does nothing else:

```sh
pnpm dlx lighthouse@13.9.1 <url> --only-categories=performance --chrome-flags="--headless=new --disable-gpu"
```

- Without `--disable-gpu` a headless Chromium first prepares a GPU in software. The page waits for that, Lighthouse counts the wait four times, and the room page seems to block for two seconds.
- On Windows each size and weight of a font costs about 6 ms of layout, on Linux 1 to 2 ms. Measure in the image of Playwright, which draws text as Android does.
- `localhost` speaks HTTP/1.1 and sends the HTML uncompressed; Cloudflare does neither. The largest picture comes later here than it does for a visitor.
