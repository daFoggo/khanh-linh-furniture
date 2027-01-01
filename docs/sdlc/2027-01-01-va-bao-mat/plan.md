# Plan: Vá các lỗ hổng trước khi mở web

**Goal:** one stranger cannot take web down with a few requests, and every sign-in attack leaves a line.

**Architecture:** the limits go where both apps already pass: `createEntry` for bodies, `createAuth` for sign-in. Nothing new to install, no migration. Settings of GitHub, Cloudflare, R2 and SSH are done by the main agent after the merge or just before it.

**Spec:** [spec.md](spec.md). Base: `5118670`.

## Global constraints

- Body limit 2 MB (`2 * 1024 * 1024`), 30 seconds. Photo and cutout routes keep their own limits.
- Address limit 20 wrong passwords in 15 minutes; the limit of 5 per email and address stays.
- Never log an email, a password or a token.
- New text for people is Vietnamese, in the `messages` files.
- No new dependency, no option that nobody asked for.

## Review focus

1. A normal photo upload of 20 MB through web to the dashboard still works.
2. Saving an article whose body is over the limit keeps what the writer typed.
3. A right password after 19 wrong ones from the same shop network gets in, and does not clear the count.
4. A request without an address header is not counted against a shared empty key.
5. A visitor who closes the page while a body is read leaves no error line.

## Who does what

Tasks 1 to 4 are one cluster, in one checkout, by one builder. Task 5 and 6 are the main agent's.

### Task 1: body limit (requirement 1)

Files: `packages/core/src/request/server-entry.server.ts`, its new test, `apps/dashboard/src/server.ts`, the article form in `apps/dashboard/src/features/posts`.

- `createEntry(errorPage, { ownBodyLimit?: string[] })`: paths whose handler reads the body itself. Only the dashboard passes some: its photo and cutout routes.
- For a method other than GET and HEAD on any other path: `readBody`, then hand on the same request with the bytes read. `too_large` answers 413, `too_slow` 408, `aborted` 499, with no error line.
- Tests first: 2 MB passes and the handler gets the same bytes, one byte more is 413 with and without `Content-Length`, the handler is not called, an exempt path gets its stream unread, `signal` still aborts.
- The form of an article shows "Bài quá dài, hãy bớt chữ hoặc liên kết." on 413 and keeps its text. Test: an article of 100,000 characters with 200 links is under the limit.

### Task 2: limit per address (requirement 2)

Files: `packages/auth/src/attempts.server.ts`, `auth.server.ts`, their tests.

- `createAttempts(limit = 5)`.
- `addressKey(address: string): string`: IPv4 as it is, also when written as `::ffff:a.b.c.d`; IPv6 as its first 64 bits, the same for every way to write it.
- In `signIn`: take the email key, then the address key. Refused by either is `"blocked"`, before the password is hashed, and takes nothing from the other. Only `"rejected"` keeps its place in the address count. No address: no address count.
- Tests first: one for each sentence of requirement 2, and 25 tries at the same moment reach `checkSignIn` at most 20 times.

### Task 3: lines for the monitor (requirements 3 and 4)

Files: new `packages/auth/src/events.server.ts`, `auth.server.ts`, `apps/dashboard/src/features/accounts/server.ts`, `packages/core/src/request/log.server.ts`, `docs/operations.md`.

- The type `AuthEvent` is the one list of names, from the spec. `createAuth` returns `log(event, { actor?, account? })`, which adds the address and writes with `writeLine`, `kind: "auth"`.
- `sign-in-blocked` is written by the try that fills a count, not by the refused ones.
- The account functions write only after the change succeeded. Ids only.
- `logError` writes `status: 500` when the error has none.
- Tests first, on the printed line.

### Task 4: photos (requirement 5)

Files: `packages/db/src/photos.server.ts`, its tests, `apps/dashboard/messages/vi.json`.

- `maxUploadPixels = 52_000_000` for an upload. Stored originals keep `maxPixels`. One photo at a time; `sharp.concurrency` stays 2. The message says 52 MP.
- Tests first: 8192 × 6144 passes, one over 52 million does not, a stored larger one can still be cropped.

### Task 5: keys and deployment (requirement 6)

Files: `deploy/compose.yaml`, `deploy/install.sh`, `tooling/__tests__/compose.test.ts`, `tooling/check-deploy.sh`, `docs/deploy.md`, `docs/operations.md`.

- `web` gets `R2_WEB_*` under the names the app reads. With `R2_ACCESS_KEY_ID` set and `R2_WEB_ACCESS_KEY_ID` empty, `compose.sh` stops with a message. Seen failing first.
- On the built images with the limits of `deploy/compose.yaml`: a body of 12 MB kills web at `5118670` and gives 413 now; the large photo passes in 512 MB.
- Before the merge: a token that only reads the photo bucket, tried for a write, and both values in the `.env` of the server.

### Task 6: settings (requirements 7 to 9)

After the merge: the rule on `main` and Dependabot's security updates; Always Use HTTPS and TLS 1.2. The owner runs the SSH commands. `docs/deploy.md` lists each with its check.
