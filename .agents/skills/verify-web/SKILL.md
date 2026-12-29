---
name: verify-web
description: Checks a change in the running web app, the way a user meets it. Use after changing a page, a route, a server function or sign-in in an app, when asked to run, open or screenshot the app, and when verifying a spec.
---

# Verify the web app

A passing test suite does not show that the page works. Open what you changed, use it, then report what you saw.

## Launch

1. Check whether the app already runs: `curl -s -o /dev/null -w '%{http_code}' http://localhost:3000/`. Reuse it on 200, and leave it running.
2. Otherwise start `pnpm dev`. It needs `apps/web/.env.local`; if that is missing, copy `.env.example`. Do not print or overwrite an existing one.
3. The database must run and have an owner: [start it](../../../docs/database.md#start). `create-owner` prints a password.

A 500 on every page means a missing variable. The server log names it.

## Drive

Use the browser tools you have, or write a Playwright test in `apps/web/e2e` when the check is worth keeping. Wait for a visible state, never for a fixed time.

For each page you changed:

1. Load the URL directly, so the server renders it. Then reach it by a link, so the client does.
2. Do what the user does, including one wrong input.
3. Read the browser console and the server log. Both must be free of errors.
4. For personal data, repeat as a second user and confirm that nothing of the first is left.

## Feature map

Update a row when a change adds or alters a feature.

| Feature | Where | What to check |
| --- | --- | --- |
| Landing | `/` | a guest gets "Sign in"; signed in, "Open dashboard" and "Sign out" |
| Language | landing, sign-in, sidebar | the same page at `/vi/…` or `/dashboard/vi/…`, all text and `<html lang>` change; sign-in returns in that language |
| Search engines | `/`, `/vi/`, `/sitemap.xml`, `/robots.txt` | canonical and `hreflang` use `APP_URL`; `/login` is `noindex` |
| Not found | any unknown URL | status 404, heading "Page not found", link home |
| Sign-in | `/login` | a wrong password, an unknown email and a locked account show one message; the sixth try in 15 minutes says to wait |
| Protected page | `/dashboard/password` | a guest goes to `/login` and comes back after the sign-in |
| Overview | `/dashboard`, `/dashboard/vi`, needs `DASHBOARD_ORIGIN` | a greeting by name; an owner has a way to Accounts, staff have none |
| Accounts | `/dashboard/accounts` as an owner | add, edit, lock, unlock, reset; a taken email shows an error at the field; your own row only offers Edit; the last owner cannot be demoted |
| Questions | `/dashboard/faqs` as staff | add, edit, hide, show again, move up and down; an unknown mark such as `{cọc}` is refused at the field; two windows on one question: the second save keeps the text and offers the new version; History restores an old version, and restores back; Back, a reload and an ended session keep what was typed |
| Accounts as staff | `/dashboard/accounts` | not in the sidebar, status 403, a way home |
| Password | `/dashboard/password` | a wrong current password shows an error at its field; after a change this browser stays signed in, another one does not |
| Locked while working | lock a person who has a page open | the next click goes to `/login`, which says that the session has ended |
| Database down | `docker compose stop postgres`, then open `/` and `/dashboard` | `/` works; the dashboard answers 503 "The service is unavailable"; still signed in once it is back |
| Sidebar | any dashboard page | folding survives a reload; a sheet below 768 px, and in wider windows when the text of the browser is larger; the account menu has the way to web and sign-out |
| Shared sign-in | `/dashboard/password` | signing out in either app ends both |
| Second tab | sign in as someone else in another tab, then return to the first | the first shows the new person and nothing of the previous one, unsaved text included |
| Unknown address | `/dashboard/nope` | signed in, a 404 inside the menu; a guest gets a plain 404 |
| No connection | go offline, open a page you have not opened yet from the sidebar | "Could not reach the service" has the focus and is the title of the tab; "Try again" recovers |
| Failed write | offline, change your password | the message stands at the form, the text stays, no toast says that it worked |
| Health | `/api/health` | 200, `{"ok":true}` |
| Malformed URL | `/%` and `/vi/%`, a production build only | status 400, a page in the language of the URL |

## Report

Give each check as PASS, FAIL or NOT RUN, with the URL and what you saw. Attach a screenshot when the look changed. Stop only the processes you started.
