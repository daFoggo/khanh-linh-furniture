# Sign-in

Owners and staff sign in with an email and a password on web, at `/login`. The browser holds an `httpOnly` cookie with a random token and nothing else. Postgres holds the hash of that token and says, for each request, who it is: `findSession` in `packages/db/src/sessions.server.ts`. A lock, a new role or a new password therefore holds from the next request. A visitor without the cookie costs no query.

`sessionMiddleware` in `packages/auth/src/session.ts` opens the session for every request. All guards read that one answer, so there is one query for each request.

## Protect data

Give every server function that needs a user one of these guards from `@workspace/auth/session`, as in `.middleware([requireStaff])`. The handler gets `context.user`.

| Guard          | Who gets through                                                       | A guest gets | Without the database |
| -------------- | ---------------------------------------------------------------------- | ------------ | -------------------- |
| `requireStaff` | everyone with an account                                               | sign-in      | 503                  |
| `requireOwner` | owners; staff get 403                                                  | sign-in      | 503                  |
| `optionalUser` | everyone; it only refuses [another person](#two-people-in-one-browser) | the answer   | the answer           |

This is the only protection. Anyone can call a server function without opening the page, and `beforeLoad` only controls what the user sees. `tooling/__tests__/server-functions.test.ts` fails for a function without `requireStaff` or `requireOwner` until its name and a reason are in the list there.

## Protect a server route

The same test refuses a server route without a middleware named `staffRoute` or ownerRoute on all its handlers. `staffRoute` lives in `packages/auth/src/session.ts` and answers 401 (`signed_out`) or 503 (`unavailable`) as JSON without redirecting. ownerRoute does not exist yet: the first route that needs it writes it beside `staffRoute` and answers 403 itself. The guards above send a guest to the sign-in, and a `fetch` that follows them gets that page with status 200 and takes it for success.

## Protect a page

Put its route under `routes/_authed/`. Guests go to `/login` and come back afterwards. Read the user with `currentUserQuery` from `features/auth/queries.ts`. A page for owners needs no check of its own: its query fails with 403, and the page shows **You do not have access**.

## Accounts

There are two roles, `owner` and `staff`, in `packages/db/src/user.ts`. Owners add people, lock them and reset passwords at `/dashboard/accounts`. Everyone changes their own password at `/dashboard/password`. Nobody can lock or demote the last owner who can still sign in.

The first owner, and an owner who forgot the password:

```bash
pnpm --filter @workspace/db create-owner <email>
docker run --rm -e DATABASE_URL=… ops node scripts/create-owner.ts <email> # in production
```

It prints a new password once. For an account that exists, it also unlocks it and makes it an owner again.

## Passwords

- 12 to 128 characters, hashed with `scrypt` in `packages/db/src/password.server.ts`. The settings are part of the stored text, so they can be raised later.
- One hash takes 64 MB. A process runs two at once and lets 20 wait; more get 503.
- An unknown email, a wrong password and a locked account take one hash each and get the same answer.
- Five wrong tries in 15 minutes for one email from one address block it for 15 minutes. So do 20 wrong tries from one address (for IPv6 its /64 block), and 60 from one IPv6 /48 block, whatever the emails. `CLIENT_IP_HEADER` names the header in which the proxy puts that address: use a single-address header overwritten by the proxy, such as `CF-Connecting-IP` or `X-Real-IP`. `X-Forwarded-For` is refused (every request fails with status 500 and the log names it, like any invalid variable) because a visitor can prepend fake addresses to bypass the limit. Without `CLIENT_IP_HEADER` only the email counts, and a stranger can block the sign-in of someone whose email they know. A change of the password counts on its own, for each account.
- The counts are in memory: restarting web clears them.

## Sessions

A session ends 7 days after the sign-in, at the sign-out, when the account is locked, and when its password is reset. A person who changes their own password stays signed in there and is signed out everywhere else.

Sign-in and sign-out load a new page instead of navigating in the browser. That drops everything cached for the previous user. The dashboard also reads the user again each time its tab gets the focus. When a session ended by itself, `signInAgain` adds `error=ended` to the address of the sign-in, which then says so. When it ends during a call from the browser, sign-in returns to the page in the address bar: `packages/core/src/request/server-fn-fetch.ts` sends its address in the header `X-Return-To`, and `safeReturnTo` checks it.

A drawer of the dashboard that holds typed text stays when the session ends, after a save or after a read in the background. It asks the person to sign in in a new window and then to save again: [typed text](forms.md#what-keeps-typed-text).

While the database is down, pages that do not read it still open, pages that read it and the dashboard answer 503, and nobody loses the session. Sign-out shows an error then, because the session would live on.

## Two people in one browser

All windows of a browser share one cookie. When another person signs in from a second window, the first one still shows the page of the person before. So each call of a server function names the user on the screen (`data-user` in `_authed.tsx`, sent as `X-Shown-User`), and every guard refuses a call for anyone else with an `ApiError` 409 before it reads or writes. The browser then loads the page again, now for the person who is signed in. It does so with `loadForOther` from `@workspace/core/request/load-for-other`, which does not ask about typed text: that text belongs to the person before. A layout that shows personal data or a sign-out needs the same `data-user`.

## Keep the CSRF check

Keep `createCsrfMiddleware` in `packages/auth/src/start.ts`, which each app's `src/start.ts` uses. It covers server functions and every other request that writes, server routes included. Without it, another site can post with the visitor's cookie.
